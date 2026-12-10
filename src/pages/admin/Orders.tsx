import { useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { usePurchases } from '@/hooks/usePurchases';
import { ShoppingCart, Eye, Check, X as XIcon, Loader2, User, Phone, Calendar } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { Purchase } from '@/types';

const AdminOrders = () => {
  const { purchases, loading } = usePurchases();
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleApprove = async (purchase: Purchase) => {
    setIsProcessing(true);
    try {
      await updateDoc(doc(db, 'purchases', purchase.id), {
        status: 'approved',
        updatedAt: serverTimestamp()
      });
      
      await updateDoc(doc(db, 'products', purchase.productId), {
        status: 'sold',
        updatedAt: serverTimestamp()
      });
      
      toast.success('Compra aprovada com sucesso!');
      setSelectedPurchase(null);
    } catch (error) {
      console.error('Error approving purchase:', error);
      toast.error('Erro ao aprovar compra.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (purchase: Purchase) => {
    if (!confirm('Deseja realmente rejeitar esta compra? O produto voltará a ficar disponível.')) return;
    
    setIsProcessing(true);
    try {
      await updateDoc(doc(db, 'purchases', purchase.id), {
        status: 'rejected',
        updatedAt: serverTimestamp()
      });
      
      await updateDoc(doc(db, 'products', purchase.productId), {
        status: 'available',
        reservedAt: null,
        reservedBy: null,
        updatedAt: serverTimestamp()
      });
      
      toast.success('Compra rejeitada. Produto disponível novamente.');
      setSelectedPurchase(null);
    } catch (error) {
      console.error('Error rejecting purchase:', error);
      toast.error('Erro ao rejeitar compra.');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(date);
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { class: string; label: string }> = {
      pending: { class: 'status-pending', label: 'Pendente' },
      analyzing: { class: 'status-pending', label: 'Em análise' },
      approved: { class: 'status-approved', label: 'Aprovado' },
      rejected: { class: 'status-rejected', label: 'Rejeitado' }
    };
    const badge = badges[status] || badges.pending;
    return <span className={`status-badge ${badge.class}`}>{badge.label}</span>;
  };

  const pendingPurchases = purchases.filter(p => p.status === 'analyzing' || p.status === 'pending');
  const processedPurchases = purchases.filter(p => p.status === 'approved' || p.status === 'rejected');

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Pedidos</h1>
          <p className="text-muted-foreground">Gerencie as compras e comprovantes</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : purchases.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-xl border border-border">
            <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Nenhum pedido ainda.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Pending */}
            {pendingPurchases.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
                  Em Análise ({pendingPurchases.length})
                </h2>
                <div className="grid gap-4">
                  {pendingPurchases.map((purchase) => (
                    <div
                      key={purchase.id}
                      className="bg-card rounded-xl border border-border p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <img
                          src={purchase.productImageUrl}
                          alt={purchase.productName}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                        <div className="flex-1 space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-semibold text-foreground">{purchase.productName}</h3>
                              <p className="text-lg font-bold text-primary">{formatPrice(purchase.productPrice)}</p>
                            </div>
                            {getStatusBadge(purchase.status)}
                          </div>
                          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {purchase.buyerName}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-4 h-4" />
                              {purchase.buyerPhone}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {formatDate(purchase.createdAt)}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedPurchase(purchase)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted hover:bg-muted/80 text-foreground transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            Ver
                          </button>
                          <button
                            onClick={() => handleApprove(purchase)}
                            disabled={isProcessing}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-success text-success-foreground hover:bg-success/90 transition-colors"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleReject(purchase)}
                            disabled={isProcessing}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
                          >
                            <XIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Processed */}
            {processedPurchases.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Histórico ({processedPurchases.length})
                </h2>
                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Produto</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Comprador</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Valor</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Data</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {processedPurchases.map((purchase) => (
                          <tr key={purchase.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={purchase.productImageUrl}
                                  alt={purchase.productName}
                                  className="w-10 h-10 rounded-lg object-cover"
                                />
                                <span className="font-medium text-foreground">{purchase.productName}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{purchase.buyerName}</td>
                            <td className="px-4 py-3 font-medium text-foreground">{formatPrice(purchase.productPrice)}</td>
                            <td className="px-4 py-3 text-muted-foreground">{formatDate(purchase.createdAt)}</td>
                            <td className="px-4 py-3">{getStatusBadge(purchase.status)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {selectedPurchase && (
        <div className="modal-overlay" onClick={() => setSelectedPurchase(null)}>
          <div className="modal-content p-6 max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-semibold text-foreground">
                Detalhes do Pedido
              </h2>
              <button
                onClick={() => setSelectedPurchase(null)}
                className="p-1 rounded-full hover:bg-muted transition-colors"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="flex gap-4">
                <img
                  src={selectedPurchase.productImageUrl}
                  alt={selectedPurchase.productName}
                  className="w-24 h-24 rounded-lg object-cover"
                />
                <div>
                  <h3 className="font-semibold text-foreground">{selectedPurchase.productName}</h3>
                  <p className="text-2xl font-bold text-primary">{formatPrice(selectedPurchase.productPrice)}</p>
                  {getStatusBadge(selectedPurchase.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Comprador</p>
                  <p className="font-medium text-foreground">{selectedPurchase.buyerName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Telefone</p>
                  <p className="font-medium text-foreground">{selectedPurchase.buyerPhone}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Data/Hora</p>
                  <p className="font-medium text-foreground">{formatDate(selectedPurchase.createdAt)}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-foreground mb-2">Comprovante Pix:</p>
                <a
                  href={selectedPurchase.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <img
                    src={selectedPurchase.receiptUrl}
                    alt="Comprovante"
                    className="w-full max-h-96 object-contain rounded-lg border border-border cursor-pointer hover:opacity-90 transition-opacity"
                  />
                </a>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Clique na imagem para abrir em tamanho completo
                </p>
              </div>

              {selectedPurchase.status === 'analyzing' && (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleReject(selectedPurchase)}
                    disabled={isProcessing}
                    className="flex-1 py-3 px-4 rounded-lg font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <XIcon className="w-5 h-5" />}
                    Rejeitar
                  </button>
                  <button
                    onClick={() => handleApprove(selectedPurchase)}
                    disabled={isProcessing}
                    className="flex-1 py-3 px-4 rounded-lg font-medium bg-success text-success-foreground hover:bg-success/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                    Aprovar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminOrders;
