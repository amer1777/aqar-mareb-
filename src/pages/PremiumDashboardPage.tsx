import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Bell, Bookmark, Clock, Heart, Trash2 } from 'lucide-react';
import { TRANSACTION_LABELS } from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import {
  deleteSavedSearch,
  fetchSavedSearches,
  fetchUserViewHistory,
  markNotificationRead,
  removeUserFavorite,
  toggleSavedSearchAlerts,
} from '../services/firestoreService';
import {
  formatArabicDate,
  formatArabicDateTime,
  formatYemeniRial,
  getEffectiveSubStatus,
  getRemainingDays,
} from '../lib/utils';
import { WhatsAppSubscribeButton } from '../components/WhatsAppSubscribeButton';
import type { SavedSearch, ViewHistoryItem } from '../types';

export function PremiumDashboardPage() {
  const {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    favorites,
    notifications,
    showToast,
  } = useApp();

  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [viewHistory, setViewHistory] = useState<ViewHistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<'favorites' | 'searches' | 'history' | 'alerts'>('favorites');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let active = true;
    setLoading(true);
    Promise.all([
      fetchSavedSearches(firebaseUser.uid),
      fetchUserViewHistory(firebaseUser.uid),
    ])
      .then(([searches, history]) => {
        if (!active) return;
        setSavedSearches(searches);
        setViewHistory(history);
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

  const premStatus = userProfile
    ? getEffectiveSubStatus(userProfile.premiumSubStatus, userProfile.premiumSubEnd)
    : 'none';
  const remainingDays = getRemainingDays(userProfile?.premiumSubEnd);

  const handleToggleAlert = async (item: SavedSearch) => {
    try {
      await toggleSavedSearchAlerts(firebaseUser.uid, item.id, !item.alertsEnabled);
      setSavedSearches((prev) =>
        prev.map((s) => (s.id === item.id ? { ...s, alertsEnabled: !item.alertsEnabled } : s))
      );
      showToast('تم تحديث إعداد التنبيهات.', 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    }
  };

  const handleDeleteSearch = async (searchId: string) => {
    try {
      await deleteSavedSearch(firebaseUser.uid, searchId);
      setSavedSearches((prev) => prev.filter((s) => s.id !== searchId));
      showToast('تم حذف البحث المحفوظ.', 'info');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    }
  };

  const handleRemoveFav = async (propertyId: string) => {
    try {
      await removeUserFavorite(firebaseUser.uid, propertyId);
      showToast('تمت إزالة العقار من المفضلة. قم بتحديث الصفحة إذا لزم الأمر.', 'info');
      window.location.reload();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    }
  };

  return (
    <div className="bg-[#FAF8F3] py-10 min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="bg-[#0D281D] text-[#FAF8F3] p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs text-[#C9A86A]">لوحة المستخدم المميز</p>
            <h1 className="font-display text-3xl font-bold">
              المفضلة، عمليات البحث، وسجل المشاهدات
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/advertiser"
              className="px-4 py-2.5 border border-[#2C624A] text-[#FAF8F3] text-xs sm:text-sm hover:bg-[#143B2B]"
            >
              لوحة المعلن
            </Link>
            <Link
              to="/properties"
              className="px-5 py-2.5 bg-[#B89352] text-[#0D281D] text-sm font-bold hover:bg-[#C9A86A]"
            >
              تصفح العقارات
            </Link>
          </div>
        </div>

        {/* Subscription Card */}
        <div className="bg-white border border-[#E4DFD4] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs text-[#6B736E]">حالة اشتراك المستخدم المميز (كشف أرقام المعلنين)</p>
            <p className="font-display text-2xl font-bold text-[#0D281D]">
              {isAdmin
                ? 'صلاحية مدير (كشف الأرقام متاح)'
                : premStatus === 'active'
                  ? `فعال – متبقي ${remainingDays} يوماً`
                  : premStatus === 'expired'
                    ? 'منتهي الصلاحية – أرقام الهواتف محجوبة حتى التجديد'
                    : premStatus === 'suspended'
                      ? 'موقوف من الإدارة'
                      : 'غير مشترك بعد – فعّل الباقة للتواصل المباشر مع المعلنين'}
            </p>
            {userProfile?.premiumSubStart && (
              <p className="text-xs text-[#555D58] tabular-nums">
                تاريخ البداية: {formatArabicDate(userProfile.premiumSubStart)} · تاريخ الانتهاء:{' '}
                {formatArabicDate(userProfile.premiumSubEnd)}
              </p>
            )}
          </div>
          <div className="shrink-0">
            <WhatsAppSubscribeButton
              planType="premium"
              isRenewal={premStatus === 'active' || premStatus === 'expired'}
              className="bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B]"
              label={premStatus === 'active' ? 'تجديد الاشتراك عبر واتساب' : 'تفعيل اشتراك المستخدم المميز'}
            />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E4DFD4] overflow-x-auto">
          {[
            { id: 'favorites', label: `المفضلة (${favorites.length})`, icon: Heart },
            { id: 'searches', label: `عمليات البحث المحفوظة (${savedSearches.length})`, icon: Bookmark },
            { id: 'history', label: `سجل المشاهدات (${viewHistory.length})`, icon: Clock },
            { id: 'alerts', label: `التنبيهات والإشعارات (${notifications.length})`, icon: Bell },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-5 py-3 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-[#B89352] text-[#0D281D] font-bold'
                    : 'border-transparent text-[#555D58] hover:text-[#0D281D]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Views */}
        {loading ? (
          <div className="p-10 text-center text-sm text-[#555D58]">جارٍ تحميل بياناتك...</div>
        ) : activeTab === 'favorites' ? (
          favorites.length === 0 ? (
            <div className="bg-white border border-[#E4DFD4] p-12 text-center space-y-3">
              <p className="font-display text-2xl font-bold text-[#0D281D]">قائمة المفضلة فارغة</p>
              <p className="text-sm text-[#555D58]">اضغط على أيقونة القلب في أي عقار لحفظه والرجوع إليه لاحقاً.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {favorites.map((fav) => (
                <div key={fav.propertyId} className="bg-white border border-[#E4DFD4] flex flex-col">
                  <Link to={`/property/${fav.propertyId}`} className="aspect-[4/3] bg-[#F3EFE6] block overflow-hidden">
                    {fav.coverImage ? (
                      <img
                        src={fav.coverImage}
                        alt={fav.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#6B736E] mb-1">
                        {TRANSACTION_LABELS[fav.transactionType]} · {fav.neighborhood}، {fav.district}
                      </p>
                      <Link
                        to={`/property/${fav.propertyId}`}
                        className="font-display text-lg font-bold text-[#0D281D] hover:text-[#B89352] line-clamp-2"
                      >
                        {fav.title}
                      </Link>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#F0ECE2]">
                      <span className="font-bold text-sm text-[#0D281D] tabular-nums">
                        {formatYemeniRial(fav.priceYemeniRial)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveFav(fav.propertyId)}
                        className="text-xs text-red-700 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>إزالة</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'searches' ? (
          savedSearches.length === 0 ? (
            <div className="bg-white border border-[#E4DFD4] p-12 text-center space-y-3">
              <p className="font-display text-2xl font-bold text-[#0D281D]">لا توجد عمليات بحث محفوظة</p>
              <p className="text-sm text-[#555D58]">
                استخدم زر «حفظ هذا البحث للتنبيهات» في صفحة البحث لتتبع العقارات الجديدة.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedSearches.map((s) => {
                const params = new URLSearchParams();
                if (s.transactionType) params.set('transaction', s.transactionType);
                if (s.propertyType) params.set('type', s.propertyType);
                if (s.governorate) params.set('gov', s.governorate);
                if (s.district) params.set('district', s.district);
                if (s.neighborhood) params.set('neighborhood', s.neighborhood);

                return (
                  <div
                    key={s.id}
                    className="bg-white border border-[#E4DFD4] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="font-semibold text-[#0D281D]">{s.label}</h3>
                      <p className="text-xs text-[#6B736E] mt-1 tabular-nums">
                        حُفظ في {formatArabicDate(s.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleAlert(s)}
                        className={`px-3 py-1.5 text-xs font-semibold border ${
                          s.alertsEnabled
                            ? 'bg-[#0D281D] text-[#FAF8F3] border-[#0D281D]'
                            : 'bg-[#FAF8F3] text-[#555D58] border-[#D9D3C5]'
                        }`}
                      >
                        {s.alertsEnabled ? 'التنبيهات مفعلة' : 'التنبيهات متوقفة'}
                      </button>
                      <Link
                        to={`/properties?${params.toString()}`}
                        className="px-3.5 py-1.5 bg-[#B89352] text-[#0D281D] text-xs font-semibold"
                      >
                        عرض النتائج
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSearch(s.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50"
                        aria-label="حذف البحث"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'history' ? (
          viewHistory.length === 0 ? (
            <div className="bg-white border border-[#E4DFD4] p-12 text-center space-y-3">
              <p className="font-display text-2xl font-bold text-[#0D281D]">سجل المشاهدات فارغ</p>
              <p className="text-sm text-[#555D58]">العقارات التي تتصفح تفاصيلها ستظهر هنا تلقائياً.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E4DFD4] divide-y divide-[#F0ECE2]">
              {viewHistory.map((item) => (
                <Link
                  key={item.propertyId}
                  to={`/property/${item.propertyId}`}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAF8F3] transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 object-cover bg-[#F3EFE6] shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-sm text-[#0D281D]">{item.title}</p>
                      <p className="text-xs text-[#6B736E]">
                        {item.neighborhood}، {item.district} · شوهد في {formatArabicDateTime(item.viewedAt)}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-sm text-[#0D281D] tabular-nums whitespace-nowrap">
                    {formatYemeniRial(item.priceYemeniRial)}
                  </span>
                </Link>
              ))}
            </div>
          )
        ) : notifications.length === 0 ? (
          <div className="bg-white border border-[#E4DFD4] p-12 text-center text-sm text-[#555D58]">
            لا توجد تنبيهات حالياً.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`bg-white border p-5 flex items-start justify-between gap-4 ${
                  n.isRead ? 'border-[#E4DFD4]' : 'border-[#B89352]'
                }`}
              >
                <div className="space-y-1">
                  <h3 className="font-semibold text-sm text-[#0D281D]">{n.title}</h3>
                  <p className="text-xs text-[#4A524E] leading-relaxed">{n.message}</p>
                  <p className="text-[11px] text-[#7A827D] tabular-nums">{formatArabicDateTime(n.createdAt)}</p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id)}
                    className="text-xs font-semibold text-[#8E6F36] whitespace-nowrap"
                  >
                    تحديد كمقروء
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
