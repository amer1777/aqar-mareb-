import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { BOOTSTRAPPED_ADMIN_EMAIL, DEFAULT_PLATFORM_SETTINGS } from '../constants/domain';
import { auth, db, googleProvider } from '../lib/firebase';
import { getFriendlyArabicError, handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  addUserFavorite,
  ensureUserProfile,
  fetchPlatformSettings,
  fetchUserFavorites,
  removeUserFavorite,
} from '../services/firestoreService';
import {
  hasActiveAdvertiserEntitlement,
  hasActivePremiumEntitlement,
} from '../lib/utils';
import type {
  AppNotification,
  PlatformSettings,
  PropertyListing,
  UserFavorite,
  UserProfile,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  canPublishProperty: boolean;
  canViewPhoneNumbers: boolean;
  settings: PlatformSettings;
  refreshSettings: () => Promise<void>;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  favorites: UserFavorite[];
  favoriteIds: Set<string>;
  toggleFavoriteProperty: (property: PropertyListing) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [favorites, setFavorites] = useState<UserFavorite[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSettings = useCallback(async () => {
    const loaded = await fetchPlatformSettings();
    setSettings(loaded);
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setIsAdmin(false);
        setNotifications([]);
        setFavorites([]);
        setAuthReady(true);
        return;
      }

      try {
        // Ensure Firestore profile document exists
        await ensureUserProfile({
          uid: user.uid,
          email: user.email || '',
          fullName: user.displayName || user.email?.split('@')[0] || 'مستخدم عقار مأرب',
        });

        // Verify admin role against bootstrapped email or admins collection
        const isBootstrapped =
          user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        if (isBootstrapped) {
          setIsAdmin(true);
        } else if (user.emailVerified) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', user.uid));
            setIsAdmin(adminSnap.exists());
          } catch {
            setIsAdmin(false);
          }
        } else {
          setIsAdmin(false);
        }

        // Load favorites once
        const favs = await fetchUserFavorites(user.uid);
        setFavorites(favs);
      } catch (err) {
        console.error('Error initializing user session:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Live subscription to own user profile document (for real-time subscription activation/suspension)
  const uid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Live subscription to user notifications (bounded to 30)
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'notifications';
    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubscribe = onSnapshot(
      notifQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setNotifications(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.propertyId)), [favorites]);

  const toggleFavoriteProperty = useCallback(
    async (property: PropertyListing) => {
      if (!firebaseUser) {
        showToast('يرجى تسجيل الدخول أولاً لحفظ العقارات في المفضلة.', 'info');
        return;
      }
      const exists = favoriteIds.has(property.id);
      try {
        if (exists) {
          await removeUserFavorite(firebaseUser.uid, property.id);
          setFavorites((prev) => prev.filter((f) => f.propertyId !== property.id));
          showToast('تمت إزالة العقار من قائمة المفضلة.', 'info');
        } else {
          await addUserFavorite(firebaseUser.uid, property);
          const refreshed = await fetchUserFavorites(firebaseUser.uid);
          setFavorites(refreshed);
          showToast('تم حفظ العقار في قائمة المفضلة بنجاح.', 'success');
        }
      } catch (err) {
        showToast(getFriendlyArabicError(err), 'error');
      }
    },
    [firebaseUser, favoriteIds, showToast]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('مرحباً بك في منصة عقار مأرب.', 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
      throw err;
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('تم تسجيل الخروج بنجاح.', 'info');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    }
  }, [showToast]);

  const canPublishProperty = useMemo(
    () => Boolean(firebaseUser?.emailVerified && hasActiveAdvertiserEntitlement(userProfile, isAdmin)),
    [firebaseUser?.emailVerified, userProfile, isAdmin]
  );

  const canViewPhoneNumbers = useMemo(
    () => Boolean(firebaseUser?.emailVerified && hasActivePremiumEntitlement(userProfile, isAdmin)),
    [firebaseUser?.emailVerified, userProfile, isAdmin]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    canPublishProperty,
    canViewPhoneNumbers,
    settings,
    refreshSettings,
    notifications,
    unreadNotificationsCount,
    favorites,
    favoriteIds,
    toggleFavoriteProperty,
    signInWithGoogle,
    logout,
    toasts,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
