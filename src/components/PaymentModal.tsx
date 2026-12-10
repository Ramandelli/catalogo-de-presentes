import { useState, useEffect, useRef } from 'react';
import { X, Upload, Clock, User, Phone, Copy, Check, Loader2 } from 'lucide-react';
import { Product, Settings } from '@/types';
import { doc, updateDoc, addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, auth } from '@/lib/firebase';
import { toast } from 'sonner';
import { getSessionId } from '@/lib/sessionId';
import { useAuth } from '@/contexts/AuthContext';

const RESERVATION_STORAGE_KEY = 'active_reservation';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  settings: Settings | null;
  storedStartTime?: number; // timestamp from restored reservation
}

const PaymentModal = ({ isOpen, onClose, product, settings, storedStartTime }: PaymentModalProps) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600);
  const [reservationStarted, setReservationStarted] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, loading } = useAuth();


  // Lógica de reserva e tempo restante
  useEffect(() => {
  if (!isOpen || loading || reservationStarted) return;

  if (storedStartTime) {
    const elapsed = Math.floor((Date.now() - storedStartTime) / 1000);
    const remaining = Math.max(600 - elapsed, 0);
    setTimeLeft(remaining);
    setReservationStarted(true);

    if (remaining <= 0) {
      handleTimeout();
    }
  } else {
    startReservation();
  }
}, [isOpen, loading, storedStartTime]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (reservationStarted && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [reservationStarted, timeLeft]);

  const startReservation = async () => {
    try {
      const sessionId = getSessionId();
      await updateDoc(doc(db, 'products', product.id), {
        status: 'reserved',
        reservedAt: serverTimestamp(),
        reservedBy: sessionId,
        updatedAt: serverTimestamp()
      });
      setReservationStarted(true);
      setTimeLeft(600);
    } catch (error) {
      console.error('Error starting reservation:', error);
      toast.error('Erro ao reservar produto. Tente novamente.');
      onClose();
    }
  };

  const handleTimeout = async () => {
    try {
      await updateDoc(doc(db, 'products', product.id), {
        status: 'available',
        reservedAt: null,
        reservedBy: null,
        updatedAt: serverTimestamp()
      });
      toast.error('Tempo esgotado! O produto voltou a ficar disponível.');
      localStorage.removeItem(RESERVATION_STORAGE_KEY);
      resetAndClose();
    } catch (error) {
      console.error('Error handling timeout:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Máximo 10MB.');
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/gif', 'application/pdf'];
      if (!allowedTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|heic|heif|gif|pdf)$/i)) {
        toast.error('Formato não suportado. Envie JPG, PNG, PDF ou HEIC.');
        return;
      }
      setReceipt(file);
      if (file.type === 'application/pdf') {
        setReceiptPreview('pdf');
      } else {
        const reader = new FileReader();
        reader.onload = () => setReceiptPreview(reader.result as string);
        reader.readAsDataURL(file);
      }
    }
  };

  const handleCopyPix = () => {
    if (settings?.pixKey) {
      navigator.clipboard.writeText(settings.pixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Chave Pix copiada!');
    }
  };

  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 11) {
      return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
    return value;
  };

  const sanitizeFileName = (fileName: string) => {
    return fileName
      .normalize('NFKD')
      .replace(/[^\w.-]+/g, '_')
      .replace(/_+/g, '_');
  };

  const resolveContentType = (file: File) => {
    if (file.type) return file.type;

    const extension = file.name.split('.').pop()?.toLowerCase();
    const extensionToMime: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      pdf: 'application/pdf',
      webp: 'image/webp',
      heic: 'image/heic',
      heif: 'image/heif',
      gif: 'image/gif',
    };

    return extension ? extensionToMime[extension] || 'application/octet-stream' : 'application/octet-stream';
  };

  const getSubmitErrorMessage = (error: unknown) => {
    const code = typeof error === 'object' && error && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

    if (code === 'permission-denied' || code === 'storage/unauthorized') {
      return 'Sem permissão para enviar comprovante neste dispositivo.';
    }

    if (code === 'storage/retry-limit-exceeded' || code === 'storage/network-request-failed') {
      return 'Falha de conexão no envio. Tente novamente com internet estável.';
    }

    return 'Erro ao enviar comprovante. Tente novamente.';
  };

  const isFormValid = name.trim() && phone.trim() && receipt;

  const handleSubmit = async () => {
  if (!isFormValid || !receipt) return;

  // Aguarda auth se ainda estiver carregando (mobile lento)
  const currentUser = user ?? auth.currentUser;
  if (!currentUser) {
    toast.error('Sessão não iniciada. Recarregue a página.');
    return;
  }

  setIsSubmitting(true);

  try {
    // garante token válido (mobile safe)
    await currentUser.getIdToken(true);

    const safeFileName = sanitizeFileName(receipt.name || 'comprovante');
    const receiptRef = ref(storage, `receipts/${Date.now()}_${safeFileName}`);

    const uploadTask = uploadBytesResumable(receiptRef, receipt, {
      contentType: resolveContentType(receipt),
      cacheControl: 'no-store',
    });

    await new Promise<void>((resolve, reject) => {
      uploadTask.on('state_changed', undefined, reject, () => resolve());
    });

    const receiptUrl = await getDownloadURL(uploadTask.snapshot.ref);

    await addDoc(collection(db, 'purchases'), {
      productId: product.id,
      productName: product.name,
      productPrice: product.price,
      productImageUrl: product.imageUrl,
      buyerName: name.trim(),
      buyerPhone: phone.trim(),
      receiptUrl,
      status: 'analyzing',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'products', product.id), {
      status: 'analyzing',
      updatedAt: serverTimestamp(),
    });

    localStorage.removeItem(RESERVATION_STORAGE_KEY);
    toast.success('Comprovante enviado! Aguarde a confirmação.');
    resetAndClose();

  } catch (error) {
    console.error('Error submitting purchase:', error);
    toast.error(getSubmitErrorMessage(error));
  } finally {
    setIsSubmitting(false);
  }
};

  const resetAndClose = () => {
    setName('');
    setPhone('');
    setReceipt(null);
    setReceiptPreview(null);
    setReservationStarted(false);
    setTimeLeft(600);
    onClose();
  };

  if (!isOpen) return null;
  
  if (loading) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-card p-6 rounded-xl flex items-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin" />
        Inicializando sessão…
      </div>
    </div>
  );
}

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-card rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
        {/* Header */}
        <div className="sticky top-0 bg-card p-4 border-b border-border flex items-center justify-between z-10">
          <h2 className="text-xl font-display font-bold text-foreground">
            Finalizar Compra
          </h2>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              timeLeft <= 60 ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
            }`}>
              <Clock className="w-4 h-4" />
              <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
            </div>
            <button
              onClick={resetAndClose}
              className="p-2 hover:bg-muted rounded-full transition-colors"
              title="Fechar (a reserva será cancelada)"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">

          {/* Product Info */}
          <div className="flex gap-4 p-4 bg-muted/30 rounded-xl">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-20 h-20 object-cover rounded-lg"
            />
            <div>
              <h3 className="font-semibold text-foreground">{product.name}</h3>
              <p className="text-2xl font-bold text-primary mt-1">
                R$ {product.price.toFixed(2).replace('.', ',')}
              </p>
            </div>
          </div>

          {/* Pix Info */}
          {settings?.qrCodeUrl && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-3">
                Escaneie o QR Code para pagar:
              </p>
              <img
                src={settings.qrCodeUrl}
                alt="QR Code Pix"
                className="w-48 h-48 mx-auto rounded-lg border border-border"
              />
            </div>
          )}

          {settings?.pixKey && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Ou copie a chave Pix:</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.pixKey}
                  readOnly
                  className="flex-1 px-4 py-2 bg-muted rounded-lg text-foreground text-sm"
                />
                <button
                  onClick={handleCopyPix}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <User className="w-4 h-4 inline mr-2" />
                Seu Nome
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Digite seu nome completo"
                className="w-full px-4 py-3 bg-muted rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <Phone className="w-4 h-4 inline mr-2" />
                WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                placeholder="(00) 00000-0000"
                className="w-full px-4 py-3 bg-muted rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <Upload className="w-4 h-4 inline mr-2" />
                Comprovante de Pagamento
              </label>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,.pdf,application/pdf,.heic,.heif"
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`w-full p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                  receiptPreview 
                    ? 'border-primary bg-primary/5' 
                    : 'border-border hover:border-primary/50 hover:bg-muted/50'
                }`}
              >
                {receiptPreview ? (
                  <div className="text-center">
                    {receiptPreview === 'pdf' ? (
                      <div className="py-4">
                        <p className="text-foreground font-medium">📄 {receipt?.name}</p>
                      </div>
                    ) : (
                      <img
                        src={receiptPreview}
                        alt="Preview do comprovante"
                        className="max-h-40 mx-auto rounded-lg mb-2"
                      />
                    )}
                    <p className="text-sm text-muted-foreground">
                      Clique para trocar
                    </p>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <Upload className="w-8 h-8 mx-auto mb-2" />
                    <p>Clique para enviar o comprovante</p>
                    <p className="text-xs mt-1">PNG, JPG, PDF, HEIC até 10MB</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
             disabled={!isFormValid || isSubmitting}
            className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-semibold text-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Enviando...
              </>
            ) : (
              'Confirmar Pagamento'
            )}
          </button>

          {/* Warning */}
          <p className="text-xs text-center text-muted-foreground">
            ⚠️ Se você fechar esta janela ou o tempo acabar, o produto voltará a ficar disponível.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;