import { collection, query, where, getDocs, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const RESERVATION_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Cleans up expired reservations in Firestore.
 * Called automatically when any user loads the public page.
 * Checks for products with status='reserved' where reservedAt + 10min < now
 */
export const cleanupExpiredReservations = async (): Promise<number> => {
  try {
    const productsRef = collection(db, 'products');
    const reservedQuery = query(productsRef, where('status', '==', 'reserved'));
    const snapshot = await getDocs(reservedQuery);
    
    const now = Date.now();
    let cleanedCount = 0;
    
    const cleanupPromises = snapshot.docs.map(async (docSnapshot) => {
      const data = docSnapshot.data();
      const reservedAt = data.reservedAt?.toDate?.() || data.reservedAt;
      
      if (!reservedAt) {
        // No reservedAt timestamp, clean up immediately
        await releaseProduct(docSnapshot.id);
        cleanedCount++;
        return;
      }
      
      const reservedTime = reservedAt instanceof Date ? reservedAt.getTime() : new Date(reservedAt).getTime();
      const expiresAt = reservedTime + RESERVATION_TIMEOUT_MS;
      
      if (now > expiresAt) {
        console.log(`Cleaning up expired reservation for product ${docSnapshot.id}`);
        await releaseProduct(docSnapshot.id);
        cleanedCount++;
      }
    });
    
    await Promise.all(cleanupPromises);
    
    if (cleanedCount > 0) {
      console.log(`Cleaned up ${cleanedCount} expired reservation(s)`);
    }
    
    return cleanedCount;
  } catch (error) {
    console.error('Error cleaning up expired reservations:', error);
    return 0;
  }
};

/**
 * Releases a product back to available status
 */
const releaseProduct = async (productId: string): Promise<void> => {
  await updateDoc(doc(db, 'products', productId), {
    status: 'available',
    reservedAt: null,
    reservedBy: null,
    updatedAt: Timestamp.now()
  });
};
