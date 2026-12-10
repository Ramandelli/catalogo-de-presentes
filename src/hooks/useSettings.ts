import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Settings } from '@/types';

export const useSettings = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'settings', 'payment'),
      (doc) => {
        if (doc.exists()) {
          setSettings({
            ...doc.data(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date(),
          } as Settings);
        }
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching settings:', err);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  return { settings, loading };
};
