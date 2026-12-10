import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  signInAnonymously,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import { auth } from '@/lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    let signingIn = false;

    const init = async () => {
      try {
        await setPersistence(auth, browserLocalPersistence);
      } catch (e) {
        console.warn('setPersistence falhou (mobile webview?):', e);
      }

      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (!active) return;

        if (firebaseUser) {
          // Usuário já autenticado (anônimo ou admin)
          setUser(firebaseUser);
          setLoading(false);
          return;
        }

        // Sem usuário — tenta login anônimo UMA vez
        if (signingIn) return;
        signingIn = true;

        try {
          const cred = await signInAnonymously(auth);
          if (!active) return;
          // onAuthStateChanged será disparado novamente com o user,
          // mas atualizamos aqui para garantir no mobile
          setUser(cred.user);
        } catch (err) {
          console.error('Erro ao autenticar anonimamente:', err);
        } finally {
          if (active) setLoading(false);
          signingIn = false;
        }
      });
    };

    init();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};