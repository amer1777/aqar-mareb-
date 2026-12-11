import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CheckCircle2,
  CreditCard,
  EyeOff,
  Flag,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ACCOUNT_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_MAP,
} from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import {
  adminActivateSubscription,
  adminDeletePropertyWithLog,
  adminFetchAllProperties,
  adminFetchAllReports,
  adminFetchAllSubscriptions,
  adminFetchAllUsers,
  adminFetchAuditLogs,
  adminModerateProperty,
  adminResolveReport,
  adminSavePlatformSettings,
  adminSuspendSubscription,
  adminUpdateUserControls,
} from '../services/firestoreService';
import {
  formatArabicDate,
  formatArabicDateTime,
  formatNumberAr,
  formatYemeniRial,
  getEffectiveSubStatus,
} from '../lib/utils';
import type {
  AccountType,
  AdminLogRecord,
  GovernorateLocation,
  PropertyListing,
  PropertyStatus,
  PropertyType,
  SubscriptionRecord,
  UserProfile,
  ViolationReport,
} from '../types';

type AdminTab = 'overview' | 'users' | 'subscriptions' | 'properties' | 'reports' | 'settings';

export function AdminDashboardPage() {
  const { authReady, firebaseUser, isAdmin, settings, refreshSettings, showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = (searchParams.get('tab') as AdminTab) || 'overview';
  const [activeTab, setActiveTab] = useState<AdminTab>(
    ['overview', 'users', 'subscriptions', 'properties', 'reports', 'settings'].includes(tabParam)
      ? tabParam
      : 'overview'
  );

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [reports, setReports] = useState<ViolationReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'advertisers' | 'premium' | 'suspended'>('all');
  const [propSearch, setPropSearch] = useState('');
  const [propStatusFilter, setPropStatusFilter] = useState<string>('all');
  const [subFilter, setSubFilter] = useState<'all' | 'advertiser' | 'premium' | 'active' | 'expired'>('all');

  // Activation Modal State
  const [activateModal, setActivateModal] = useState<{
    user: UserProfile;
    planType: 'advertiser' | 'premium';
  } | null>(null);
  const [actAmount, setActAmount] = useState('');
  const [actDays, setActDays] = useState('30');
  const [actPaymentNote, setActPaymentNote] = useState('تحويل عبر بنك الشرق – تم التحقق يدوياً');

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState({
    adminWhatsapp: settings.adminWhatsapp,
    advertiserPriceYemeniRial: String(settings.advertiserPriceYemeniRial),
    premiumPriceYemeniRial: String(settings.premiumPriceYemeniRial),
    subscriptionDurationDays: String(settings.subscriptionDurationDays),
    siteName: settings.siteName,
    siteTagline: settings.siteTagline,
    contactEmail: settings.contactEmail,
    governorates: settings.governorates as GovernorateLocation[],
    enabledPropertyTypes: settings.enabledPropertyTypes as PropertyType[],
  });
  const [newGovName, setNewGovName] = useState('');
  const [targetGovForDistrict, setTargetGovForDistrict] = useState(settings.governorates[0]?.name || 'مأرب');
  const [newDistrictName, setNewDistrictName] = useState('');
  const [newNeighborhoodName, setNewNeighborhoodName] = useState('');
  const [targetDistrictForNeighborhood, setTargetDistrictForNeighborhood] = useState(
    settings.governorates[0]?.districts[0]?.name || 'مدينة مأرب'
  );

  useEffect(() => {
    setSettingsForm({
      adminWhatsapp: settings.adminWhatsapp,
      advertiserPriceYemeniRial: String(settings.advertiserPriceYemeniRial),
      premiumPriceYemeniRial: String(settings.premiumPriceYemeniRial),
      subscriptionDurationDays: String(settings.subscriptionDurationDays),
      siteName: settings.siteName,
      siteTagline: settings.siteTagline,
      contactEmail: settings.contactEmail,
      governorates: settings.governorates,
      enabledPropertyTypes: settings.enabledPropertyTypes,
    });
  }, [settings]);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [u, p, s, r, l] = await Promise.all([
        adminFetchAllUsers(),
        adminFetchAllProperties(),
        adminFetchAllSubscriptions(),
        adminFetchAllReports(),
        adminFetchAuditLogs(),
      ]);
      setUsers(u);
      setProperties(p);
      setSubscriptions(s);
      setReports(r);
      setAuditLogs(l);
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAllAdminData();
    }
  }, [authReady, isAdmin, loadAllAdminData]);

  const adminActor = useMemo(
    () => ({
      uid: firebaseUser?.uid || '',
      email: firebaseUser?.email || '',
    }),
    [firebaseUser]
  );

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // KPIs
  const metrics = useMemo(() => {
    const advertiserUsers = users.filter(
      (u) =>
        u.accountType.startsWith('advertiser') ||
        u.advertiserSubStatus === 'active' ||
        u.advertiserSubStatus === 'expired'
    );
    const activeAdvSubs = users.filter(
      (u) => getEffectiveSubStatus(u.advertiserSubStatus, u.advertiserSubEnd) === 'active'
    ).length;
    const activePremSubs = users.filter(
      (u) => getEffectiveSubStatus(u.premiumSubStatus, u.premiumSubEnd) === 'active'
    ).length;
    const expiredSubs =
      users.filter((u) => getEffectiveSubStatus(u.advertiserSubStatus, u.advertiserSubEnd) === 'expired')
        .length +
      users.filter((u) => getEffectiveSubStatus(u.premiumSubStatus, u.premiumSubEnd) === 'expired')
        .length;
    const totalRevenue = subscriptions.reduce((sum, s) => sum + (s.amountYemeniRial || 0), 0);
    const pendingReports = reports.filter((r) => r.status === 'pending').length;

    return {
      totalUsers: users.length,
      advertisersCount: advertiserUsers.length,
      totalProperties: properties.length,
      activeSubscriptions: activeAdvSubs + activePremSubs,
      expiredSubscriptions: expiredSubs,
      totalRevenue,
      pendingReports,
    };
  }, [users, properties, subscriptions, reports]);

  const ownerPropCounts = useMemo(() => {
    const map = new Map<string, number>();
    properties.forEach((p) => {
      map.set(p.ownerId, (map.get(p.ownerId) || 0) + 1);
    });
    return map;
  }, [properties]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (userFilter === 'advertisers') {
        if (!u.accountType.startsWith('advertiser') && u.advertiserSubStatus === 'none') return false;
      } else if (userFilter === 'premium') {
        if (u.premiumSubStatus === 'none') return false;
      } else if (userFilter === 'suspended') {
        if (!u.isSuspended) return false;
      }
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        const hay = `${u.fullName} ${u.email} ${u.phone} ${u.uid}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, userFilter, userSearch]);

  const filteredProperties = useMemo(() => {
    return properties.filter((p) => {
      if (propStatusFilter !== 'all' && p.status !== propStatusFilter) return false;
      if (propSearch.trim()) {
        const q = propSearch.trim().toLowerCase();
        const hay = `${p.title} ${p.advertiserName} ${p.district} ${p.neighborhood}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, propStatusFilter, propSearch]);

  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter((s) => {
      const eff = getEffectiveSubStatus(s.status, s.endDate);
      if (subFilter === 'advertiser' && s.planType !== 'advertiser') return false;
      if (subFilter === 'premium' && s.planType !== 'premium') return false;
      if (subFilter === 'active' && eff !== 'active') return false;
      if (subFilter === 'expired' && eff !== 'expired') return false;
      return true;
    });
  }, [subscriptions, subFilter]);

  if (!authReady) {
    return <div className="py-16 text-center text-sm text-[#555D58]">جارٍ التحقق من صلاحيات المدير...</div>;
  }

  if (!firebaseUser) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <Shield className="w-12 h-12 text-red-700 mx-auto" />
        <h1 className="font-display text-3xl font-bold text-[#0D281D]">وصول غير مصرح به</h1>
        <p className="text-sm text-[#555D58]">
          لوحة الإدارة محمية ومخصصة للمدير المصرح له فقط على مستوى قواعد أمان قاعدة البيانات.
        </p>
        <Link to="/" className="inline-block px-6 py-2.5 bg-[#0D281D] text-[#FAF8F3] text-sm font-semibold">
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const openActivateModal = (user: UserProfile, planType: 'advertiser' | 'premium') => {
    setActivateModal({ user, planType });
    setActAmount(
      String(
        planType === 'advertiser'
          ? settings.advertiserPriceYemeniRial
          : settings.premiumPriceYemeniRial
      )
    );
    setActDays(String(settings.subscriptionDurationDays || 30));
    setActPaymentNote('تحويل عبر بنك الشرق – تم التحقق يدوياً');
  };

  const handleConfirmActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activateModal) return;
    setBusyAction(true);
    try {
      await adminActivateSubscription({
        targetUser: activateModal.user,
        planType: activateModal.planType,
        amountYemeniRial: Number(actAmount) || 0,
        durationDays: Number(actDays) || 30,
        paymentMethodNote: actPaymentNote,
        admin: adminActor,
      });
      showToast('تم تفعيل الاشتراك وإرسال إشعار للمستخدم بنجاح.', 'success');
      setActivateModal(null);
      await loadAllAdminData();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSuspendSub = async (user: UserProfile, planType: 'advertiser' | 'premium') => {
    setBusyAction(true);
    try {
      await adminSuspendSubscription({ targetUser: user, planType, admin: adminActor });
      showToast('تم إيقاف الاشتراك وإبلاغ المستخدم.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUserControl = async (
    user: UserProfile,
    updates: Partial<Pick<UserProfile, 'isSuspended' | 'isVerifiedAdvertiser' | 'accountType'>>,
    summary: string
  ) => {
    setBusyAction(true);
    try {
      await adminUpdateUserControls({ targetUser: user, updates, summary, admin: adminActor });
      showToast('تم تحديث بيانات الحساب بنجاح.', 'success');
      await loadAllAdminData();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleModerateProperty = async (
    prop: PropertyListing,
    status: PropertyStatus,
    isFeatured: boolean
  ) => {
    setBusyAction(true);
    try {
      await adminModerateProperty({ property: prop, status, isFeatured, admin: adminActor });
      showToast('تم تحديث حالة العقار بنجاح.', 'success');
      await loadAllAdminData();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteProperty = async (prop: PropertyListing) => {
    setBusyAction(true);
    try {
      await adminDeletePropertyWithLog(prop, adminActor);
      showToast('تم حذف العقار المخالف وتسجيل العملية في سجل الإدارة.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleResolveReport = async (
    report: ViolationReport,
    status: ViolationReport['status'],
    note: string
  ) => {
    setBusyAction(true);
    try {
      await adminResolveReport({ report, status, adminNote: note, admin: adminActor });
      showToast('تم تحديث حالة البلاغ.', 'success');
      await loadAllAdminData();
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminSavePlatformSettings(
        {
          adminWhatsapp: settingsForm.adminWhatsapp,
          advertiserPriceYemeniRial: Number(settingsForm.advertiserPriceYemeniRial) || 20000,
          premiumPriceYemeniRial: Number(settingsForm.premiumPriceYemeniRial) || 10000,
          subscriptionDurationDays: Number(settingsForm.subscriptionDurationDays) || 30,
          siteName: settingsForm.siteName,
          siteTagline: settingsForm.siteTagline,
          contactEmail: settingsForm.contactEmail,
          governorates: settingsForm.governorates,
          enabledPropertyTypes: settingsForm.enabledPropertyTypes,
        },
        adminActor
      );
      await refreshSettings();
      await loadAllAdminData();
      showToast('تم حفظ إعدادات المنصة وتحديثها مباشرة في جميع الصفحات.', 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddGovernorate = () => {
    const clean = newGovName.trim();
    if (!clean) return;
    if (settingsForm.governorates.some((g) => g.name === clean)) {
      showToast('هذه المحافظة موجودة مسبقاً.', 'info');
      return;
    }
    setSettingsForm((prev) => ({
      ...prev,
      governorates: [...prev.governorates, { name: clean, districts: [] }],
    }));
    setNewGovName('');
    showToast(`تمت إضافة محافظة "${clean}" (اضغط حفظ الإعدادات لاعتمادها).`, 'info');
  };

  const handleAddDistrict = () => {
    const clean = newDistrictName.trim();
    if (!clean || !targetGovForDistrict) return;
    setSettingsForm((prev) => ({
      ...prev,
      governorates: prev.governorates.map((g) => {
        if (g.name !== targetGovForDistrict) return g;
        if (g.districts.some((d) => d.name === clean)) return g;
        return { ...g, districts: [...g.districts, { name: clean, neighborhoods: [] }] };
      }),
    }));
    setNewDistrictName('');
    showToast(`تمت إضافة مديرية "${clean}" (اضغط حفظ الإعدادات لاعتمادها).`, 'info');
  };

  const handleAddNeighborhood = () => {
    const clean = newNeighborhoodName.trim();
    if (!clean || !targetGovForDistrict || !targetDistrictForNeighborhood) return;
    setSettingsForm((prev) => ({
      ...prev,
      governorates: prev.governorates.map((g) => {
        if (g.name !== targetGovForDistrict) return g;
        return {
          ...g,
          districts: g.districts.map((d) => {
            if (d.name !== targetDistrictForNeighborhood) return d;
            if (d.neighborhoods.includes(clean)) return d;
            return { ...d, neighborhoods: [...d.neighborhoods, clean] };
          }),
        };
      }),
    }));
    setNewNeighborhoodName('');
    showToast(`تمت إضافة حي "${clean}" (اضغط حفظ الإعدادات لاعتمادها).`, 'info');
  };

  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3; count?: number }[] = [
    { id: 'overview', label: 'التقارير وسجل التدقيق', icon: BarChart3 },
    { id: 'users', label: 'المستخدمون والمعلنون', icon: Users, count: users.length },
    { id: 'subscriptions', label: 'إدارة الاشتراكات', icon: CreditCard, count: subscriptions.length },
    { id: 'properties', label: 'إدارة العقارات', icon: Building2, count: properties.length },
    { id: 'reports', label: 'إدارة البلاغات', icon: Flag, count: metrics.pendingReports },
    { id: 'settings', label: 'إعدادات المنصة', icon: Settings },
  ];

  const subBadgeText = (status: string) =>
    status === 'active'
      ? 'فعال'
      : status === 'expired'
        ? 'منتهي'
        : status === 'suspended'
          ? 'موقوف'
          : 'غير مشترك';

  return (
    <div className="bg-[#FAF8F3] min-h-[85vh]">
      {/* Admin Top Workspace Bar */}
      <div className="bg-[#0D281D] text-[#FAF8F3] border-b border-[#1F4E3A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#B89352] text-[#0D281D] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#C9A86A]">لوحة الإدارة المحمية – عقار مأرب</p>
              <h1 className="font-display text-2xl font-bold">مركز التحكم والاشتراكات</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loading}
              className="px-4 py-2 border border-[#2C624A] text-xs font-medium hover:bg-[#143B2B] inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث البيانات</span>
            </button>
            <Link
              to="/dashboard/advertiser/add"
              className="px-4 py-2 bg-[#B89352] text-[#0D281D] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>نشر عقار</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Sidebar + Workspace Canvas */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-[#E4DFD4] p-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`w-full px-4 py-3 text-sm font-medium flex items-center justify-between transition-colors ${
                    activeTab === item.id
                      ? 'bg-[#0D281D] text-[#FAF8F3]'
                      : 'text-[#363C38] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${activeTab === item.id ? 'text-[#C9A86A]' : 'text-[#8E6F36]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-xs font-mono tabular-nums opacity-80">{item.count}</span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Content Viewport */}
          <div className="lg:col-span-9 space-y-6">
            {/* ===============================================================
                TAB 1: OVERVIEW & REPORTS + AUDIT LOGS
            =============================================================== */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {!settings.adminWhatsapp && (
                  <div className="bg-amber-50 border border-amber-300 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-sm text-amber-950">
                      <strong>إعداد مطلوب:</strong> لم تقم بضبط رقم واتساب الإدارة بعد. أضف رقمك الآن لتفعيل أزرار الاشتراك المباشر في الموقع.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchTab('settings')}
                      className="px-4 py-2 bg-[#0D281D] text-[#FAF8F3] text-xs font-semibold shrink-0"
                    >
                      ضبط رقم الواتساب الآن
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#E4DFD4] p-5">
                    <p className="text-xs text-[#6B736E] mb-1">إجمالي المستخدمين</p>
                    <p className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
                      {formatNumberAr(metrics.totalUsers)}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E4DFD4] p-5">
                    <p className="text-xs text-[#6B736E] mb-1">عدد المعلنين</p>
                    <p className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
                      {formatNumberAr(metrics.advertisersCount)}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E4DFD4] p-5">
                    <p className="text-xs text-[#6B736E] mb-1">إجمالي العقارات</p>
                    <p className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
                      {formatNumberAr(metrics.totalProperties)}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E4DFD4] p-5">
                    <p className="text-xs text-[#6B736E] mb-1">الاشتراكات الفعالة</p>
                    <p className="font-display text-3xl font-bold text-emerald-800 tabular-nums">
                      {formatNumberAr(metrics.activeSubscriptions)}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E4DFD4] p-5">
                    <p className="text-xs text-[#6B736E] mb-1">الاشتراكات المنتهية</p>
                    <p className="font-display text-3xl font-bold text-amber-700 tabular-nums">
                      {formatNumberAr(metrics.expiredSubscriptions)}
                    </p>
                  </div>
                  <div className="bg-[#0D281D] text-[#FAF8F3] border border-[#1F4E3A] p-5">
                    <p className="text-xs text-[#C9A86A] mb-1">الإيرادات المسجلة يدوياً</p>
                    <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                      {formatYemeniRial(metrics.totalRevenue)}
                    </p>
                  </div>
                </div>

                {/* Immutable Audit Log */}
                <div className="bg-white border border-[#E4DFD4]">
                  <div className="px-6 py-4 border-b border-[#E4DFD4] flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#0D281D]">
                      سجل العمليات الإدارية الحساسة
                    </h2>
                    <span className="text-xs text-[#6B736E] tabular-nums">{auditLogs.length} سجل</span>
                  </div>
                  {auditLogs.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#6B736E]">
                      لم يتم تسجيل عمليات إدارية بعد. سيتم توثيق كل عملية تفعيل أو إيقاف أو تعديل هنا تلقائياً.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm text-right">
                        <thead className="bg-[#FAF8F3] border-b border-[#E4DFD4] text-[#555D58]">
                          <tr>
                            <th className="py-3 px-4 font-semibold">التاريخ</th>
                            <th className="py-3 px-4 font-semibold">المدير</th>
                            <th className="py-3 px-4 font-semibold">ملخص العملية</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0ECE2]">
                          {auditLogs.slice(0, 25).map((log) => (
                            <tr key={log.id}>
                              <td className="py-3 px-4 text-xs text-[#6B736E] tabular-nums whitespace-nowrap">
                                {formatArabicDateTime(log.createdAt)}
                              </td>
                              <td className="py-3 px-4 text-xs font-mono text-[#0D281D]" dir="ltr">
                                {log.adminEmail}
                              </td>
                              <td className="py-3 px-4 text-xs text-[#1E2220]">{log.summary}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===============================================================
                TAB 2: USERS & ADVERTISERS MANAGEMENT
            =============================================================== */}
            {activeTab === 'users' && (
              <div className="bg-white border border-[#E4DFD4]">
                <div className="p-5 border-b border-[#E4DFD4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#6B736E] absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="ابحث بالاسم أو البريد أو الهاتف أو المعرّف..."
                      className="w-full h-10 pr-9 pl-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#FAF8F3] p-1 border border-[#E4DFD4]">
                    {[
                      { id: 'all', label: 'الكل' },
                      { id: 'advertisers', label: 'المعلنون' },
                      { id: 'premium', label: 'المميزون' },
                      { id: 'suspended', label: 'الموقوفون' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setUserFilter(f.id as typeof userFilter)}
                        className={`px-3 py-1.5 text-xs font-medium ${
                          userFilter === f.id ? 'bg-[#0D281D] text-[#FAF8F3]' : 'text-[#4A524E]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-right">
                    <thead className="bg-[#FAF8F3] border-b border-[#E4DFD4] text-[#555D58]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">المستخدم</th>
                        <th className="py-3 px-4 font-semibold">النوع والعقارات</th>
                        <th className="py-3 px-4 font-semibold">اشتراك المعلن</th>
                        <th className="py-3 px-4 font-semibold">اشتراك المميز</th>
                        <th className="py-3 px-4 font-semibold">إجراءات الإدارة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0ECE2]">
                      {filteredUsers.map((u) => {
                        const advEff = getEffectiveSubStatus(u.advertiserSubStatus, u.advertiserSubEnd);
                        const premEff = getEffectiveSubStatus(u.premiumSubStatus, u.premiumSubEnd);
                        const count = ownerPropCounts.get(u.uid) || 0;

                        return (
                          <tr key={u.uid} className={u.isSuspended ? 'bg-red-50/50' : ''}>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-1.5 font-semibold text-[#0D281D]">
                                <span>{u.fullName}</span>
                                {u.isVerifiedAdvertiser && (
                                  <span title="موثق" className="inline-flex">
                                    <BadgeCheck className="w-4 h-4 text-[#B89352]" />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#6B736E] font-mono" dir="ltr">
                                {u.email}
                              </p>
                              {u.phone && (
                                <p className="text-xs text-[#555D58] font-mono" dir="ltr">
                                  {u.phone}
                                </p>
                              )}
                            </td>

                            <td className="py-4 px-4 space-y-1.5">
                              <select
                                disabled={busyAction}
                                value={u.accountType}
                                onChange={(e) =>
                                  void handleUserControl(
                                    u,
                                    { accountType: e.target.value as AccountType },
                                    `تغيير نوع حساب ${u.fullName} إلى ${e.target.value}`
                                  )
                                }
                                className="h-8 px-2 bg-[#FAF8F3] border border-[#D9D3C5] text-xs"
                              >
                                {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((k) => (
                                  <option key={k} value={k}>
                                    {ACCOUNT_TYPE_LABELS[k]}
                                  </option>
                                ))}
                              </select>
                              <p className="text-xs text-[#6B736E] tabular-nums">
                                العقارات المنشورة: <strong>{count}</strong>
                              </p>
                            </td>

                            <td className="py-4 px-4 space-y-1.5">
                              <p className="text-xs font-semibold text-[#0D281D]">
                                {subBadgeText(advEff)}
                              </p>
                              {u.advertiserSubEnd && (
                                <p className="text-[11px] text-[#6B736E] tabular-nums">
                                  حتى {formatArabicDate(u.advertiserSubEnd)}
                                </p>
                              )}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => openActivateModal(u, 'advertiser')}
                                  className="px-2.5 py-1 bg-[#0D281D] text-[#FAF8F3] text-[11px] font-semibold"
                                >
                                  {advEff === 'active' ? 'تجديد' : 'تفعيل'}
                                </button>
                                {advEff === 'active' && (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleSuspendSub(u, 'advertiser')}
                                    className="px-2 py-1 border border-red-300 text-red-700 text-[11px]"
                                  >
                                    إيقاف
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="py-4 px-4 space-y-1.5">
                              <p className="text-xs font-semibold text-[#0D281D]">
                                {subBadgeText(premEff)}
                              </p>
                              {u.premiumSubEnd && (
                                <p className="text-[11px] text-[#6B736E] tabular-nums">
                                  حتى {formatArabicDate(u.premiumSubEnd)}
                                </p>
                              )}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => openActivateModal(u, 'premium')}
                                  className="px-2.5 py-1 bg-[#B89352] text-[#0D281D] text-[11px] font-semibold"
                                >
                                  {premEff === 'active' ? 'تجديد' : 'تفعيل'}
                                </button>
                                {premEff === 'active' && (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleSuspendSub(u, 'premium')}
                                    className="px-2 py-1 border border-red-300 text-red-700 text-[11px]"
                                  >
                                    إيقاف
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="py-4 px-4">
                              <div className="flex flex-col gap-1.5 items-start">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() =>
                                    void handleUserControl(
                                      u,
                                      { isVerifiedAdvertiser: !u.isVerifiedAdvertiser },
                                      `${u.isVerifiedAdvertiser ? 'إلغاء توثيق' : 'توثيق'} المعلن ${u.fullName}`
                                    )
                                  }
                                  className="text-xs font-medium text-[#0D281D] hover:underline"
                                >
                                  {u.isVerifiedAdvertiser ? 'إلغاء التوثيق' : 'توثيق المعلن'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() =>
                                    void handleUserControl(
                                      u,
                                      { isSuspended: !u.isSuspended },
                                      `${u.isSuspended ? 'إعادة تفعيل' : 'إيقاف'} حساب ${u.fullName}`
                                    )
                                  }
                                  className={`text-xs font-medium hover:underline ${
                                    u.isSuspended ? 'text-emerald-800' : 'text-red-700'
                                  }`}
                                >
                                  {u.isSuspended ? 'إعادة تفعيل الحساب' : 'إيقاف الحساب'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===============================================================
                TAB 3: SUBSCRIPTIONS LEDGER
            =============================================================== */}
            {activeTab === 'subscriptions' && (
              <div className="bg-white border border-[#E4DFD4]">
                <div className="p-5 border-b border-[#E4DFD4] flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold text-[#0D281D]">
                    سجل الاشتراكات والتجديدات
                  </h2>
                  <div className="flex items-center gap-1.5 bg-[#FAF8F3] p-1 border border-[#E4DFD4]">
                    {[
                      { id: 'all', label: 'الكل' },
                      { id: 'advertiser', label: 'معلنين' },
                      { id: 'premium', label: 'مميزين' },
                      { id: 'active', label: 'فعالة' },
                      { id: 'expired', label: 'منتهية' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSubFilter(f.id as typeof subFilter)}
                        className={`px-3 py-1.5 text-xs font-medium ${
                          subFilter === f.id ? 'bg-[#0D281D] text-[#FAF8F3]' : 'text-[#4A524E]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredSubscriptions.length === 0 ? (
                  <div className="p-12 text-center text-sm text-[#6B736E]">
                    لا توجد سجلات اشتراكات مطابقة بعد. يمكنك تفعيل أي مستخدم من تبويب «المستخدمون والمعلنون».
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-right">
                      <thead className="bg-[#FAF8F3] border-b border-[#E4DFD4] text-[#555D58]">
                        <tr>
                          <th className="py-3 px-4 font-semibold">المستخدم</th>
                          <th className="py-3 px-4 font-semibold">الباقة</th>
                          <th className="py-3 px-4 font-semibold">المبلغ</th>
                          <th className="py-3 px-4 font-semibold">البداية</th>
                          <th className="py-3 px-4 font-semibold">النهاية</th>
                          <th className="py-3 px-4 font-semibold">الحالة</th>
                          <th className="py-3 px-4 font-semibold">ملاحظة الدفع</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0ECE2]">
                        {filteredSubscriptions.map((s) => {
                          const eff = getEffectiveSubStatus(s.status, s.endDate);
                          return (
                            <tr key={s.id}>
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-[#0D281D]">{s.userName}</p>
                                <p className="text-[11px] text-[#6B736E] font-mono" dir="ltr">
                                  {s.userEmail}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 font-medium">
                                {s.planType === 'advertiser' ? 'اشتراك معلن' : 'مستخدم مميز'}
                              </td>
                              <td className="py-3.5 px-4 font-bold text-[#0D281D] tabular-nums whitespace-nowrap">
                                {formatYemeniRial(s.amountYemeniRial)}
                              </td>
                              <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                                {formatArabicDate(s.startDate)}
                              </td>
                              <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                                {formatArabicDate(s.endDate)}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-xs">
                                {subBadgeText(eff)}
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#555D58]">
                                {s.paymentMethodNote}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ===============================================================
                TAB 4: PROPERTIES MODERATION
            =============================================================== */}
            {activeTab === 'properties' && (
              <div className="bg-white border border-[#E4DFD4]">
                <div className="p-5 border-b border-[#E4DFD4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#6B736E] absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={propSearch}
                      onChange={(e) => setPropSearch(e.target.value)}
                      placeholder="ابحث بعنوان العقار أو المعلن أو الحي..."
                      className="w-full h-10 pr-9 pl-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                    />
                  </div>
                  <select
                    value={propStatusFilter}
                    onChange={(e) => setPropStatusFilter(e.target.value)}
                    className="h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-xs font-medium"
                  >
                    <option value="all">جميع الحالات</option>
                    {(Object.keys(PROPERTY_STATUS_LABELS) as PropertyStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {PROPERTY_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredProperties.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#6B736E]">لا توجد عقارات مطابقة.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-right">
                      <thead className="bg-[#FAF8F3] border-b border-[#E4DFD4] text-[#555D58]">
                        <tr>
                          <th className="py-3 px-4 font-semibold">العقار</th>
                          <th className="py-3 px-4 font-semibold">المعلن</th>
                          <th className="py-3 px-4 font-semibold">السعر</th>
                          <th className="py-3 px-4 font-semibold">الحالة</th>
                          <th className="py-3 px-4 font-semibold">إجراءات الرقابة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0ECE2]">
                        {filteredProperties.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3.5 px-4">
                              <Link
                                to={`/property/${p.id}`}
                                className="font-semibold text-[#0D281D] hover:text-[#B89352] line-clamp-1"
                              >
                                {p.title}
                              </Link>
                              <p className="text-[11px] text-[#6B736E]">
                                {PROPERTY_TYPE_MAP[p.propertyType]?.label} · {p.neighborhood}، {p.district}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#363C38]">{p.advertiserName}</td>
                            <td className="py-3.5 px-4 font-semibold tabular-nums whitespace-nowrap">
                              {formatYemeniRial(p.priceYemeniRial)}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold">
                              {PROPERTY_STATUS_LABELS[p.status]}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void handleModerateProperty(p, p.status, !p.isFeatured)}
                                  className={`px-2 py-1 border text-[11px] inline-flex items-center gap-1 ${
                                    p.isFeatured
                                      ? 'bg-[#B89352] text-[#0D281D] border-[#B89352] font-bold'
                                      : 'border-[#D9D3C5] text-[#4A524E]'
                                  }`}
                                >
                                  <Star className="w-3 h-3" />
                                  <span>{p.isFeatured ? 'مميز' : 'تمييز'}</span>
                                </button>

                                {p.status === 'available' ? (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleModerateProperty(p, 'hidden_by_admin', p.isFeatured)}
                                    className="px-2 py-1 border border-amber-300 text-amber-800 text-[11px] inline-flex items-center gap-1"
                                  >
                                    <EyeOff className="w-3 h-3" />
                                    <span>إخفاء</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleModerateProperty(p, 'available', p.isFeatured)}
                                    className="px-2 py-1 border border-emerald-300 text-emerald-800 text-[11px] inline-flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>إعادة نشر</span>
                                  </button>
                                )}

                                {p.status !== 'suspended_by_admin' && (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleModerateProperty(p, 'suspended_by_admin', false)}
                                    className="px-2 py-1 border border-red-300 text-red-700 text-[11px]"
                                  >
                                    إيقاف مخالف
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void handleDeleteProperty(p)}
                                  className="p-1 text-red-700 hover:bg-red-50"
                                  title="حذف نهائي"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ===============================================================
                TAB 5: VIOLATION REPORTS
            =============================================================== */}
            {activeTab === 'reports' && (
              <div className="bg-white border border-[#E4DFD4] divide-y divide-[#F0ECE2]">
                <div className="p-5">
                  <h2 className="font-display text-2xl font-bold text-[#0D281D]">بلاغات المستخدمين</h2>
                </div>
                {reports.length === 0 ? (
                  <p className="p-12 text-center text-sm text-[#6B736E]">لا توجد بلاغات واردة حالياً.</p>
                ) : (
                  reports.map((rep) => (
                    <div key={rep.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <Link
                            to={`/property/${rep.propertyId}`}
                            className="font-semibold text-[#0D281D] hover:text-[#B89352]"
                          >
                            {rep.propertyTitle}
                          </Link>
                          <p className="text-xs text-[#6B736E] mt-0.5">
                            المُبلّغ: {rep.reporterName} · السبب: <strong>{rep.reason}</strong> ·{' '}
                            {formatArabicDateTime(rep.createdAt)}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#8E6F36]">
                          {rep.status === 'pending'
                            ? 'قيد المراجعة'
                            : rep.status === 'action_taken'
                              ? 'تم اتخاذ إجراء'
                              : rep.status === 'reviewed'
                                ? 'تمت المراجعة'
                                : 'مرفوض'}
                        </span>
                      </div>
                      <p className="text-sm text-[#363C38] bg-[#FAF8F3] p-3 border border-[#EFECE4]">
                        {rep.details}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            void handleResolveReport(rep, 'action_taken', 'تم اتخاذ الإجراء الإداري المناسب')
                          }
                          className="px-3 py-1.5 bg-[#0D281D] text-[#FAF8F3] text-xs font-semibold"
                        >
                          تحديد كـ (تم اتخاذ إجراء)
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void handleResolveReport(rep, 'reviewed', 'تمت المراجعة والتحقق')}
                          className="px-3 py-1.5 border border-[#D9D3C5] text-xs font-medium"
                        >
                          تمت المراجعة
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void handleResolveReport(rep, 'dismissed', 'البلاغ غير مطابق')}
                          className="px-3 py-1.5 border border-red-200 text-red-700 text-xs font-medium"
                        >
                          رفض البلاغ
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ===============================================================
                TAB 6: PLATFORM SETTINGS (WhatsApp, Pricing, Locations)
            =============================================================== */}
            {activeTab === 'settings' && (
              <form onSubmit={handleSaveSettings} className="bg-white border border-[#E4DFD4] p-6 sm:p-8 space-y-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0D281D] mb-1">
                    إعدادات المنصة والتسعير والمواقع
                  </h2>
                  <p className="text-xs text-[#555D58]">
                    أي تغيير يتم حفظه هنا ينعكس فوراً في جميع صفحات الموقع وأزرار الاشتراك عبر واتساب دون تعديل الكود.
                  </p>
                </div>

                {/* WhatsApp & Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">
                      رقم واتساب الإدارة (مع مفتاح الدولة بدون + مثل 96777XXXXXXX)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.adminWhatsapp}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, adminWhatsapp: e.target.value }))
                      }
                      placeholder="مثال: 967770000000"
                      dir="ltr"
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">
                      البريد الإلكتروني الرسمي للمنصة
                    </label>
                    <input
                      type="email"
                      value={settingsForm.contactEmail}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, contactEmail: e.target.value }))
                      }
                      dir="ltr"
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right"
                    />
                  </div>
                </div>

                {/* Pricing & Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#F0ECE2]">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">
                      سعر اشتراك المعلن (ريال يمني)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.advertiserPriceYemeniRial}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, advertiserPriceYemeniRial: e.target.value }))
                      }
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">
                      سعر اشتراك المستخدم المميز (ريال يمني)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.premiumPriceYemeniRial}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, premiumPriceYemeniRial: e.target.value }))
                      }
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">
                      مدة الاشتراك الافتراضية (أيام)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={settingsForm.subscriptionDurationDays}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, subscriptionDurationDays: e.target.value }))
                      }
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                    />
                  </div>
                </div>

                {/* Brand Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#F0ECE2]">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">اسم المنصة</label>
                    <input
                      type="text"
                      value={settingsForm.siteName}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, siteName: e.target.value }))}
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D281D] mb-1.5">العبارة التعريفية</label>
                    <input
                      type="text"
                      value={settingsForm.siteTagline}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, siteTagline: e.target.value }))}
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                    />
                  </div>
                </div>

                {/* Locations Expansion Manager (Marib -> Jawf, Shabwah, all Yemen) */}
                <div className="pt-4 border-t border-[#F0ECE2] space-y-4">
                  <h3 className="font-display text-xl font-bold text-[#0D281D]">
                    إدارة المحافظات والمديريات والأحياء
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#FAF8F3] p-4 border border-[#E4DFD4]">
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-[#555D58]">إضافة محافظة جديدة</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newGovName}
                          onChange={(e) => setNewGovName(e.target.value)}
                          placeholder="مثال: حضرموت"
                          className="flex-1 h-9 px-2.5 bg-white border border-[#D9D3C5] text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddGovernorate}
                          className="px-3 h-9 bg-[#0D281D] text-white text-xs font-semibold"
                        >
                          إضافة
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-[#555D58]">إضافة مديرية لمحافظة</label>
                      <select
                        value={targetGovForDistrict}
                        onChange={(e) => setTargetGovForDistrict(e.target.value)}
                        className="w-full h-9 px-2 bg-white border border-[#D9D3C5] text-xs"
                      >
                        {settingsForm.governorates.map((g) => (
                          <option key={g.name} value={g.name}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newDistrictName}
                          onChange={(e) => setNewDistrictName(e.target.value)}
                          placeholder="اسم المديرية..."
                          className="flex-1 h-9 px-2.5 bg-white border border-[#D9D3C5] text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddDistrict}
                          className="px-3 h-9 bg-[#0D281D] text-white text-xs font-semibold"
                        >
                          إضافة
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-[#555D58]">إضافة حي لمديرية</label>
                      <select
                        value={targetDistrictForNeighborhood}
                        onChange={(e) => setTargetDistrictForNeighborhood(e.target.value)}
                        className="w-full h-9 px-2 bg-white border border-[#D9D3C5] text-xs"
                      >
                        {(
                          settingsForm.governorates.find((g) => g.name === targetGovForDistrict)
                            ?.districts || []
                        ).map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newNeighborhoodName}
                          onChange={(e) => setNewNeighborhoodName(e.target.value)}
                          placeholder="اسم الحي..."
                          className="flex-1 h-9 px-2.5 bg-white border border-[#D9D3C5] text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddNeighborhood}
                          className="px-3 h-9 bg-[#0D281D] text-white text-xs font-semibold"
                        >
                          إضافة
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#6B736E]">
                    المحافظات المفعلة حالياً: {settingsForm.governorates.map((g) => g.name).join(' · ')}
                  </p>
                </div>

                {/* Enabled Property Types */}
                <div className="pt-4 border-t border-[#F0ECE2] space-y-3">
                  <h3 className="font-display text-xl font-bold text-[#0D281D]">أنواع العقارات المفعّلة</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                    {PROPERTY_TYPES.map((t) => {
                      const checked = settingsForm.enabledPropertyTypes.includes(t.value);
                      return (
                        <label
                          key={t.value}
                          className="flex items-center gap-2 p-2.5 bg-[#FAF8F3] border border-[#E4DFD4] text-xs cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSettingsForm((prev) => ({
                                ...prev,
                                enabledPropertyTypes: e.target.checked
                                  ? [...prev.enabledPropertyTypes, t.value]
                                  : prev.enabledPropertyTypes.filter((v) => v !== t.value),
                              }));
                            }}
                            className="accent-[#0D281D]"
                          />
                          <span>{t.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E4DFD4] flex justify-end">
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="px-8 py-3 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] text-sm font-bold disabled:opacity-50"
                  >
                    {busyAction ? 'جارٍ الحفظ...' : 'حفظ جميع الإعدادات'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Manual Subscription Activation Modal */}
      {activateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmActivate}
            className="bg-white border border-[#E4DFD4] max-w-md w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE2]">
              <h3 className="font-display text-xl font-bold text-[#0D281D]">
                تفعيل {activateModal.planType === 'advertiser' ? 'اشتراك المعلن' : 'اشتراك المستخدم المميز'}
              </h3>
              <button
                type="button"
                onClick={() => setActivateModal(null)}
                className="p-1 text-[#555D58]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-[#FAF8F3] border border-[#E4DFD4] text-xs space-y-1">
              <p>
                المستخدم: <strong className="text-[#0D281D]">{activateModal.user.fullName}</strong>
              </p>
              <p className="font-mono text-[#555D58]" dir="ltr">
                {activateModal.user.email}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">المبلغ المستلم (ر.ي)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={actAmount}
                  onChange={(e) => setActAmount(e.target.value)}
                  className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">المدة (أيام)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="3650"
                  value={actDays}
                  onChange={(e) => setActDays(e.target.value)}
                  className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#555D58] mb-1">
                وسيلة الدفع المتفق عليها (للسجل المالي)
              </label>
              <input
                type="text"
                maxLength={300}
                value={actPaymentNote}
                onChange={(e) => setActPaymentNote(e.target.value)}
                className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActivateModal(null)}
                className="px-4 py-2 border border-[#D9D3C5] text-xs font-medium text-[#555D58]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="px-5 py-2 bg-[#0D281D] text-[#FAF8F3] text-xs font-bold hover:bg-[#143B2B] disabled:opacity-50"
              >
                {busyAction ? 'جارٍ التفعيل...' : 'تأكيد وتفعيل الاشتراك'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
