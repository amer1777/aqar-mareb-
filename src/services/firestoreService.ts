import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_PLATFORM_SETTINGS, FIELD_LIMITS } from '../constants/domain';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { cleanupUploadedStoragePaths } from '../lib/storageUpload';
import { generateFirestoreDocId, sanitizeString } from '../lib/utils';
import type {
  AccountType,
  AdminLogRecord,
  AdvertiserType,
  PlatformSettings,
  PropertyContact,
  PropertyListing,
  PropertySearchFilters,
  PropertyStatus,
  PropertyType,
  SavedSearch,
  SubscriptionRecord,
  TransactionType,
  UserFavorite,
  UserProfile,
  ViewHistoryItem,
  ViolationReport,
} from '../types';

// ============================================================================
// Platform Settings
// ============================================================================

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const path = 'settings/platform';
  try {
    const snap = await getDoc(doc(db, 'settings', 'platform'));
    if (!snap.exists()) {
      return DEFAULT_PLATFORM_SETTINGS;
    }
    const data = snap.data() as Partial<PlatformSettings>;
    return {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...data,
      adminWhatsapp: data.adminWhatsapp?.trim() || DEFAULT_PLATFORM_SETTINGS.adminWhatsapp,
      governorates:
        Array.isArray(data.governorates) && data.governorates.length > 0
          ? data.governorates
          : DEFAULT_PLATFORM_SETTINGS.governorates,
      enabledPropertyTypes:
        Array.isArray(data.enabledPropertyTypes) && data.enabledPropertyTypes.length > 0
          ? data.enabledPropertyTypes
          : DEFAULT_PLATFORM_SETTINGS.enabledPropertyTypes,
    };
  } catch (error) {
    console.warn('Could not fetch settings/platform, using defaults:', error);
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function adminSavePlatformSettings(
  settings: Omit<PlatformSettings, 'updatedAt'>,
  admin: { uid: string; email: string }
): Promise<void> {
  const path = 'settings/platform';
  try {
    const batch = writeBatch(db);
    const settingsRef = doc(db, 'settings', 'platform');
    batch.set(settingsRef, {
      adminWhatsapp: sanitizeString(settings.adminWhatsapp, 30),
      advertiserPriceYemeniRial: Math.max(0, Number(settings.advertiserPriceYemeniRial) || 0),
      premiumPriceYemeniRial: Math.max(0, Number(settings.premiumPriceYemeniRial) || 0),
      subscriptionDurationDays: Math.min(365, Math.max(1, Number(settings.subscriptionDurationDays) || 30)),
      siteName: sanitizeString(settings.siteName || 'عقار مأرب', 100),
      siteTagline: sanitizeString(settings.siteTagline || '', 300),
      contactEmail: sanitizeString(settings.contactEmail || '', 150),
      governorates: settings.governorates.slice(0, 30),
      enabledPropertyTypes: settings.enabledPropertyTypes.slice(0, 20),
      updatedAt: serverTimestamp(),
    });

    const logId = generateFirestoreDocId('log');
    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: 'update_platform_settings',
      targetType: 'settings',
      targetId: 'platform',
      summary: `تحديث إعدادات المنصة (واتساب الإدارة: ${settings.adminWhatsapp || 'غير محدد'}، اشتراك المعلن: ${settings.advertiserPriceYemeniRial} ر.ي، المميز: ${settings.premiumPriceYemeniRial} ر.ي)`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// User Profile Management
// ============================================================================

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  phone?: string;
  accountType?: AccountType;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const safeName = sanitizeString(params.fullName || params.email.split('@')[0] || 'مستخدم عقار مأرب', FIELD_LIMITS.fullNameMax);
    const finalName = safeName.length >= 2 ? safeName : 'مستخدم عقار مأرب';

    const payload = {
      uid: params.uid,
      fullName: finalName,
      email: sanitizeString(params.email, 150),
      phone: sanitizeString(params.phone || '', FIELD_LIMITS.phoneMax),
      accountType: params.accountType || 'visitor',
      isVerifiedAdvertiser: false,
      isSuspended: false,
      advertiserSubStatus: 'none',
      advertiserSubStart: null,
      advertiserSubEnd: null,
      premiumSubStatus: 'none',
      premiumSubStart: null,
      premiumSubEnd: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, payload);
    const createdSnap = await getDoc(userRef);
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnUserProfile(
  uid: string,
  updates: { fullName: string; phone: string; accountType: AccountType }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: sanitizeString(updates.fullName, FIELD_LIMITS.fullNameMax),
      phone: sanitizeString(updates.phone, FIELD_LIMITS.phoneMax),
      accountType: updates.accountType,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Properties (Public Listing + Isolated Protected Contact)
// ============================================================================

export async function fetchPublishedProperties(maxCount = 120): Promise<PropertyListing[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, 'properties'),
      where('status', 'in', ['available', 'rented', 'sold']),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyListing, 'id'>) }));
    return items.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() ?? 0;
      const bTime = b.createdAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function applyPropertyFilters(
  list: PropertyListing[],
  filters: Partial<PropertySearchFilters>
): PropertyListing[] {
  const result = list.filter((p) => {
    if (filters.transactionType && p.transactionType !== filters.transactionType) return false;
    if (filters.propertyType && p.propertyType !== filters.propertyType) return false;
    if (filters.governorate && p.governorate !== filters.governorate) return false;
    if (filters.district && p.district !== filters.district) return false;
    if (filters.neighborhood) {
      const needle = filters.neighborhood.trim().toLowerCase();
      if (!p.neighborhood.toLowerCase().includes(needle)) return false;
    }
    if (filters.street) {
      const needle = filters.street.trim().toLowerCase();
      if (!p.street.toLowerCase().includes(needle)) return false;
    }
    if (filters.minPrice) {
      const minP = Number(filters.minPrice);
      if (!Number.isNaN(minP) && p.priceYemeniRial < minP) return false;
    }
    if (filters.maxPrice) {
      const maxP = Number(filters.maxPrice);
      if (!Number.isNaN(maxP) && p.priceYemeniRial > maxP) return false;
    }
    if (filters.minArea) {
      const minA = Number(filters.minArea);
      if (!Number.isNaN(minA) && p.areaSqm < minA) return false;
    }
    if (filters.maxArea) {
      const maxA = Number(filters.maxArea);
      if (!Number.isNaN(maxA) && p.areaSqm > maxA) return false;
    }
    if (filters.minRooms) {
      const minR = Number(filters.minRooms);
      if (!Number.isNaN(minR) && p.rooms < minR) return false;
    }
    if (filters.queryText) {
      const q = filters.queryText.trim().toLowerCase();
      const haystack = `${p.title} ${p.description} ${p.governorate} ${p.district} ${p.neighborhood} ${p.street} ${p.locationNotes}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (filters.sortBy === 'price_asc') {
    return [...result].sort((a, b) => a.priceYemeniRial - b.priceYemeniRial);
  }
  if (filters.sortBy === 'price_desc') {
    return [...result].sort((a, b) => b.priceYemeniRial - a.priceYemeniRial);
  }
  return [...result].sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.createdAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  });
}

export async function fetchPropertyById(propertyId: string): Promise<PropertyListing | null> {
  const path = `properties/${propertyId}`;
  try {
    const snap = await getDoc(doc(db, 'properties', propertyId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<PropertyListing, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Fetches protected advertiser phone number from isolated split collection.
 * Strictly guarded by Firestore Security Rules: returns null if unauthorized.
 */
export async function fetchProtectedPropertyContact(
  propertyId: string
): Promise<{ contact: PropertyContact | null; denied: boolean }> {
  try {
    const snap = await getDoc(doc(db, 'properties', propertyId, 'contact', 'info'));
    if (!snap.exists()) {
      return { contact: null, denied: false };
    }
    return { contact: snap.data() as PropertyContact, denied: false };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return { contact: null, denied: true };
    }
    throw error;
  }
}

export async function fetchOwnerProperties(ownerId: string): Promise<PropertyListing[]> {
  const path = 'properties';
  try {
    const q = query(collection(db, 'properties'), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyListing, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SavePropertyInput {
  propertyId: string;
  ownerId: string;
  advertiserName: string;
  advertiserType: AdvertiserType;
  advertiserVerified: boolean;
  title: string;
  propertyType: PropertyType;
  transactionType: TransactionType;
  priceYemeniRial: number;
  isNegotiable: boolean;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  description: string;
  governorate: string;
  district: string;
  neighborhood: string;
  street: string;
  locationNotes: string;
  images: string[];
  coverImage: string;
  contactPhone: string;
  contactWhatsapp: string;
  status?: PropertyStatus;
}

export async function createPropertyWithContact(input: SavePropertyInput): Promise<void> {
  const path = `properties/${input.propertyId}`;
  try {
    const batch = writeBatch(db);
    const propRef = doc(db, 'properties', input.propertyId);
    const contactRef = doc(db, 'properties', input.propertyId, 'contact', 'info');

    batch.set(propRef, {
      ownerId: input.ownerId,
      advertiserName: sanitizeString(input.advertiserName, FIELD_LIMITS.fullNameMax),
      advertiserType: input.advertiserType,
      advertiserVerified: Boolean(input.advertiserVerified),
      title: sanitizeString(input.title, FIELD_LIMITS.titleMax),
      propertyType: input.propertyType,
      transactionType: input.transactionType,
      priceYemeniRial: Math.max(1, Number(input.priceYemeniRial)),
      isNegotiable: Boolean(input.isNegotiable),
      areaSqm: Math.max(1, Number(input.areaSqm)),
      rooms: Math.max(0, Number(input.rooms) || 0),
      bathrooms: Math.max(0, Number(input.bathrooms) || 0),
      description: sanitizeString(input.description, FIELD_LIMITS.descriptionMax),
      governorate: sanitizeString(input.governorate, FIELD_LIMITS.governorateMax),
      district: sanitizeString(input.district, FIELD_LIMITS.districtMax),
      neighborhood: sanitizeString(input.neighborhood, FIELD_LIMITS.neighborhoodMax),
      street: sanitizeString(input.street || '', FIELD_LIMITS.streetMax),
      locationNotes: sanitizeString(input.locationNotes || '', FIELD_LIMITS.locationNotesMax),
      images: input.images.slice(0, FIELD_LIMITS.maxImages),
      coverImage: input.coverImage || input.images[0] || '',
      status: 'available',
      isFeatured: false,
      viewsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(contactRef, {
      ownerId: input.ownerId,
      phone: sanitizeString(input.contactPhone, FIELD_LIMITS.phoneMax),
      whatsapp: sanitizeString(input.contactWhatsapp || '', FIELD_LIMITS.phoneMax),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePropertyWithContact(input: SavePropertyInput): Promise<void> {
  const path = `properties/${input.propertyId}`;
  try {
    const batch = writeBatch(db);
    const propRef = doc(db, 'properties', input.propertyId);
    const contactRef = doc(db, 'properties', input.propertyId, 'contact', 'info');

    batch.update(propRef, {
      advertiserName: sanitizeString(input.advertiserName, FIELD_LIMITS.fullNameMax),
      advertiserType: input.advertiserType,
      title: sanitizeString(input.title, FIELD_LIMITS.titleMax),
      propertyType: input.propertyType,
      transactionType: input.transactionType,
      priceYemeniRial: Math.max(1, Number(input.priceYemeniRial)),
      isNegotiable: Boolean(input.isNegotiable),
      areaSqm: Math.max(1, Number(input.areaSqm)),
      rooms: Math.max(0, Number(input.rooms) || 0),
      bathrooms: Math.max(0, Number(input.bathrooms) || 0),
      description: sanitizeString(input.description, FIELD_LIMITS.descriptionMax),
      governorate: sanitizeString(input.governorate, FIELD_LIMITS.governorateMax),
      district: sanitizeString(input.district, FIELD_LIMITS.districtMax),
      neighborhood: sanitizeString(input.neighborhood, FIELD_LIMITS.neighborhoodMax),
      street: sanitizeString(input.street || '', FIELD_LIMITS.streetMax),
      locationNotes: sanitizeString(input.locationNotes || '', FIELD_LIMITS.locationNotesMax),
      images: input.images.slice(0, FIELD_LIMITS.maxImages),
      coverImage: input.coverImage || input.images[0] || '',
      status: input.status || 'available',
      updatedAt: serverTimestamp(),
    });

    batch.update(contactRef, {
      phone: sanitizeString(input.contactPhone, FIELD_LIMITS.phoneMax),
      whatsapp: sanitizeString(input.contactWhatsapp || '', FIELD_LIMITS.phoneMax),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOwnerPropertyStatus(
  propertyId: string,
  status: 'available' | 'rented' | 'sold'
): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePropertyCompletely(propertyId: string, imageUrls: string[]): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'properties', propertyId, 'contact', 'info'));
    batch.delete(doc(db, 'properties', propertyId));
    await batch.commit();
    if (imageUrls.length > 0) {
      await cleanupUploadedStoragePaths(imageUrls);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementPropertyViewCount(property: PropertyListing): Promise<void> {
  try {
    await updateDoc(doc(db, 'properties', property.id), {
      viewsCount: (property.viewsCount || 0) + 1,
    });
  } catch {
    // Best-effort view count increment for verified signed-in users
  }
}

// ============================================================================
// User Subcollections: Favorites, Saved Searches, View History, Notifications
// ============================================================================

export async function fetchUserFavorites(uid: string): Promise<UserFavorite[]> {
  const path = `users/${uid}/favorites`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'favorites'), limit(100)));
    return snap.docs
      .map((d) => d.data() as UserFavorite)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addUserFavorite(uid: string, property: PropertyListing): Promise<void> {
  const path = `users/${uid}/favorites/${property.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'favorites', property.id), {
      propertyId: property.id,
      title: sanitizeString(property.title, 160),
      priceYemeniRial: property.priceYemeniRial,
      coverImage: property.coverImage || property.images[0] || '',
      district: property.district,
      neighborhood: property.neighborhood,
      transactionType: property.transactionType,
      propertyType: property.propertyType,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserFavorite(uid: string, propertyId: string): Promise<void> {
  const path = `users/${uid}/favorites/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSavedSearches(uid: string): Promise<SavedSearch[]> {
  const path = `users/${uid}/savedSearches`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'savedSearches'), limit(50)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SavedSearch, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSavedSearch(
  uid: string,
  payload: Omit<SavedSearch, 'id' | 'createdAt'>
): Promise<string> {
  const searchId = generateFirestoreDocId('search');
  const path = `users/${uid}/savedSearches/${searchId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedSearches', searchId), {
      label: sanitizeString(payload.label, 120),
      transactionType: sanitizeString(payload.transactionType, 20),
      propertyType: sanitizeString(payload.propertyType, 40),
      governorate: sanitizeString(payload.governorate, 80),
      district: sanitizeString(payload.district, 80),
      neighborhood: sanitizeString(payload.neighborhood, 100),
      alertsEnabled: Boolean(payload.alertsEnabled),
      createdAt: serverTimestamp(),
    });
    return searchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleSavedSearchAlerts(
  uid: string,
  searchId: string,
  alertsEnabled: boolean
): Promise<void> {
  const path = `users/${uid}/savedSearches/${searchId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'savedSearches', searchId), { alertsEnabled });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavedSearch(uid: string, searchId: string): Promise<void> {
  const path = `users/${uid}/savedSearches/${searchId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedSearches', searchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordUserViewHistory(uid: string, property: PropertyListing): Promise<void> {
  try {
    const refDoc = doc(db, 'users', uid, 'viewHistory', property.id);
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      await updateDoc(refDoc, {
        title: sanitizeString(property.title, 160),
        priceYemeniRial: property.priceYemeniRial,
        coverImage: property.coverImage || property.images[0] || '',
        viewedAt: serverTimestamp(),
      });
    } else {
      await setDoc(refDoc, {
        propertyId: property.id,
        title: sanitizeString(property.title, 160),
        priceYemeniRial: property.priceYemeniRial,
        coverImage: property.coverImage || property.images[0] || '',
        district: property.district,
        neighborhood: property.neighborhood,
        transactionType: property.transactionType,
        viewedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking history recording
  }
}

export async function fetchUserViewHistory(uid: string): Promise<ViewHistoryItem[]> {
  const path = `users/${uid}/viewHistory`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'viewHistory'), limit(50)));
    return snap.docs
      .map((d) => d.data() as ViewHistoryItem)
      .sort((a, b) => (b.viewedAt?.toMillis?.() ?? 0) - (a.viewedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserSubscriptions(uid: string): Promise<SubscriptionRecord[]> {
  const path = 'subscriptions';
  try {
    const snap = await getDocs(
      query(collection(db, 'subscriptions'), where('userId', '==', uid), limit(50))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SubscriptionRecord, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================================
// Violation Reports
// ============================================================================

export async function submitViolationReport(params: {
  propertyId: string;
  propertyTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
}): Promise<void> {
  const reportId = generateFirestoreDocId('rep');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      propertyId: params.propertyId,
      propertyTitle: sanitizeString(params.propertyTitle, 160),
      reporterId: params.reporterId,
      reporterName: sanitizeString(params.reporterName, 120),
      reason: sanitizeString(params.reason, 120),
      details: sanitizeString(params.details, 1200),
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// Admin Management Operations (Protected by isAdmin() in Firestore Rules)
// ============================================================================

export async function adminFetchAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(200)));
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllProperties(): Promise<PropertyListing[]> {
  const path = 'properties';
  try {
    const snap = await getDocs(query(collection(db, 'properties'), limit(250)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyListing, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllSubscriptions(): Promise<SubscriptionRecord[]> {
  const path = 'subscriptions';
  try {
    const snap = await getDocs(query(collection(db, 'subscriptions'), limit(250)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SubscriptionRecord, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllReports(): Promise<ViolationReport[]> {
  const path = 'reports';
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ViolationReport, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAuditLogs(): Promise<AdminLogRecord[]> {
  const path = 'admin_logs';
  try {
    const snap = await getDocs(
      query(collection(db, 'admin_logs'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminLogRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminActivateSubscription(params: {
  targetUser: UserProfile;
  planType: 'advertiser' | 'premium';
  amountYemeniRial: number;
  durationDays: number;
  paymentMethodNote: string;
  admin: { uid: string; email: string };
}): Promise<void> {
  const { targetUser, planType, amountYemeniRial, durationDays, paymentMethodNote, admin } = params;
  const subId = generateFirestoreDocId('sub');
  const notifId = generateFirestoreDocId('notif');
  const logId = generateFirestoreDocId('log');
  const path = `users/${targetUser.uid}`;

  try {
    const now = new Date();
    const currentEnd =
      planType === 'advertiser'
        ? targetUser.advertiserSubEnd?.toDate?.()
        : targetUser.premiumSubEnd?.toDate?.();
    const baseDate = currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
    const endDate = new Date(baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const startTs = Timestamp.fromDate(now);
    const endTs = Timestamp.fromDate(endDate);

    const batch = writeBatch(db);
    const userRef = doc(db, 'users', targetUser.uid);

    if (planType === 'advertiser') {
      const nextAccountType: AccountType =
        targetUser.accountType === 'visitor' || targetUser.accountType === 'premium'
          ? 'advertiser_owner'
          : targetUser.accountType;
      batch.update(userRef, {
        accountType: nextAccountType,
        advertiserSubStatus: 'active',
        advertiserSubStart: startTs,
        advertiserSubEnd: endTs,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        premiumSubStatus: 'active',
        premiumSubStart: startTs,
        premiumSubEnd: endTs,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'subscriptions', subId), {
      userId: targetUser.uid,
      userName: targetUser.fullName,
      userEmail: targetUser.email,
      planType,
      amountYemeniRial: Math.max(0, Number(amountYemeniRial)),
      durationDays: Math.max(1, Number(durationDays)),
      status: 'active',
      startDate: startTs,
      endDate: endTs,
      paymentMethodNote: sanitizeString(paymentMethodNote || 'اتفاق مباشر عبر واتساب الإدارة', 300),
      activatedByAdminId: admin.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const planAr = planType === 'advertiser' ? 'اشتراك المعلن' : 'اشتراك المستخدم المميز';
    batch.set(doc(db, 'notifications', notifId), {
      userId: targetUser.uid,
      title: `تم تفعيل ${planAr} بنجاح`,
      message: `تم تفعيل ${planAr} لمدة ${durationDays} يوماً حتى تاريخ ${new Intl.DateTimeFormat('ar-YE').format(endDate)}. يمكنك الآن الاستفادة من كافة صلاحيات الباقة.`,
      type: 'subscription_activated',
      isRead: false,
      link: planType === 'advertiser' ? '/dashboard/advertiser' : '/dashboard/premium',
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: `activate_${planType}_subscription`,
      targetType: 'subscription',
      targetId: subId,
      summary: `تفعيل ${planAr} للمستخدم ${targetUser.fullName} (${targetUser.email}) بمبلغ ${amountYemeniRial} ر.ي لمدة ${durationDays} يوماً`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminSuspendSubscription(params: {
  targetUser: UserProfile;
  planType: 'advertiser' | 'premium';
  admin: { uid: string; email: string };
}): Promise<void> {
  const { targetUser, planType, admin } = params;
  const notifId = generateFirestoreDocId('notif');
  const logId = generateFirestoreDocId('log');
  const path = `users/${targetUser.uid}`;

  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', targetUser.uid);

    if (planType === 'advertiser') {
      batch.update(userRef, {
        advertiserSubStatus: 'suspended',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        premiumSubStatus: 'suspended',
        updatedAt: serverTimestamp(),
      });
    }

    const planAr = planType === 'advertiser' ? 'اشتراك المعلن' : 'اشتراك المستخدم المميز';
    batch.set(doc(db, 'notifications', notifId), {
      userId: targetUser.uid,
      title: `تم إيقاف ${planAr}`,
      message: `تم إيقاف ${planAr} الخاص بحسابك من قبل الإدارة. للتوضيح أو إعادة التفعيل يرجى التواصل مع إدارة عقار مأرب.`,
      type: 'subscription_suspended',
      isRead: false,
      link: '/subscriptions',
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: `suspend_${planType}_subscription`,
      targetType: 'user',
      targetId: targetUser.uid,
      summary: `إيقاف ${planAr} للمستخدم ${targetUser.fullName} (${targetUser.email})`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateUserControls(params: {
  targetUser: UserProfile;
  updates: Partial<Pick<UserProfile, 'isSuspended' | 'isVerifiedAdvertiser' | 'accountType'>>;
  summary: string;
  admin: { uid: string; email: string };
}): Promise<void> {
  const { targetUser, updates, summary, admin } = params;
  const logId = generateFirestoreDocId('log');
  const path = `users/${targetUser.uid}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: 'update_user_controls',
      targetType: 'user',
      targetId: targetUser.uid,
      summary,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminModerateProperty(params: {
  property: PropertyListing;
  status: PropertyStatus;
  isFeatured: boolean;
  admin: { uid: string; email: string };
}): Promise<void> {
  const { property, status, isFeatured, admin } = params;
  const logId = generateFirestoreDocId('log');
  const path = `properties/${property.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'properties', property.id), {
      status,
      isFeatured,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: 'moderate_property',
      targetType: 'property',
      targetId: property.id,
      summary: `تعديل حالة العقار "${property.title}" إلى (${status})، مميز: ${isFeatured ? 'نعم' : 'لا'}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeletePropertyWithLog(
  property: PropertyListing,
  admin: { uid: string; email: string }
): Promise<void> {
  const logId = generateFirestoreDocId('log');
  const path = `properties/${property.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'properties', property.id, 'contact', 'info'));
    batch.delete(doc(db, 'properties', property.id));
    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: 'delete_property',
      targetType: 'property',
      targetId: property.id,
      summary: `حذف العقار المخالف "${property.title}" للمعلن ${property.advertiserName}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    if (property.images.length > 0) {
      await cleanupUploadedStoragePaths(property.images);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminResolveReport(params: {
  report: ViolationReport;
  status: ViolationReport['status'];
  adminNote: string;
  admin: { uid: string; email: string };
}): Promise<void> {
  const { report, status, adminNote, admin } = params;
  const logId = generateFirestoreDocId('log');
  const path = `reports/${report.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'reports', report.id), {
      status,
      adminNote: sanitizeString(adminNote, 500),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admin_logs', logId), {
      adminId: admin.uid,
      adminEmail: admin.email,
      action: 'resolve_report',
      targetType: 'report',
      targetId: report.id,
      summary: `تحديث حالة البلاغ على العقار "${report.propertyTitle}" إلى (${status})`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
