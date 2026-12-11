import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { sendEmailVerification } from 'firebase/auth';
import { Bell, CheckCircle2, LogOut, Shield, User as UserIcon } from 'lucide-react';
import { ACCOUNT_TYPE_LABELS } from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import { markNotificationRead, updateOwnUserProfile } from '../services/firestoreService';
import {
  formatArabicDate,
  formatArabicDateTime,
  getEffectiveSubStatus,
  getRemainingDays,
} from '../lib/utils';
import type { AccountType } from '../types';

export function ProfilePage() {
  const {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    notifications,
    logout,
    showToast,
  } = useApp();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('visitor');
  const [saving, setSaving] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName);
      setPhone(userProfile.phone || '');
      setAccountType(userProfile.accountType);
    }
  }, [userProfile]);

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-[#555D58]">
        جارٍ تحميل بيانات الحساب...
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/auth" replace />;
  }

  const advStatus = userProfile
    ? getEffectiveSubStatus(userProfile.advertiserSubStatus, userProfile.advertiserSubEnd)
    : 'none';
  const premStatus = userProfile
    ? getEffectiveSubStatus(userProfile.premiumSubStatus, userProfile.premiumSubEnd)
    : 'none';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('يجب أن يكون الاسم حرفين على الأقل.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateOwnUserProfile(firebaseUser.uid, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        accountType,
      });
      showToast('تم حفظ تعديلات الملف الشخصي بنجاح.', 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setSendingVerify(true);
    try {
      await sendEmailVerification(firebaseUser);
      showToast('تم إرسال رسالة التحقق إلى بريدك الإلكتروني.', 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setSendingVerify(false);
    }
  };

  const statusText = (s: string) =>
    s === 'active'
      ? 'فعال'
      : s === 'expired'
        ? 'منتهي الصلاحية'
        : s === 'suspended'
          ? 'موقوف من الإدارة'
          : 'غير مشترك';

  return (
    <div className="bg-[#FAF8F3] py-12 min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Account Summary */}
        <div className="bg-[#0D281D] text-[#FAF8F3] p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-xs text-[#C9A86A]">الملف الشخصي واللوحات</p>
            <h1 className="font-display text-3xl font-bold">
              {userProfile?.fullName || firebaseUser.displayName || 'مستخدم عقار مأرب'}
            </h1>
            <p className="text-xs text-[#D6D3C8] font-mono" dir="ltr">
              {firebaseUser.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/advertiser"
              className="px-4 py-2.5 bg-[#B89352] text-[#0D281D] text-xs sm:text-sm font-semibold hover:bg-[#C9A86A]"
            >
              لوحة المعلن
            </Link>
            <Link
              to="/dashboard/premium"
              className="px-4 py-2.5 bg-[#143B2B] border border-[#2C624A] text-[#FAF8F3] text-xs sm:text-sm font-semibold hover:bg-[#1F4E3A]"
            >
              لوحة المستخدم المميز
            </Link>
            {isAdmin && (
              <Link
                to="/dashboard/admin"
                className="px-4 py-2.5 bg-white text-[#0D281D] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
              >
                <Shield className="w-4 h-4 text-[#B89352]" />
                <span>لوحة الإدارة</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2.5 border border-[#2C624A] text-[#E6E2D6] hover:text-white text-xs sm:text-sm inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Email Verification Alert */}
        {!firebaseUser.emailVerified && (
          <div className="bg-amber-50 border border-amber-300 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-amber-950">
              <strong>بريدك الإلكتروني غير مؤكد بعد:</strong> لتفعيل نشر العقارات وكشف أرقام الهواتف عند الاشتراك، يرجى تأكيد بريدك الإلكتروني.
            </div>
            <button
              type="button"
              disabled={sendingVerify}
              onClick={() => void handleResendVerification()}
              className="px-4 py-2 bg-amber-900 text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {sendingVerify ? 'جارٍ الإرسال...' : 'إعادة إرسال رابط التحقق'}
            </button>
          </div>
        )}

        {/* Suspended Alert */}
        {userProfile?.isSuspended && (
          <div className="bg-red-50 border border-red-300 p-5 text-sm text-red-900">
            <strong>تنبيه:</strong> تم إيقاف هذا الحساب من قبل إدارة المنصة. للتوضيح يرجى التواصل مع الإدارة.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Edit Account Form */}
          <div className="lg:col-span-6 bg-white border border-[#E4DFD4] p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-[#F0ECE2]">
              <UserIcon className="w-5 h-5 text-[#B89352]" />
              <h2 className="font-display text-2xl font-bold text-[#0D281D]">تعديل بيانات الحساب</h2>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">الاسم الكامل / اسم المكتب</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">رقم الهاتف الشخصي</label>
                <input
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="77XXXXXXX"
                  dir="ltr"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">صفة الحساب</label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as AccountType)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((key) => (
                    <option key={key} value={key}>
                      {ACCOUNT_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3.5 bg-[#FAF8F3] border border-[#EFECE4] text-xs text-[#555D58] space-y-1">
                <p>
                  معرّف الحساب (لإرساله للإدارة عند الاشتراك):{' '}
                  <span className="font-mono text-[#0D281D] select-all">{firebaseUser.uid}</span>
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] text-sm font-semibold disabled:opacity-50"
              >
                {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
              </button>
            </form>
          </div>

          {/* Subscriptions Status & Notifications */}
          <div className="lg:col-span-6 space-y-6">
            {/* Subscriptions Summary */}
            <div className="bg-white border border-[#E4DFD4] p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE2]">
                <h2 className="font-display text-2xl font-bold text-[#0D281D]">حالة الاشتراكات</h2>
                <Link to="/subscriptions" className="text-xs font-semibold text-[#8E6F36] hover:underline">
                  تفاصيل الباقات ←
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-[#FAF8F3] border border-[#E4DFD4] space-y-1.5">
                  <p className="text-xs text-[#6B736E]">اشتراك المعلن</p>
                  <p className="text-base font-bold text-[#0D281D]">{statusText(advStatus)}</p>
                  {advStatus === 'active' && userProfile?.advertiserSubEnd && (
                    <p className="text-xs text-[#4A524E] tabular-nums">
                      ينتهي: {formatArabicDate(userProfile.advertiserSubEnd)} (متبقي{' '}
                      {getRemainingDays(userProfile.advertiserSubEnd)} يوماً)
                    </p>
                  )}
                </div>

                <div className="p-4 bg-[#FAF8F3] border border-[#E4DFD4] space-y-1.5">
                  <p className="text-xs text-[#6B736E]">اشتراك المستخدم المميز</p>
                  <p className="text-base font-bold text-[#0D281D]">{statusText(premStatus)}</p>
                  {premStatus === 'active' && userProfile?.premiumSubEnd && (
                    <p className="text-xs text-[#4A524E] tabular-nums">
                      ينتهي: {formatArabicDate(userProfile.premiumSubEnd)} (متبقي{' '}
                      {getRemainingDays(userProfile.premiumSubEnd)} يوماً)
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* In-App Notifications */}
            <div className="bg-white border border-[#E4DFD4] p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#F0ECE2]">
                <Bell className="w-5 h-5 text-[#B89352]" />
                <h2 className="font-display text-2xl font-bold text-[#0D281D]">الإشعارات</h2>
              </div>

              {notifications.length === 0 ? (
                <p className="text-sm text-[#6B736E] py-4 text-center">
                  لا توجد إشعارات جديدة حالياً.
                </p>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 border text-sm space-y-1.5 ${
                        n.isRead ? 'bg-[#FAF8F3] border-[#EFECE4]' : 'bg-white border-[#B89352]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-[#0D281D]">{n.title}</h3>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => void markNotificationRead(n.id)}
                            className="text-xs text-[#8E6F36] hover:underline shrink-0 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>تمت القراءة</span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[#4A524E] leading-relaxed">{n.message}</p>
                      <p className="text-[11px] text-[#7A827D] tabular-nums">
                        {formatArabicDateTime(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
