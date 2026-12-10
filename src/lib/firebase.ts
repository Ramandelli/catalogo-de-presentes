import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "SUA_FIREBASE_API_KEY",
  authDomain: "aniversarioanny.firebaseapp.com",
  projectId: "aniversarioanny",
  storageBucket: "aniversarioanny.firebasestorage.app",
  messagingSenderId: "775783584212",
  appId: "1:775783584212:web:58140ea21ad0afe4b08641",
  measurementId: "G-0QJ75CQQF8"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;

// 🔥 FORÇA persistência compatível com mobile
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error('Erro ao definir persistência auth:', err);
});