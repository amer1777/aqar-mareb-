import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Building2, Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { PROPERTY_STATUS_LABELS, PROPERTY_TYPE_MAP, TRANSACTION_LABELS } from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import {
  deletePropertyCompletely,
  fetchOwnerProperties,
  updateOwnerPropertyStatus,
} from '../services/firestoreService';
import {
  formatArabicDate,
  formatNumberAr,
  formatYemeniRial,
  getEffectiveSubStatus,
  getRemainingDays,
} from '../lib/utils';
import { WhatsAppSubscribeButton } from '../components/WhatsAppSubscribeButton';
import type { PropertyListing } from '../types';

export function AdvertiserDashboardPage() {
  const { authReady, firebaseUser, userProfile, isAdmin, canPublishProperty, showToast } = useApp();
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let active = true;
    setLoading(true);
    fetchOwnerProperties(firebaseUser.uid)
      .then((list) => {
        if (active) setProperties(list);
      })
      .catch((err) => {
        if (active) showToast(getFriendlyArabicError(err), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser, showToast]);

  if (!authReady) {
    return <div className="py-16 text-center text-sm text-[#555D58]">جارٍ التحميل...</div>;
  }

  if (!firebaseUser) {
    return <Navigate to="/auth" replace />;
  }

  const subStatus = userProfile
    ? getEffectiveSubStatus(userProfile.advertiserSubStatus, userProfile.advertiserSubEnd)
    : 'none';
  const remainingDays = getRemainingDays(userProfile?.advertiserSubEnd);
  const totalViews = properties.reduce((acc, p) => acc + (p.viewsCount || 0), 0);

  const handleStatusChange = async (prop: PropertyListing, nextStatus: 'available' | 'rented' | 'sold') => {
    setBusyId(prop.id);
    try {
      await updateOwnerPropertyStatus(prop.id, nextStatus);
      setProperties((prev) => prev.map((p) => (p.id === prop.id ? { ...p, status: nextStatus } : p)));
      showToast(`تم تحديث حالة العقار إلى "${PROPERTY_STATUS_LABELS[nextStatus]}".`, 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (prop: PropertyListing) => {
    setBusyId(prop.id);
    try {
      await deletePropertyCompletely(prop.id, prop.images);
      setProperties((prev) => prev.filter((p) => p.id !== prop.id));
      showToast('تم حذف العقار وصوره بالكامل بنجاح.', 'info');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-[#FAF8F3] py-10 min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Bar */}
        <div className="bg-[#0D281D] text-[#FAF8F3] p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs text-[#C9A86A]">لوحة تحكم المعلن</p>
            <h1 className="font-display text-3xl font-bold">
              إدارة العقارات واشتراك النشر
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/premium"
              className="px-4 py-2.5 border border-[#2C624A] text-[#FAF8F3] text-xs sm:text-sm hover:bg-[#143B2B]"
            >
              لوحة المستخدم المميز
            </Link>
            {isAdmin && (
              <Link
                to="/dashboard/admin"
                className="px-4 py-2.5 bg-white text-[#0D281D] text-xs sm:text-sm font-bold"
              >
                لوحة الإدارة
              </Link>
            )}
            <Link
              to="/dashboard/advertiser/add"
              className="px-5 py-2.5 bg-[#B89352] text-[#0D281D] hover:bg-[#C9A86A] text-sm font-bold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة عقار جديد</span>
            </Link>
          </div>
        </div>

        {/* KPI & Subscription Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-white border border-[#E4DFD4] p-5">
            <p className="text-xs text-[#6B736E] mb-1">إجمالي عقاراتي</p>
            <p className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
              {formatNumberAr(properties.length)}
            </p>
          </div>

          <div className="bg-white border border-[#E4DFD4] p-5">
            <p className="text-xs text-[#6B736E] mb-1">إجمالي المشاهدات</p>
            <p className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
              {formatNumberAr(totalViews)}
            </p>
          </div>

          <div className="bg-white border border-[#E4DFD4] p-5">
            <p className="text-xs text-[#6B736E] mb-1">حالة اشتراك المعلن</p>
            <p className="text-lg font-bold text-[#0D281D]">
              {isAdmin
                ? 'صلاحية مدير (فعال)'
                : subStatus === 'active'
                  ? `فعال (متبقي ${remainingDays} يوماً)`
                  : subStatus === 'expired'
                    ? 'منتهي الصلاحية'
                    : subStatus === 'suspended'
                      ? 'موقوف من الإدارة'
                      : 'غير مشترك بعد'}
            </p>
            {userProfile?.advertiserSubStart && (
              <p className="text-[11px] text-[#6B736E] mt-1 tabular-nums">
                من {formatArabicDate(userProfile.advertiserSubStart)} إلى{' '}
                {formatArabicDate(userProfile.advertiserSubEnd)}
              </p>
            )}
          </div>

          <div className="bg-white border border-[#E4DFD4] p-5 flex flex-col justify-center">
            <WhatsAppSubscribeButton
              planType="advertiser"
              isRenewal={subStatus === 'active' || subStatus === 'expired'}
              className="w-full bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] text-xs py-2.5 px-3"
              label={subStatus === 'active' ? 'تجديد اشتراك المعلن' : 'تفعيل اشتراك المعلن'}
            />
          </div>
        </div>

        {/* Listings Table */}
        <div className="bg-white border border-[#E4DFD4]">
          <div className="px-6 py-4 border-b border-[#E4DFD4] flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#0D281D]">عقاراتي المنشورة</h2>
            <span className="text-xs text-[#555D58] tabular-nums">{properties.length} إعلان</span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-[#555D58]">جارٍ تحميل عقاراتك...</div>
          ) : properties.length === 0 ? (
            <div className="p-14 text-center space-y-4">
              <Building2 className="w-10 h-10 text-[#B89352] mx-auto" />
              <h3 className="font-display text-2xl font-bold text-[#0D281D]">
                لم تقم بإضافة أي عقار بعد
              </h3>
              <p className="text-sm text-[#555D58] max-w-md mx-auto">
                {canPublishProperty
                  ? 'اشتراكك فعال! يمكنك الآن إضافة أول عقار لك مع حتى 15 صورة ونشره فوراً.'
                  : 'فعّل اشتراك المعلن عبر واتساب الإدارة لتتمكن من إضافة ونشر عقاراتك فوراً.'}
              </p>
              <Link
                to="/dashboard/advertiser/add"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0D281D] text-[#FAF8F3] text-sm font-semibold"
              >
                <Plus className="w-4 h-4 text-[#C9A86A]" />
                <span>إضافة عقار الآن</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-[#FAF8F3] border-b border-[#E4DFD4] text-xs text-[#555D58]">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">العقار</th>
                    <th className="py-3.5 px-4 font-semibold">السعر</th>
                    <th className="py-3.5 px-4 font-semibold">الموقع</th>
                    <th className="py-3.5 px-4 font-semibold">المشاهدات</th>
                    <th className="py-3.5 px-4 font-semibold">الحالة</th>
                    <th className="py-3.5 px-4 font-semibold">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE2]">
                  {properties.map((prop) => {
                    const isModerated =
                      prop.status === 'hidden_by_admin' || prop.status === 'suspended_by_admin';
                    return (
                      <tr key={prop.id} className="hover:bg-[#FAF8F3]/60">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <img
                              src={prop.coverImage || prop.images[0]}
                              alt={prop.title}
                              referrerPolicy="no-referrer"
                              className="w-16 h-12 object-cover bg-[#F3EFE6] shrink-0"
                            />
                            <div>
                              <Link
                                to={`/property/${prop.id}`}
                                className="font-semibold text-[#0D281D] hover:text-[#B89352] line-clamp-1"
                              >
                                {prop.title}
                              </Link>
                              <p className="text-xs text-[#6B736E]">
                                {PROPERTY_TYPE_MAP[prop.propertyType]?.label} ·{' '}
                                {TRANSACTION_LABELS[prop.transactionType]}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 font-semibold text-[#0D281D] tabular-nums whitespace-nowrap">
                          {formatYemeniRial(prop.priceYemeniRial)}
                        </td>
                        <td className="py-4 px-4 text-xs text-[#4A524E] whitespace-nowrap">
                          {prop.neighborhood}، {prop.district}
                        </td>
                        <td className="py-4 px-4 tabular-nums text-[#4A524E]">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5 text-[#B89352]" />
                            {formatNumberAr(prop.viewsCount || 0)}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          {isModerated ? (
                            <span className="text-xs font-semibold text-red-700">
                              {PROPERTY_STATUS_LABELS[prop.status]}
                            </span>
                          ) : (
                            <select
                              disabled={busyId === prop.id || !canPublishProperty}
                              value={prop.status}
                              onChange={(e) =>
                                void handleStatusChange(
                                  prop,
                                  e.target.value as 'available' | 'rented' | 'sold'
                                )
                              }
                              className="h-9 px-2.5 bg-[#FAF8F3] border border-[#D9D3C5] text-xs font-medium"
                            >
                              <option value="available">متاح</option>
                              <option value="rented">مؤجر</option>
                              <option value="sold">مباع</option>
                            </select>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            {!isModerated && canPublishProperty && (
                              <Link
                                to={`/dashboard/advertiser/edit/${prop.id}`}
                                className="p-2 border border-[#D9D3C5] text-[#0D281D] hover:border-[#0D281D]"
                                title="تعديل العقار"
                              >
                                <Edit3 className="w-4 h-4" />
                              </Link>
                            )}
                            <button
                              type="button"
                              disabled={busyId === prop.id}
                              onClick={() => void handleDelete(prop)}
                              className="p-2 border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-40"
                              title="حذف العقار"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
