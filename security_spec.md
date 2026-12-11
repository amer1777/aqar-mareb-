# Aqar Mareb – Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Strict PII & Phone Isolation**: Public property documents (`/properties/{propertyId}`) MUST NEVER contain advertiser phone numbers. Phone numbers live exclusively at `/properties/{propertyId}/contact/info`, readable ONLY by the listing owner, an authorized Admin, or a verified user whose `/users/{uid}` document has `isSuspended == false && premiumSubStatus == 'active' && premiumSubEnd > request.time`.
2. **Zero Self-Promotion**: No user can grant themselves admin rights, mark themselves as verified, lift a suspension, or activate/extend their own advertiser or premium subscription.
3. **Active Subscription Gate for Publishing**: A property can only be created by a verified user whose `/users/{uid}` document has `isSuspended == false && advertiserSubStatus == 'active' && advertiserSubEnd > request.time` (or Admin). Automatic expiry is enforced via `request.time`.
4. **Ownership Integrity**: An advertiser cannot modify or delete another advertiser's property or contact record, nor override an admin suspension (`suspended_by_admin` / `hidden_by_admin`).
5. **Immutable Audit Trail**: `/admin_logs/{logId}` can only be read and created by an authorized Admin and can never be modified or deleted.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time` on creation/update; `createdAt` and `ownerId`/`uid` are strictly immutable.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Non-admin user attempts `CREATE /admins/{uid}` with their own UID.
2. **Self-Subscription Activation on Signup**: New user attempts `CREATE /users/{uid}` with `advertiserSubStatus: 'active'` or `premiumSubStatus: 'active'`.
3. **Self-Subscription Upgrade on Update**: Existing user attempts `UPDATE /users/{uid}` changing `premiumSubStatus` or `premiumSubEnd`.
4. **Shadow Field Injection**: User attempts `UPDATE /users/{uid}` injecting ghost field `isAdmin: true`.
5. **Unverified Admin Email Spoof**: User with matching admin email but `email_verified: false` attempts `READ /admin_logs/{id}`.
6. **Free Visitor Phone Scraping**: Unauthenticated visitor or free user attempts `GET /properties/{propertyId}/contact/info`.
7. **Expired Premium User Phone Scraping**: User with `premiumSubStatus: 'active'` but `premiumSubEnd < request.time` attempts `GET /properties/{propertyId}/contact/info`.
8. **Publishing Without Active Subscription**: User with `advertiserSubStatus: 'none'` or `advertiserSubEnd < request.time` attempts `CREATE /properties/{propertyId}`.
9. **Cross-Advertiser Property Hijack**: Active Advertiser B attempts `UPDATE /properties/{propertyId}` owned by Advertiser A.
10. **Admin Suspension Bypass**: Advertiser A attempts `UPDATE /properties/{propertyId}` to set `status: 'available'` when `existing().status == 'suspended_by_admin'`.
11. **Oversized Image Array / ID Poisoning**: Advertiser attempts `CREATE /properties/{150-char-invalid-id}` or uploads 16 image URLs in `images` array.
12. **Client-Forged Timestamp / Unauthenticated Query Scraping**: User attempts `CREATE /reports/{reportId}` with client-supplied past `createdAt`, or non-admin attempts `LIST /users`.
