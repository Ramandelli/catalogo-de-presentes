import { Product } from '@/types';
import { Gift, ShoppingBag } from 'lucide-react';

interface GiftCardProps {
  product: Product;
  onBuy: (product: Product) => void;
}

const GiftCard = ({ product, onBuy }: GiftCardProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const getStatusButton = () => {
    switch (product.status) {
      case 'available':
        return (
          <button
            onClick={() => onBuy(product)}
            className="w-full py-3 px-4 rounded-lg font-medium transition-all duration-300 btn-available flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
          >
            <ShoppingBag className="w-4 h-4" />
            Comprar
          </button>
        );
      case 'reserved':
        return (
          <button
            disabled
            className="w-full py-3 px-4 rounded-lg font-medium btn-reserved flex items-center justify-center gap-2"
          >
            Reservado
          </button>
        );
      case 'analyzing':
      case 'sold':
        return (
          <button
            disabled
            className="w-full py-3 px-4 rounded-lg font-medium btn-unavailable flex items-center justify-center gap-2"
          >
            Indisponível
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="card-gift animate-fade-in">
      <div className="relative aspect-square overflow-hidden bg-muted">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Gift className="w-16 h-16 text-primary/30" />
          </div>
        )}
        {product.status === 'analyzing' && (
          <div className="absolute top-2 right-2">
            <span className="status-badge status-pending">Em análise</span>
          </div>
        )}
        {product.status === 'sold' && (
          <div className="absolute top-2 right-2">
            <span className="status-badge status-approved">Comprado</span>
          </div>
        )}
      </div>
      <div className="p-4 space-y-3">
        <h3 className="font-display text-lg font-semibold text-foreground line-clamp-1">
          {product.name}
        </h3>
        <p className="text-sm text-muted-foreground line-clamp-2">
          {product.description}
        </p>
        <p className="text-xl font-bold text-primary">
          {formatPrice(product.price)}
        </p>
        {getStatusButton()}
      </div>
    </div>
  );
};

export default GiftCard;
