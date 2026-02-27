'use client';

import {
  createContext,
  useState,
  useEffect,
  useContext,
  ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import { AppUser } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { createUserProfileDocument } from '@/lib/firebase-actions';
import { useFirebase } from '@/firebase/provider';

type AuthContextType = {
  user: AppUser | null;
  loading: boolean;
  signUp: (email, password) => Promise<any>;
  signIn: (email, password) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  logOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { auth, db } = useFirebase();
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        await createUserProfileDocument(db, user);
      }
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth, db]);

  const signUp = async (email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    // createUserProfileDocument is now called in onAuthStateChanged
    return userCredential;
  }

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    // createUserProfileDocument is now called in onAuthStateChanged
    return userCredential;
  };

  const logOut = async () => {
    await signOut(auth);
    router.push('/');
  };

  const value = {
    user,
    loading,
    signUp,
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    signInWithGoogle,
    logOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
