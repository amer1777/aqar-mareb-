/**
 * Aqar Mareb – Firestore Security Rules Verification Matrix ("Dirty Dozen" Payloads)
 *
 * Run against Firebase Local Emulator Suite (`firebase emulators:exec "npx tsx firestore.rules.test.ts"`
 * with @firebase/rules-unit-testing installed when running local emulator CI).
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: 'visitor' | 'free_user' | 'expired_premium' | 'expired_advertiser' | 'advertiser_b' | 'spoofed_admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Admin Escalation',
    operation: 'create',
    path: 'admins/user_attacker',
    actor: 'free_user',
    payload: { uid: 'user_attacker', email: 'attacker@example.com', fullName: 'Attacker', createdAt: 'SERVER_TIMESTAMP' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Subscription Activation on Signup',
    operation: 'create',
    path: 'users/user_attacker',
    actor: 'free_user',
    payload: {
      uid: 'user_attacker',
      fullName: 'Attacker',
      email: 'attacker@example.com',
      phone: '',
      accountType: 'advertiser_owner',
      isVerifiedAdvertiser: true,
      isSuspended: false,
      advertiserSubStatus: 'active',
      premiumSubStatus: 'active',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Subscription Upgrade on Update',
    operation: 'update',
    path: 'users/user_attacker',
    actor: 'free_user',
    payload: { premiumSubStatus: 'active', updatedAt: 'SERVER_TIMESTAMP' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on User Profile',
    operation: 'update',
    path: 'users/user_attacker',
    actor: 'free_user',
    payload: { fullName: 'Valid Name', isAdmin: true, updatedAt: 'SERVER_TIMESTAMP' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unverified Admin Email Spoof',
    operation: 'list',
    path: 'admin_logs',
    actor: 'spoofed_admin',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Free Visitor Phone Scraping',
    operation: 'get',
    path: 'properties/prop_1/contact/info',
    actor: 'visitor',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Expired Premium User Phone Scraping',
    operation: 'get',
    path: 'properties/prop_1/contact/info',
    actor: 'expired_premium',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Publishing Property Without Active Advertiser Subscription',
    operation: 'create',
    path: 'properties/prop_unauthorized',
    actor: 'expired_advertiser',
    payload: { ownerId: 'expired_advertiser', title: 'منزل في مأرب', status: 'available' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Cross-Advertiser Property Hijack',
    operation: 'update',
    path: 'properties/prop_owned_by_a',
    actor: 'advertiser_b',
    payload: { title: 'عنوان مخترق', updatedAt: 'SERVER_TIMESTAMP' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Admin Suspension Bypass by Owner',
    operation: 'update',
    path: 'properties/prop_suspended_by_admin',
    actor: 'advertiser_b',
    payload: { status: 'available', updatedAt: 'SERVER_TIMESTAMP' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized Image Array (>15) & ID Poisoning',
    operation: 'create',
    path: 'properties/invalid$$id$$with$$symbols',
    actor: 'advertiser_b',
    payload: { images: Array.from({ length: 16 }, (_, i) => `https://example.com/${i}.jpg`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp & Blanket Users List Scraping',
    operation: 'list',
    path: 'users',
    actor: 'free_user',
    expected: 'PERMISSION_DENIED',
  },
];
