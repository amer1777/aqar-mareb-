import type { Timestamp } from 'firebase/firestore';
import type { SubscriptionStatus, UserProfile } from '../types';

export function formatYemeniRial(amount: number): string {
  return `${new Intl.NumberFormat('ar-YE').format(Math.round(amount))} ر.ي`;
}

export function formatNumberAr(num: number): string {
  return new Intl.NumberFormat('ar-YE').format(num);
}

export function timestampToDate(ts: Timestamp | null | undefined): Date | null {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') {
    return ts.toDate();
  }
  return null;
}

export function formatArabicDate(ts: Timestamp | null | undefined): string {
  const date = timestampToDate(ts);
  if (!date) return '—';
  return new Intl.DateTimeFormat('ar-YE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function formatArabicDateTime(ts: Timestamp | null | undefined): string {
  const date = timestampToDate(ts);
  if (!date) return '—';
  return new Intl.DateTimeFormat('ar-YE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getRemainingDays(endTs: Timestamp | null | undefined): number {
  const end = timestampToDate(endTs);
  if (!end) return 0;
  const diffMs = end.getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isSubscriptionCurrentlyActive(
  status: SubscriptionStatus,
  endTs: Timestamp | null | undefined,
  isSuspended = false
): boolean {
  if (isSuspended || status !== 'active') return false;
  const end = timestampToDate(endTs);
  if (!end) return false;
  return end.getTime() > Date.now();
}

export function getEffectiveSubStatus(
  status: SubscriptionStatus,
  endTs: Timestamp | null | undefined
): SubscriptionStatus {
  if (status === 'active') {
    const end = timestampToDate(endTs);
    if (!end || end.getTime() <= Date.now()) {
      return 'expired';
    }
  }
  return status;
}

export function hasActiveAdvertiserEntitlement(profile: UserProfile | null, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  if (!profile) return false;
  return isSubscriptionCurrentlyActive(
    profile.advertiserSubStatus,
    profile.advertiserSubEnd,
    profile.isSuspended
  );
}

export function hasActivePremiumEntitlement(profile: UserProfile | null, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  if (!profile) return false;
  return isSubscriptionCurrentlyActive(
    profile.premiumSubStatus,
    profile.premiumSubEnd,
    profile.isSuspended
  );
}

/**
 * Builds an official WhatsApp chat link using ONLY the admin WhatsApp number
 * saved in Firestore platform settings. Returns null if not yet configured by Admin.
 */
export function buildAdminWhatsAppUrl(adminWhatsapp: string, message: string): string | null {
  const cleaned = adminWhatsapp.replace(/[^\d]/g, '');
  if (!cleaned || cleaned.length < 8) {
    return null;
  }
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function generateFirestoreDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`;
}
