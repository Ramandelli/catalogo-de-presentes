import { useState, useEffect } from 'react';
import { Gift, Heart } from 'lucide-react';
import GiftCard from '@/components/GiftCard';
import WarningModal from '@/components/WarningModal';
import PaymentModal from '@/components/PaymentModal';
import { useProducts } from '@/hooks/useProducts';
import { useSettings } from '@/hooks/useSettings';
import { Product } from '@/types';
import { getSessionId } from '@/lib/sessionId';
import { cleanupExpiredReservations } from '@/lib/cleanupReservations';

const RESERVATION_STORAGE_KEY = 'active_reservation';

interface StoredReservation {
  productId: string;
  startTime: number; // timestamp when reservation started
  sessionId: string; // unique browser session identifier
}

const Index = () => {
  const { products, loading } = useProducts();
  const { settings } = useSettings();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showWarning, setShowWarning] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [restoredReservation, setRestoredReservation] = useState<StoredReservation | null>(null);

  // Cleanup expired reservations on page load (runs for any visitor)
  useEffect(() => {
    cleanupExpiredReservations();
  }, []);

  // Check for stored reservation on mount
  useEffect(() => {
    const stored = localStorage.getItem(RESERVATION_STORAGE_KEY);
    if (stored) {
      try {
        const reservation: StoredReservation = JSON.parse(stored);
        const currentSessionId = getSessionId();
        
        // Only restore if sessionId matches (same browser)
        if (reservation.sessionId !== currentSessionId) {
          localStorage.removeItem(RESERVATION_STORAGE_KEY);
          return;
        }
        
        const elapsed = Math.floor((Date.now() - reservation.startTime) / 1000);
        const remaining = 600 - elapsed;
        
        // Only restore if there's time remaining
        if (remaining > 0) {
          setRestoredReservation(reservation);
        } else {
          // Reservation expired, clear storage
          localStorage.removeItem(RESERVATION_STORAGE_KEY);
        }
      } catch {
        localStorage.removeItem(RESERVATION_STORAGE_KEY);
      }
    }
  }, []);

  // Restore modal when products load and we have a stored reservation
  useEffect(() => {
    if (restoredReservation && products.length > 0 && !selectedProduct) {
      const product = products.find(p => p.id === restoredReservation.productId);
      // Check if product is reserved AND if the reservedBy matches our session
      const currentSessionId = getSessionId();
      if (product && product.status === 'reserved' && product.reservedBy === currentSessionId) {
        setSelectedProduct(product);
        setShowPayment(true);
      } else {
        // Product no longer reserved by us, clear storage
        localStorage.removeItem(RESERVATION_STORAGE_KEY);
        setRestoredReservation(null);
      }
    }
  }, [restoredReservation, products, selectedProduct]);

  const handleBuy = (product: Product) => {
    setSelectedProduct(product);
    setShowWarning(true);
  };

  const handleAcceptWarning = () => {
    setShowWarning(false);
    setShowPayment(true);
    
    // Store reservation in localStorage with sessionId
    if (selectedProduct) {
      const sessionId = getSessionId();
      const reservation: StoredReservation = {
        productId: selectedProduct.id,
        startTime: Date.now(),
        sessionId
      };
      localStorage.setItem(RESERVATION_STORAGE_KEY, JSON.stringify(reservation));
    }
  };

  const handleClosePayment = () => {
    setShowPayment(false);
    setSelectedProduct(null);
    setRestoredReservation(null);
    // Clear stored reservation
    localStorage.removeItem(RESERVATION_STORAGE_KEY);
  };

  const handleCloseWarning = () => {
    setShowWarning(false);
    setSelectedProduct(null);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-header py-12 px-4">
        <div className="max-w-4xl mx-auto text-center text-primary-foreground">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Gift className="w-10 h-10" />
            <h1 className="text-4xl md:text-5xl font-display font-bold">
              Lista de Presentes
            </h1>
            <Gift className="w-10 h-10" />
          </div>
          
          <div className="space-y-3 mt-6">
            <h2 className="text-2xl md:text-3xl font-display font-semibold flex items-center justify-center gap-2">
              <Heart className="w-6 h-6 fill-current" />
              B-DAY ANNY
              <Heart className="w-6 h-6 fill-current" />
            </h2>
            <div className="space-y-1 text-primary-foreground/90">
              <p className="text-lg">• Selecione seu presente</p>
              <p className="text-lg">• Confirme em 10 minutos enviando comprovante do pix</p>
            </div>
          </div>
        </div>
      </header>

      {/* Products Grid */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Gift className="w-16 h-16 mx-auto text-primary/30 mb-4" />
            <p className="text-xl text-muted-foreground">
              Nenhum presente cadastrado ainda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product, index) => (
              <div
                key={product.id}
                className="animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <GiftCard product={product} onBuy={handleBuy} />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-8 px-4 text-center border-t border-border">
        <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
          © {new Date().getFullYear()} Adriano Ramandelli — Full Stack Developer
        </p>
      </footer>

      {/* Modals */}
      {selectedProduct && (
        <>
          <WarningModal
            isOpen={showWarning}
            onClose={handleCloseWarning}
            onAccept={handleAcceptWarning}
            product={selectedProduct}
          />
          <PaymentModal
            isOpen={showPayment}
            onClose={handleClosePayment}
            product={selectedProduct}
            settings={settings}
            storedStartTime={restoredReservation?.startTime}
          />
        </>
      )}
    </div>
  );
};

export default Index;
