import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const ADMIN_EMAIL = '2410501125@mahasiswa.upnvj.ac.id';

async function syncUserProfile(currentUser: User): Promise<void> {
  if (!currentUser.emailVerified || !currentUser.email) return;

  const userRef = doc(db, 'users', currentUser.uid);
  const privateRef = doc(db, 'users', currentUser.uid, 'private', 'info');

  try {
    const existingSnap = await getDoc(userRef);
    const displayName = (currentUser.displayName || currentUser.email.split('@')[0] || 'Pengguna')
      .trim()
      .slice(0, 100);
    const photoURL = (currentUser.photoURL || '').slice(0, 500);
    const email = currentUser.email.trim().slice(0, 120);

    const batch = writeBatch(db);

    if (!existingSnap.exists()) {
      const profileData: Record<string, unknown> = {
        uid: currentUser.uid,
        displayName,
        role: 'user',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) profileData.photoURL = photoURL;

      batch.set(userRef, profileData);
      batch.set(privateRef, {
        uid: currentUser.uid,
        email,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      const data = existingSnap.data();
      const needsProfileUpdate =
        data.displayName !== displayName || (photoURL && data.photoURL !== photoURL);

      if (needsProfileUpdate) {
        const updateData: Record<string, unknown> = {
          displayName,
          updatedAt: serverTimestamp(),
        };
        if (photoURL) updateData.photoURL = photoURL;
        batch.update(userRef, updateData);
        await batch.commit();
      }
    }
  } catch (error) {
    // Surface permission errors via structured handler, avoid crashing login silently on offline
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
    }
    console.warn('Profile sync skipped:', message);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void syncUserProfile(firebaseUser).catch((err) => {
          console.error('User profile sync error:', err);
        });
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      setAuthError(
        error instanceof Error ? error.message : 'Gagal masuk dengan Google.'
      );
      return null;
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const isAdmin = Boolean(
    user && user.emailVerified && user.email === ADMIN_EMAIL
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        isAdmin,
        signInWithGoogle,
        signOutUser,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
