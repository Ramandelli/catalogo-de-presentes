import { useState, useRef, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { useSettings } from '@/hooks/useSettings';
import { QrCode, Key, Loader2, Upload, Save, Check } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { toast } from 'sonner';

const AdminSettings = () => {
  const { settings, loading } = useSettings();
  const [pixKey, setPixKey] = useState('');
  const [qrCode, setQrCode] = useState<File | null>(null);
  const [qrCodePreview, setQrCodePreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings) {
      setPixKey(settings.pixKey || '');
      setQrCodePreview(settings.qrCodeUrl || null);
    }
  }, [settings]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Máximo 5MB.');
        return;
      }
      setQrCode(file);
      const reader = new FileReader();
      reader.onload = () => setQrCodePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!pixKey.trim()) {
      toast.error('Preencha a chave Pix.');
      return;
    }

    setIsSaving(true);
    try {
      let qrCodeUrl = settings?.qrCodeUrl || '';
      
      if (qrCode) {
        const qrRef = ref(storage, `settings/qrcode_${Date.now()}.png`);
        await uploadBytes(qrRef, qrCode);
        qrCodeUrl = await getDownloadURL(qrRef);
      }

      await setDoc(doc(db, 'settings', 'payment'), {
        pixKey: pixKey.trim(),
        qrCodeUrl,
        updatedAt: serverTimestamp()
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast.success('Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Erro ao salvar configurações.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Configurações</h1>
          <p className="text-muted-foreground">Configure o pagamento via Pix</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border p-6 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <Key className="w-4 h-4" />
                Chave Pix
              </label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder="CPF, CNPJ, Email, Telefone ou Chave Aleatória"
                className="input-field"
              />
              <p className="text-xs text-muted-foreground">
                Esta chave será exibida para os compradores realizarem o pagamento.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                QR Code do Pix
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="file-upload"
              >
                {qrCodePreview ? (
                  <img
                    src={qrCodePreview}
                    alt="QR Code"
                    className="max-h-48 mx-auto rounded-lg"
                  />
                ) : (
                  <div className="space-y-2 py-8">
                    <Upload className="w-12 h-12 mx-auto text-primary/50" />
                    <p className="text-sm text-muted-foreground">
                      Clique para enviar a imagem do QR Code
                    </p>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Faça upload de uma imagem do QR Code gerado pelo seu banco para facilitar o pagamento.
              </p>
            </div>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-4 rounded-lg font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Salvando...
                </>
              ) : saved ? (
                <>
                  <Check className="w-5 h-5" />
                  Salvo!
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Salvar Configurações
                </>
              )}
            </button>
          </div>
        )}

        <div className="bg-muted/50 rounded-xl p-6">
          <h3 className="font-semibold text-foreground mb-2">Como funciona?</h3>
          <ul className="text-sm text-muted-foreground space-y-2">
            <li>• A chave Pix e o QR Code serão exibidos para os compradores no momento do pagamento.</li>
            <li>• Os compradores terão 10 minutos para realizar o Pix e enviar o comprovante.</li>
            <li>• Você receberá o comprovante e poderá aprovar ou rejeitar a compra.</li>
            <li>• Se rejeitada, o produto volta automaticamente para disponível.</li>
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
