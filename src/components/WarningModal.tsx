import { AlertTriangle, Clock, CheckCircle, X } from 'lucide-react';
import { Product } from '@/types';

interface WarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  product: Product;
}

const WarningModal = ({ isOpen, onClose, onAccept, product }: WarningModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-warning">
            <AlertTriangle className="w-6 h-6" />
            <h2 className="text-xl font-display font-semibold">Atenção!</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-foreground">
          <p className="text-sm leading-relaxed">
            Você está prestes a reservar o presente:{' '}
            <strong className="text-primary">{product.name}</strong>
          </p>

          <div className="space-y-3 bg-muted/50 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                Você terá <strong>10 minutos</strong> para realizar o pagamento via Pix e enviar o comprovante.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                O envio do comprovante é <strong>obrigatório</strong> para confirmar sua compra.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                O administrador irá validar o comprovante manualmente. Se o Pix não cair na conta ou o comprovante for inválido, a compra será <strong>rejeitada</strong> e o produto voltará a ficar disponível.
              </p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Ao continuar, você concorda com estas condições.
          </p>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-lg font-medium border border-border hover:bg-muted transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onAccept}
            className="flex-1 py-3 px-4 rounded-lg font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Entendi, Continuar
          </button>
        </div>
      </div>
    </div>
  );
};

export default WarningModal;
