import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Check, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND_IMAGES, PROPERTY_TYPES } from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { fetchPublishedProperties } from '../services/firestoreService';
import { formatYemeniRial } from '../lib/utils';
import { PropertyCard } from '../components/PropertyCard';
import { WhatsAppSubscribeButton } from '../components/WhatsAppSubscribeButton';
import type { PropertyListing, PropertyType, TransactionType } from '../types';

export function HomePage() {
  const { settings } = useApp();
  const navigate = useNavigate();

  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Hero search state
  const [transactionType, setTransactionType] = useState<'' | TransactionType>('');
  const [propertyType, setPropertyType] = useState<'' | PropertyType>('');
  const [governorate, setGovernorate] = useState('مأرب');
  const [district, setDistrict] = useState('');
  const [neighborhood, setNeighborhood] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedProperties(60)
      .then((list) => {
        if (active) {
          setProperties(list);
          setLoadError('');
        }
      })
      .catch(() => {
        if (active) setLoadError('تعذر تحميل قائمة العقارات حالياً. يرجى إعادة المحاولة.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedGovObj = useMemo(
    () => settings.governorates.find((g) => g.name === governorate),
    [settings.governorates, governorate]
  );

  const selectedDistrictObj = useMemo(
    () => selectedGovObj?.districts.find((d) => d.name === district),
    [selectedGovObj, district]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (transactionType) params.set('transaction', transactionType);
    if (propertyType) params.set('type', propertyType);
    if (governorate) params.set('gov', governorate);
    if (district) params.set('district', district);
    if (neighborhood) params.set('neighborhood', neighborhood);
    navigate(`/properties?${params.toString()}`);
  };

  const featuredProperties = useMemo(
    () => properties.filter((p) => p.isFeatured).slice(0, 3),
    [properties]
  );
  const latestProperties = useMemo(() => properties.slice(0, 6), [properties]);
  const saleProperties = useMemo(
    () => properties.filter((p) => p.transactionType === 'sale').slice(0, 3),
    [properties]
  );
  const rentProperties = useMemo(
    () => properties.filter((p) => p.transactionType === 'rent').slice(0, 3),
    [properties]
  );
  const landProperties = useMemo(
    () =>
      properties
        .filter((p) => p.propertyType === 'land' || p.propertyType === 'residential_plan')
        .slice(0, 3),
    [properties]
  );

  const architecturalCategories = [
    {
      title: 'المنازل والفلل',
      subtitle: 'تصاميم سكنية وعائلية راقية في أحياء مأرب',
      to: '/properties/houses-villas',
      image: BRAND_IMAGES.villas,
    },
    {
      title: 'الشقق السكنية',
      subtitle: 'مساحات حديثة جاهزة للسكن العائلي والاستثماري',
      to: '/properties/apartments',
      image: BRAND_IMAGES.apartments,
    },
    {
      title: 'الأراضي والمخططات',
      subtitle: 'قطع سكنية وتجارية ضمن المخططات الواعدة',
      to: '/properties/lands',
      image: BRAND_IMAGES.land,
    },
    {
      title: 'العقارات التجارية والمكاتب',
      subtitle: 'محلات ومعارض ومكاتب ومستودعات على الشوارع الرئيسية',
      to: '/properties/shops',
      image: BRAND_IMAGES.commercial,
    },
  ];

  return (
    <div className="bg-[#FAF8F3]">
      {/* =====================================================================
          HERO SECTION — Architectural Editorial Focal Anchor
      ===================================================================== */}
      <section className="relative bg-[#0D281D] text-[#FAF8F3] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={BRAND_IMAGES.hero}
            alt="عقار مأرب – العمارة السكنية الفاخرة في محافظة مأرب"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#0D281D]/95 via-[#0D281D]/75 to-[#0D281D]/55" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-28">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs sm:text-sm font-medium text-[#C9A86A] tracking-wide">
              محافظة مأرب · تواصل مباشر مع الملاك والمكاتب · بدون عمولة بيع أو إيجار
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.18] text-[#FAF8F3] [text-wrap:balance]">
              البوابة العقارية الفاخرة في محافظة مأرب
            </h1>
            <p className="text-base sm:text-lg text-[#E6E2D6] leading-relaxed max-w-2xl">
              منصة عقارية متكاملة تجمع أصحاب العقارات والمكاتب العقارية بالباحثين عن المنازل والفلل والأراضي والعقارات التجارية بشفافية تامة وتواصل مباشر دون وساطة.
            </p>
          </div>

          {/* Prominent Advanced Search Box */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-12 bg-[#FAF8F3] text-[#1E2220] p-5 sm:p-6 border border-[#E4DFD4] shadow-2xl"
          >
            {/* Transaction Type Segmented Control */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-[#E4DFD4]">
              <div className="inline-flex bg-[#F3EFE6] p-1 border border-[#E4DFD4]">
                {[
                  { value: '', label: 'الكل' },
                  { value: 'sale', label: 'للبيع' },
                  { value: 'rent', label: 'للإيجار' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTransactionType(opt.value as '' | TransactionType)}
                    className={`px-5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      transactionType === opt.value
                        ? 'bg-[#0D281D] text-[#FAF8F3]'
                        : 'text-[#4A524E] hover:text-[#0D281D]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <Link
                to="/properties"
                className="text-xs sm:text-sm font-medium text-[#0D281D] hover:text-[#B89352] transition-colors"
              >
                البحث المتقدم بالسعر والمساحة ←
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">نوع العقار</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as '' | PropertyType)}
                  className="w-full h-11 px-3 bg-white border border-[#D9D3C5] text-sm text-[#1E2220] focus:border-[#0D281D]"
                >
                  <option value="">جميع أنواع العقارات</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.pluralLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">المحافظة</label>
                <select
                  value={governorate}
                  onChange={(e) => {
                    setGovernorate(e.target.value);
                    setDistrict('');
                    setNeighborhood('');
                  }}
                  className="w-full h-11 px-3 bg-white border border-[#D9D3C5] text-sm text-[#1E2220] focus:border-[#0D281D]"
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
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">المدينة / المديرية</label>
                <select
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setNeighborhood('');
                  }}
                  className="w-full h-11 px-3 bg-white border border-[#D9D3C5] text-sm text-[#1E2220] focus:border-[#0D281D]"
                >
                  <option value="">جميع المديريات</option>
                  {(selectedGovObj?.districts || []).map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">الحي</label>
                {selectedDistrictObj && selectedDistrictObj.neighborhoods.length > 0 ? (
                  <select
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className="w-full h-11 px-3 bg-white border border-[#D9D3C5] text-sm text-[#1E2220] focus:border-[#0D281D]"
                  >
                    <option value="">جميع الأحياء</option>
                    {selectedDistrictObj.neighborhoods.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="اكتب اسم الحي..."
                    className="w-full h-11 px-3 bg-white border border-[#D9D3C5] text-sm text-[#1E2220] focus:border-[#0D281D]"
                  />
                )}
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-11 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] transition-colors text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4 text-[#C9A86A]" />
                  <span>بحث عن عقار</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* =====================================================================
          ARCHITECTURAL CATEGORIES SHOWCASE
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#8E6F36] mb-2">أقسام عقار مأرب</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0D281D]">
              استكشف العقارات حسب التصنيف
            </h2>
          </div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D281D] hover:text-[#B89352] transition-colors"
          >
            <span>عرض جميع التصنيفات العشرة</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {architecturalCategories.map((cat) => (
            <Link
              key={cat.title}
              to={cat.to}
              className="group relative aspect-[4/3] overflow-hidden bg-[#0D281D] block"
            >
              <img
                src={cat.image}
                alt={cat.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D281D]/95 via-[#0D281D]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-[#FAF8F3]">
                <h3 className="font-display text-2xl font-bold mb-1 group-hover:text-[#C9A86A] transition-colors">
                  {cat.title}
                </h3>
                <p className="text-xs text-[#E4DFD4] leading-relaxed">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick Text Links for Remaining Categories */}
        <div className="mt-8 pt-6 border-t border-[#E4DFD4] flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
          <span className="text-xs font-semibold text-[#555D58]">تصفح مباشر:</span>
          <Link to="/properties/houses-villas" className="text-[#0D281D] hover:text-[#B89352] font-medium">المنازل والفلل</Link>
          <Link to="/properties/apartments" className="text-[#0D281D] hover:text-[#B89352] font-medium">الشقق</Link>
          <Link to="/properties/lands" className="text-[#0D281D] hover:text-[#B89352] font-medium">الأراضي والمخططات</Link>
          <Link to="/properties/shops" className="text-[#0D281D] hover:text-[#B89352] font-medium">المحلات التجارية</Link>
          <Link to="/properties/offices" className="text-[#0D281D] hover:text-[#B89352] font-medium">المكاتب</Link>
          <Link to="/properties/warehouses" className="text-[#0D281D] hover:text-[#B89352] font-medium">المستودعات</Link>
        </div>
      </section>

      {/* =====================================================================
          FEATURED PROPERTIES (shown when real featured listings exist)
      ===================================================================== */}
      {featuredProperties.length > 0 && (
        <section className="bg-[#F3EFE6] border-y border-[#E4DFD4] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#8E6F36] mb-2">اختيارات المنصة</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0D281D]">
                  العقارات المميزة
                </h2>
              </div>
              <Link to="/properties" className="text-sm font-semibold text-[#0D281D] hover:text-[#B89352]">
                استعراض الكل ←
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {featuredProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          LATEST PROPERTIES (Real Live Firestore Data Only)
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#8E6F36] mb-2">الإعلانات المنشورة حديثاً</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0D281D]">
              أحدث العقارات في مأرب
            </h2>
          </div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D281D] hover:text-[#B89352]"
          >
            <span>جميع العقارات</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-[#E4DFD4] animate-pulse">
                <div className="aspect-[4/3] bg-[#EDE8DC]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-[#EDE8DC]" />
                  <div className="h-6 w-5/6 bg-[#EDE8DC]" />
                  <div className="h-4 w-2/3 bg-[#EDE8DC]" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="bg-white border border-[#E4DFD4] p-10 text-center">
            <p className="text-sm text-red-700 mb-4">{loadError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#0D281D] text-[#FAF8F3] text-sm font-medium"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : latestProperties.length === 0 ? (
          <div className="bg-white border border-[#E4DFD4] p-12 text-center max-w-2xl mx-auto">
            <Building2 className="w-10 h-10 text-[#B89352] mx-auto mb-4" />
            <h3 className="font-display text-2xl font-bold text-[#0D281D] mb-2">
              المنصة جاهزة لاستقبال أول إعلان عقاري حقيقي
            </h3>
            <p className="text-sm text-[#555D58] leading-relaxed mb-6">
              لا نعرض إعلانات وهمية أو تجريبية. بمجرد تفعيل اشتراك المعلن ونشر العقار من لوحة التحكم، يظهر الإعلان هنا فوراً للزوار والباحثين في مأرب.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/dashboard/advertiser/add"
                className="px-6 py-3 bg-[#0D281D] text-[#FAF8F3] text-sm font-semibold hover:bg-[#143B2B] transition-colors"
              >
                انشر عقارك الأول الآن
              </Link>
              <Link
                to="/subscriptions"
                className="px-6 py-3 border border-[#0D281D] text-[#0D281D] text-sm font-semibold hover:bg-[#F3EFE6] transition-colors"
              >
                عرض باقات الاشتراك
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {latestProperties.map((prop) => (
              <PropertyCard key={prop.id} property={prop} />
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          DYNAMIC SECTION STRIPS (Sale / Rent / Lands) when populated
      ===================================================================== */}
      {(saleProperties.length > 0 || rentProperties.length > 0 || landProperties.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-20">
          {saleProperties.length > 0 && (
            <div>
              <div className="flex items-end justify-between mb-8">
                <h2 className="font-display text-3xl font-bold text-[#0D281D]">عقارات للبيع</h2>
                <Link to="/properties/sale" className="text-sm font-semibold text-[#0D281D] hover:text-[#B89352]">
                  المزيد للبيع ←
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {saleProperties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            </div>
          )}

          {rentProperties.length > 0 && (
            <div>
              <div className="flex items-end justify-between mb-8">
                <h2 className="font-display text-3xl font-bold text-[#0D281D]">عقارات للإيجار</h2>
                <Link to="/properties/rent" className="text-sm font-semibold text-[#0D281D] hover:text-[#B89352]">
                  المزيد للإيجار ←
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {rentProperties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            </div>
          )}

          {landProperties.length > 0 && (
            <div>
              <div className="flex items-end justify-between mb-8">
                <h2 className="font-display text-3xl font-bold text-[#0D281D]">الأراضي والمخططات</h2>
                <Link to="/properties/lands" className="text-sm font-semibold text-[#0D281D] hover:text-[#B89352]">
                  جميع الأراضي ←
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {landProperties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          HOW IT WORKS & FOR ADVERTISERS
      ===================================================================== */}
      <section className="bg-[#0D281D] text-[#FAF8F3] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold text-[#C9A86A]">آلية عمل المنصة</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-snug">
                عقارات موثوقة وتواصل مباشر دون عمولة
              </h2>
              <p className="text-sm text-[#D6D3C8] leading-relaxed">
                تعمل منصة عقار مأرب بنظام اشتراكات شفاف يضمن جدية الإعلانات ويحفظ حقوق الملاك والمشترين، دون اقتطاع أي نسبة أو عمولة من قيمة البيع أو الإيجار.
              </p>
              <div className="pt-4">
                <Link
                  to="/dashboard/advertiser"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#B89352] text-[#0D281D] text-sm font-semibold hover:bg-[#C9A86A] transition-colors"
                >
                  <span>ابدأ كمعلن أو مكتب عقاري</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
              <div className="border-t border-[#C9A86A]/40 pt-5 space-y-2.5">
                <p className="font-mono text-xs text-[#C9A86A]">01</p>
                <h3 className="font-display text-xl font-bold">إنشاء الحساب</h3>
                <p className="text-sm text-[#D6D3C8] leading-relaxed">
                  سجّل حسابك مجاناً واختر الباقة المناسبة لك سواء كنت باحثاً عن عقار أو مالكاً أو مكتباً عقارياً.
                </p>
              </div>
              <div className="border-t border-[#C9A86A]/40 pt-5 space-y-2.5">
                <p className="font-mono text-xs text-[#C9A86A]">02</p>
                <h3 className="font-display text-xl font-bold">التفعيل عبر الإدارة</h3>
                <p className="text-sm text-[#D6D3C8] leading-relaxed">
                  تواصل عبر واتساب الإدارة للاتفاق على وسيلة الدفع (بنك الشرق أو التحويل أو الإيداع)، ويتم التفعيل فوراً لمدة {settings.subscriptionDurationDays} يوماً.
                </p>
              </div>
              <div className="border-t border-[#C9A86A]/40 pt-5 space-y-2.5">
                <p className="font-mono text-xs text-[#C9A86A]">03</p>
                <h3 className="font-display text-xl font-bold">نشر وتواصل فوري</h3>
                <p className="text-sm text-[#D6D3C8] leading-relaxed">
                  انشر عقارك مع 15 صورة عالية الدقة ليظهر فوراً للزوار، ويتواصل معك المستخدم المميز مباشرة دون وسيط.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SUBSCRIPTION PLANS SECTION
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <p className="text-xs font-semibold text-[#8E6F36]">باقات الاشتراك الشهرية</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0D281D]">
            اختر الباقة المناسبة لاحتياجك العقاري
          </h2>
          <p className="text-sm text-[#555D58] leading-relaxed">
            اشتراك شهري واضح بدون عمولات مخفية. يتم الاتفاق على الدفع وتفعيل الاشتراك مباشرة عبر إدارة المنصة.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Advertiser Plan */}
          <div className="bg-white border border-[#E4DFD4] p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#F0ECE2]">
                <div>
                  <p className="text-xs font-semibold text-[#8E6F36] mb-1">للملاك والمعلنين والمكاتب العقارية</p>
                  <h3 className="font-display text-2xl font-bold text-[#0D281D]">باقة المعلن</h3>
                </div>
                <Sparkles className="w-6 h-6 text-[#B89352]" />
              </div>

              <div className="py-6 flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-[#0D281D] tabular-nums">
                  {formatYemeniRial(settings.advertiserPriceYemeniRial)}
                </span>
                <span className="text-sm text-[#555D58]">/ {settings.subscriptionDurationDays} يوماً</span>
              </div>

              <ul className="space-y-3 text-sm text-[#1E2220] mb-8">
                {[
                  'إضافة العقارات ونشرها فوراً للزوار بدون انتظار',
                  'رفع وإدارة حتى 15 صورة لكل عقار بجودة عالية',
                  'تعديل العقارات وتحديث حالتها (متاح، مباع، مؤجر)',
                  'متابعة إحصائيات مشاهدات إعلاناتك من لوحة المعلن',
                  'لا توجد أي عمولة للمنصة على صفقات البيع أو الإيجار',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#B89352] shrink-0 mt-1" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <WhatsAppSubscribeButton
              planType="advertiser"
              className="w-full bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B]"
            />
          </div>

          {/* Premium User Plan */}
          <div className="bg-[#0D281D] text-[#FAF8F3] border border-[#1F4E3A] p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#1F4E3A]">
                <div>
                  <p className="text-xs font-semibold text-[#C9A86A] mb-1">للباحثين والمشترين والمستثمرين</p>
                  <h3 className="font-display text-2xl font-bold text-[#FAF8F3]">باقة المستخدم المميز</h3>
                </div>
                <ShieldCheck className="w-6 h-6 text-[#C9A86A]" />
              </div>

              <div className="py-6 flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-[#FAF8F3] tabular-nums">
                  {formatYemeniRial(settings.premiumPriceYemeniRial)}
                </span>
                <span className="text-sm text-[#D6D3C8]">/ {settings.subscriptionDurationDays} يوماً</span>
              </div>

              <ul className="space-y-3 text-sm text-[#E6E2D6] mb-8">
                {[
                  'كشف أرقام هواتف وواتساب المعلنين المحمية بالكامل',
                  'التواصل المباشر مع أصحاب العقارات والمكاتب دون وسيط',
                  'حفظ العقارات المفضلة ومراجعة سجل المشاهدات',
                  'حفظ عمليات البحث وتفعيل تنبيهات العقارات الجديدة',
                  'إشعارات فورية بحالة الاشتراك وموعد التجديد',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#C9A86A] shrink-0 mt-1" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <WhatsAppSubscribeButton
              planType="premium"
              className="w-full bg-[#B89352] text-[#0D281D] hover:bg-[#C9A86A]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
