import type { Timestamp } from 'firebase/firestore';

export type AccountType =
  | 'visitor'
  | 'advertiser_owner'
  | 'advertiser_agent'
  | 'advertiser_office'
  | 'premium';

export type SubscriptionStatus = 'none' | 'active' | 'expired' | 'suspended';

export type PropertyType =
  | 'house'
  | 'villa'
  | 'apartment'
  | 'land'
  | 'residential_plan'
  | 'shop'
  | 'office'
  | 'warehouse'
  | 'investment'
  | 'commercial_other';

export type TransactionType = 'sale' | 'rent';

export type AdvertiserType = 'owner' | 'agent' | 'office';

export type PropertyStatus =
  | 'available'
  | 'rented'
  | 'sold'
  | 'hidden_by_admin'
  | 'suspended_by_admin'
  | 'subscription_expired';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  accountType: AccountType;
  isVerifiedAdvertiser: boolean;
  isSuspended: boolean;
  advertiserSubStatus: SubscriptionStatus;
  advertiserSubStart: Timestamp | null;
  advertiserSubEnd: Timestamp | null;
  premiumSubStatus: SubscriptionStatus;
  premiumSubStart: Timestamp | null;
  premiumSubEnd: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PropertyListing {
  id: string;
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
  status: PropertyStatus;
  isFeatured: boolean;
  viewsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PropertyContact {
  ownerId: string;
  phone: string;
  whatsapp: string;
  updatedAt: Timestamp;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  planType: 'advertiser' | 'premium';
  amountYemeniRial: number;
  durationDays: number;
  status: 'active' | 'expired' | 'suspended';
  startDate: Timestamp;
  endDate: Timestamp;
  paymentMethodNote: string;
  activatedByAdminId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | 'subscription_activated'
    | 'subscription_expired'
    | 'subscription_suspended'
    | 'property_alert'
    | 'admin_notice';
  isRead: boolean;
  link: string;
  createdAt: Timestamp;
}

export interface ViolationReport {
  id: string;
  propertyId: string;
  propertyTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  adminNote: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface GovernorateLocation {
  name: string;
  districts: {
    name: string;
    neighborhoods: string[];
  }[];
}

export interface PlatformSettings {
  adminWhatsapp: string;
  advertiserPriceYemeniRial: number;
  premiumPriceYemeniRial: number;
  subscriptionDurationDays: number;
  siteName: string;
  siteTagline: string;
  contactEmail: string;
  governorates: GovernorateLocation[];
  enabledPropertyTypes: PropertyType[];
  updatedAt?: Timestamp;
}

export interface AdminLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: 'user' | 'property' | 'subscription' | 'report' | 'settings';
  targetId: string;
  summary: string;
  createdAt: Timestamp;
}

export interface UserFavorite {
  propertyId: string;
  title: string;
  priceYemeniRial: number;
  coverImage: string;
  district: string;
  neighborhood: string;
  transactionType: TransactionType;
  propertyType: PropertyType;
  createdAt: Timestamp;
}

export interface SavedSearch {
  id: string;
  label: string;
  transactionType: string;
  propertyType: string;
  governorate: string;
  district: string;
  neighborhood: string;
  alertsEnabled: boolean;
  createdAt: Timestamp;
}

export interface ViewHistoryItem {
  propertyId: string;
  title: string;
  priceYemeniRial: number;
  coverImage: string;
  district: string;
  neighborhood: string;
  transactionType: TransactionType;
  viewedAt: Timestamp;
}

export interface PropertySearchFilters {
  transactionType: '' | TransactionType;
  propertyType: '' | PropertyType;
  governorate: string;
  district: string;
  neighborhood: string;
  street: string;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  minRooms: string;
  sortBy: 'newest' | 'price_asc' | 'price_desc';
  queryText: string;
}
