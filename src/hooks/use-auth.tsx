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
  getAuth,
} from 'firebase/auth';
import { AppUser } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { app } from '@/firebase';
import { createUserProfileDocument } from '@/lib/firebase-actions';

type AuthContextType = {
  user: AppUser | null;
  loading: boolean;
  signUp: (email, password) => Promise<any>;
  signIn: typeof signInWithEmailAndPassword;
  logOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const auth = getAuth(app);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  const signUp = async (email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await createUserProfileDocument(userCredential.user);
    return userCredential;
  }

  const logOut = async () => {
    await signOut(auth);
    router.push('/');
  };

  const value = {
    user,
    loading,
    signUp,
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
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
