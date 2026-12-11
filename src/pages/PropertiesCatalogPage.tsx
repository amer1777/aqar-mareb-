import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Building2, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { PROPERTY_TYPES, PROPERTY_TYPE_MAP } from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import {
  applyPropertyFilters,
  createSavedSearch,
  fetchPublishedProperties,
} from '../services/firestoreService';
import { PropertyCard } from '../components/PropertyCard';
import type { PropertyListing, PropertySearchFilters, PropertyType, TransactionType } from '../types';

export type CatalogPreset =
  | 'all'
  | 'sale'
  | 'rent'
  | 'houses-villas'
  | 'apartments'
  | 'lands'
  | 'shops'
  | 'offices'
  | 'warehouses';

const PRESET_META: Record<
  CatalogPreset,
  {
    title: string;
    subtitle: string;
    forcedTransaction?: TransactionType;
    allowedTypes?: PropertyType[];
  }
> = {
  all: {
    title: 'جميع العقارات في مأرب',
    subtitle: 'تصفح كافة العقارات السكنية والتجارية والأراضي المتاحة للبيع والإيجار.',
  },
  sale: {
    title: 'عقارات للبيع',
    subtitle: 'منازل، فلل، أراضٍ، وعقارات تجارية معروضة للبيع المباشر بدون عمولة.',
    forcedTransaction: 'sale',
  },
  rent: {
    title: 'عقارات للإيجار',
    subtitle: 'شقق ومنازل ومحلات ومكاتب متاحة للإيجار الشهري والسنوي.',
    forcedTransaction: 'rent',
  },
  'houses-villas': {
    title: 'المنازل والفلل',
    subtitle: 'منازل سكنية مستقلة وفلل فاخرة في أحياء ومناطق مأرب.',
    allowedTypes: ['house', 'villa'],
  },
  apartments: {
    title: 'الشقق السكنية',
    subtitle: 'شقق عائلية وسكنية للبيع والإيجار في الأحياء المخدومة.',
    allowedTypes: ['apartment'],
  },
  lands: {
    title: 'الأراضي والمخططات السكنية',
    subtitle: 'أراضٍ سكنية وتجارية ومخططات منظمة للاستثمار والبناء.',
    allowedTypes: ['land', 'residential_plan'],
  },
  shops: {
    title: 'المحلات التجارية',
    subtitle: 'معارض وفتحات تجارية على الشوارع الرئيسية والأسواق.',
    allowedTypes: ['shop'],
  },
  offices: {
    title: 'المكاتب الإدارية',
    subtitle: 'مقرات ومكاتب مجهزة للشركات والمؤسسات.',
    allowedTypes: ['office'],
  },
  warehouses: {
    title: 'المستودعات والهناجر',
    subtitle: 'مساحات تخزين لوجستية وتجارية بمواقع استراتيجية.',
    allowedTypes: ['warehouse'],
  },
};

export function PropertiesCatalogPage({ preset = 'all' }: { preset?: CatalogPreset }) {
  const { settings, firebaseUser, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const meta = PRESET_META[preset];

  const [allProperties, setAllProperties] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSearch, setSavingSearch] = useState(false);

  const [filters, setFilters] = useState<PropertySearchFilters>({
    transactionType: meta.forcedTransaction || ((searchParams.get('transaction') as TransactionType) || ''),
    propertyType:
      meta.allowedTypes?.length === 1
        ? meta.allowedTypes[0]
        : ((searchParams.get('type') as PropertyType) || ''),
    governorate: searchParams.get('gov') || '',
    district: searchParams.get('district') || '',
    neighborhood: searchParams.get('neighborhood') || '',
    street: searchParams.get('street') || '',
    minPrice: '',
    maxPrice: '',
    minArea: '',
    maxArea: '',
    minRooms: '',
    sortBy: 'newest',
    queryText: searchParams.get('q') || '',
  });

  // Reset preset-specific bounds when route changes
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      transactionType: meta.forcedTransaction || ((searchParams.get('transaction') as TransactionType) || ''),
      propertyType:
        meta.allowedTypes?.length === 1
          ? meta.allowedTypes[0]
          : ((searchParams.get('type') as PropertyType) || ''),
      governorate: searchParams.get('gov') || prev.governorate,
      district: searchParams.get('district') || prev.district,
      neighborhood: searchParams.get('neighborhood') || prev.neighborhood,
    }));
  }, [preset, meta.forcedTransaction, meta.allowedTypes, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedProperties(120)
      .then((list) => {
        if (active) setAllProperties(list);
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
  }, [showToast]);

  const selectedGov = useMemo(
    () => settings.governorates.find((g) => g.name === filters.governorate),
    [settings.governorates, filters.governorate]
  );

  const selectedDist = useMemo(
    () => selectedGov?.districts.find((d) => d.name === filters.district),
    [selectedGov, filters.district]
  );

  // Only show rooms filter when selected property type uses rooms (or when browsing all)
  const showRoomsFilter = useMemo(() => {
    if (filters.propertyType) {
      return PROPERTY_TYPE_MAP[filters.propertyType]?.hasRooms ?? false;
    }
    if (meta.allowedTypes) {
      return meta.allowedTypes.some((t) => PROPERTY_TYPE_MAP[t]?.hasRooms);
    }
    return true;
  }, [filters.propertyType, meta.allowedTypes]);

  const filteredProperties = useMemo(() => {
    let base = allProperties;
    if (meta.forcedTransaction) {
      base = base.filter((p) => p.transactionType === meta.forcedTransaction);
    }
    if (meta.allowedTypes && meta.allowedTypes.length > 0) {
      base = base.filter((p) => meta.allowedTypes!.includes(p.propertyType));
    }
    return applyPropertyFilters(base, filters);
  }, [allProperties, filters, meta.forcedTransaction, meta.allowedTypes]);

  const resetFilters = () => {
    setFilters({
      transactionType: meta.forcedTransaction || '',
      propertyType: meta.allowedTypes?.length === 1 ? meta.allowedTypes[0] : '',
      governorate: '',
      district: '',
      neighborhood: '',
      street: '',
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: '',
      minRooms: '',
      sortBy: 'newest',
      queryText: '',
    });
  };

  const handleSaveCurrentSearch = async () => {
    if (!firebaseUser) {
      showToast('يرجى تسجيل الدخول لحفظ عمليات البحث وتفعيل التنبيهات.', 'info');
      return;
    }
    setSavingSearch(true);
    try {
      const parts = [
        filters.propertyType ? PROPERTY_TYPE_MAP[filters.propertyType]?.pluralLabel : meta.title,
        filters.transactionType === 'sale' ? 'للبيع' : filters.transactionType === 'rent' ? 'للإيجار' : '',
        filters.district || filters.governorate || 'مأرب',
        filters.neighborhood,
      ].filter(Boolean);

      await createSavedSearch(firebaseUser.uid, {
        label: parts.join(' · ').slice(0, 115),
        transactionType: filters.transactionType,
        propertyType: filters.propertyType,
        governorate: filters.governorate,
        district: filters.district,
        neighborhood: filters.neighborhood,
        alertsEnabled: true,
      });
      showToast('تم حفظ البحث في لوحة المستخدم المميز مع تفعيل التنبيهات.', 'success');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setSavingSearch(false);
    }
  };

  const categoryQuickNav: { to: string; label: string; key: CatalogPreset }[] = [
    { to: '/properties', label: 'الكل', key: 'all' },
    { to: '/properties/sale', label: 'للبيع', key: 'sale' },
    { to: '/properties/rent', label: 'للإيجار', key: 'rent' },
    { to: '/properties/houses-villas', label: 'منازل وفلل', key: 'houses-villas' },
    { to: '/properties/apartments', label: 'شقق', key: 'apartments' },
    { to: '/properties/lands', label: 'أراضٍ ومخططات', key: 'lands' },
    { to: '/properties/shops', label: 'محلات', key: 'shops' },
    { to: '/properties/offices', label: 'مكاتب', key: 'offices' },
    { to: '/properties/warehouses', label: 'مستودعات', key: 'warehouses' },
  ];

  return (
    <div className="bg-[#FAF8F3] min-h-[75vh]">
      {/* Header Banner */}
      <div className="bg-[#0D281D] text-[#FAF8F3] border-b border-[#1F4E3A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-semibold text-[#C9A86A] mb-2">تصفح عقار مأرب</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-2">{meta.title}</h1>
          <p className="text-sm text-[#D6D3C8] max-w-2xl">{meta.subtitle}</p>

          {/* Category Navigation Tabs */}
          <div className="mt-7 flex items-center gap-2 overflow-x-auto pb-1">
            {categoryQuickNav.map((nav) => (
              <Link
                key={nav.key}
                to={nav.to}
                className={`px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  preset === nav.key
                    ? 'bg-[#B89352] text-[#0D281D] border-[#B89352] font-semibold'
                    : 'bg-transparent text-[#E6E2D6] border-[#1F4E3A] hover:border-[#C9A86A]'
                }`}
              >
                {nav.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Grid: Filter Sidebar + Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Advanced Filter Panel */}
          <aside className="lg:col-span-3 bg-white border border-[#E4DFD4] p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE2]">
              <div className="flex items-center gap-2 text-[#0D281D] font-semibold text-sm">
                <SlidersHorizontal className="w-4 h-4 text-[#B89352]" />
                <span>تصفية النتائج</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#555D58] hover:text-[#0D281D] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة تعيين</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">بحث بالكلمات</label>
                <input
                  type="text"
                  value={filters.queryText}
                  onChange={(e) => setFilters((f) => ({ ...f, queryText: e.target.value }))}
                  placeholder="عنوان، حي، شارع..."
                  className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                />
              </div>

              {!meta.forcedTransaction && (
                <div>
                  <label className="block text-xs font-medium text-[#555D58] mb-1">نوع العملية</label>
                  <select
                    value={filters.transactionType}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, transactionType: e.target.value as '' | TransactionType }))
                    }
                    className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  >
                    <option value="">بيع وإيجار</option>
                    <option value="sale">للبيع</option>
                    <option value="rent">للإيجار</option>
                  </select>
                </div>
              )}

              {(!meta.allowedTypes || meta.allowedTypes.length > 1) && (
                <div>
                  <label className="block text-xs font-medium text-[#555D58] mb-1">نوع العقار</label>
                  <select
                    value={filters.propertyType}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, propertyType: e.target.value as '' | PropertyType }))
                    }
                    className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  >
                    <option value="">الكل</option>
                    {PROPERTY_TYPES.filter(
                      (t) => !meta.allowedTypes || meta.allowedTypes.includes(t.value)
                    ).map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">المحافظة</label>
                <select
                  value={filters.governorate}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, governorate: e.target.value, district: '', neighborhood: '' }))
                  }
                  className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  <option value="">جميع المحافظات</option>
                  {settings.governorates.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">المدينة / المديرية</label>
                <select
                  value={filters.district}
                  onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value, neighborhood: '' }))}
                  className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  <option value="">جميع المديريات</option>
                  {(selectedGov?.districts || []).map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">الحي</label>
                {selectedDist && selectedDist.neighborhoods.length > 0 ? (
                  <select
                    value={filters.neighborhood}
                    onChange={(e) => setFilters((f) => ({ ...f, neighborhood: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  >
                    <option value="">جميع الأحياء</option>
                    {selectedDist.neighborhoods.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={filters.neighborhood}
                    onChange={(e) => setFilters((f) => ({ ...f, neighborhood: e.target.value }))}
                    placeholder="اسم الحي..."
                    className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">الشارع</label>
                <input
                  type="text"
                  value={filters.street}
                  onChange={(e) => setFilters((f) => ({ ...f, street: e.target.value }))}
                  placeholder="اسم الشارع..."
                  className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                />
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">السعر (ريال يمني)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={filters.minPrice}
                    onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                    placeholder="الأقل"
                    className="w-full h-10 px-2.5 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                    placeholder="الأعلى"
                    className="w-full h-10 px-2.5 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Area Range */}
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">المساحة (م²)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={filters.minArea}
                    onChange={(e) => setFilters((f) => ({ ...f, minArea: e.target.value }))}
                    placeholder="من"
                    className="w-full h-10 px-2.5 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min="0"
                    value={filters.maxArea}
                    onChange={(e) => setFilters((f) => ({ ...f, maxArea: e.target.value }))}
                    placeholder="إلى"
                    className="w-full h-10 px-2.5 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                  />
                </div>
              </div>

              {showRoomsFilter && (
                <div>
                  <label className="block text-xs font-medium text-[#555D58] mb-1">الحد الأدنى لعدد الغرف</label>
                  <select
                    value={filters.minRooms}
                    onChange={(e) => setFilters((f) => ({ ...f, minRooms: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  >
                    <option value="">أي عدد</option>
                    {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                      <option key={n} value={String(n)}>
                        {n} غرف فأكثر
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                disabled={savingSearch}
                onClick={() => void handleSaveCurrentSearch()}
                className="w-full py-2.5 px-4 border border-[#0D281D] text-[#0D281D] hover:bg-[#0D281D] hover:text-[#FAF8F3] transition-colors text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{savingSearch ? 'جارٍ الحفظ...' : 'حفظ هذا البحث للتنبيهات'}</span>
              </button>
            </div>
          </aside>

          {/* Results Column */}
          <div className="lg:col-span-9 space-y-6">
            {/* Toolbar */}
            <div className="bg-white border border-[#E4DFD4] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#4A524E]">
                عدد العقارات المطابقة:{' '}
                <strong className="text-[#0D281D] tabular-nums">{filteredProperties.length}</strong>
              </p>

              <div className="flex items-center gap-2.5">
                <label htmlFor="sort-select" className="text-xs text-[#555D58]">
                  ترتيب حسب:
                </label>
                <select
                  id="sort-select"
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, sortBy: e.target.value as PropertySearchFilters['sortBy'] }))
                  }
                  className="h-9 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-xs font-medium text-[#1E2220]"
                >
                  <option value="newest">الأحدث نشراً</option>
                  <option value="price_asc">السعر: من الأقل إلى الأعلى</option>
                  <option value="price_desc">السعر: من الأعلى إلى الأقل</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white border border-[#E4DFD4] animate-pulse">
                    <div className="aspect-[4/3] bg-[#EDE8DC]" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-1/2 bg-[#EDE8DC]" />
                      <div className="h-5 w-4/5 bg-[#EDE8DC]" />
                      <div className="h-4 w-2/3 bg-[#EDE8DC]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProperties.length === 0 ? (
              <div className="bg-white border border-[#E4DFD4] p-14 text-center space-y-4">
                <Building2 className="w-10 h-10 text-[#B89352] mx-auto" />
                <h2 className="font-display text-2xl font-bold text-[#0D281D]">
                  لا توجد عقارات مطابقة لمعايير البحث حالياً
                </h2>
                <p className="text-sm text-[#555D58] max-w-md mx-auto leading-relaxed">
                  يمكنك تعديل الفلاتر أو حفظ هذا البحث ليصلك إشعار عند نشر عقار مطابق، أو نشر عقارك الآن إذا كنت معلناً.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2.5 border border-[#0D281D] text-[#0D281D] text-sm font-semibold hover:bg-[#F3EFE6]"
                  >
                    عرض جميع العقارات
                  </button>
                  <Link
                    to="/dashboard/advertiser/add"
                    className="px-5 py-2.5 bg-[#0D281D] text-[#FAF8F3] text-sm font-semibold hover:bg-[#143B2B]"
                  >
                    نشر عقار جديد
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProperties.map((prop) => (
                  <PropertyCard key={prop.id} property={prop} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
