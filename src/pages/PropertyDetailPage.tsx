import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import {
  ADVERTISER_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_MAP,
  REPORT_REASONS,
  TRANSACTION_LABELS,
} from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import {
  fetchPropertyById,
  fetchProtectedPropertyContact,
  incrementPropertyViewCount,
  recordUserViewHistory,
  submitViolationReport,
} from '../services/firestoreService';
import {
  buildAdminWhatsAppUrl,
  formatArabicDate,
  formatNumberAr,
  formatYemeniRial,
} from '../lib/utils';
import type { PropertyContact, PropertyListing } from '../types';

export function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    canViewPhoneNumbers,
    favoriteIds,
    toggleFavoriteProperty,
    showToast,
  } = useApp();

  const [property, setProperty] = useState<PropertyListing | null>(null);
  const [contact, setContact] = useState<PropertyContact | null>(null);
  const [contactDenied, setContactDenied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Report violation modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);

    fetchPropertyById(id)
      .then((prop) => {
        if (!active) return;
        setProperty(prop);
        if (prop) {
          document.title = `${prop.title} | عقار مأرب`;
        }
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
  }, [id, showToast]);

  // Fetch isolated protected phone number strictly via Firestore Rules
  useEffect(() => {
    if (!authReady || !property) return;
    let active = true;

    const isOwner = firebaseUser?.uid === property.ownerId;
    if (isOwner || isAdmin || canViewPhoneNumbers) {
      fetchProtectedPropertyContact(property.id)
        .then(({ contact: fetched, denied }) => {
          if (!active) return;
          setContact(fetched);
          setContactDenied(denied);
        })
        .catch(() => {
          if (active) {
            setContact(null);
            setContactDenied(true);
          }
        });
    } else {
      setContact(null);
      setContactDenied(true);
    }

    // Record view history & increment views for verified signed-in users
    if (firebaseUser) {
      void recordUserViewHistory(firebaseUser.uid, property);
      if (firebaseUser.emailVerified && firebaseUser.uid !== property.ownerId) {
        void incrementPropertyViewCount(property);
      }
    }

    return () => {
      active = false;
    };
  }, [authReady, property, firebaseUser, isAdmin, canViewPhoneNumbers]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share && property) {
        await navigator.share({ title: property.title, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        showToast('تم نسخ رابط الإعلان بنجاح.', 'success');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('تم نسخ رابط الإعلان بنجاح.', 'success');
      } catch {
        showToast('تعذر نسخ الرابط، يمكنك نسخه من شريط العنوان.', 'info');
      }
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userProfile || !property) {
      showToast('يرجى تسجيل الدخول بحساب مفعّل للإبلاغ عن الإعلان.', 'info');
      return;
    }
    if (!firebaseUser.emailVerified) {
      showToast('يرجى تفعيل بريدك الإلكتروني أولاً لتتمكن من إرسال البلاغات.', 'error');
      return;
    }
    if (reportDetails.trim().length < 5) {
      showToast('يرجى كتابة تفاصيل واضحة للبلاغ (5 أحرف على الأقل).', 'error');
      return;
    }
    setSubmittingReport(true);
    try {
      await submitViolationReport({
        propertyId: property.id,
        propertyTitle: property.title,
        reporterId: firebaseUser.uid,
        reporterName: userProfile.fullName,
        reason: reportReason,
        details: reportDetails,
      });
      showToast('تم إرسال البلاغ لإدارة عقار مأرب وسيتم مراجعته فوراً.', 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-1/3 bg-[#EDE8DC]" />
          <div className="aspect-[16/9] bg-[#EDE8DC]" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0D281D]">العقار غير موجود أو لم يعد متاحاً</h1>
        <p className="text-sm text-[#555D58]">
          ربما تم حذف هذا الإعلان أو إخفاؤه من قبل الإدارة أو المعلن.
        </p>
        <Link
          to="/properties"
          className="inline-block px-6 py-3 bg-[#0D281D] text-[#FAF8F3] text-sm font-semibold"
        >
          العودة إلى قائمة العقارات
        </Link>
      </div>
    );
  }

  const images = property.images.length > 0 ? property.images : property.coverImage ? [property.coverImage] : [];
  const typeMeta = PROPERTY_TYPE_MAP[property.propertyType];
  const isFav = favoriteIds.has(property.id);
  const advertiserWhatsAppUrl = contact?.whatsapp
    ? buildAdminWhatsAppUrl(
        contact.whatsapp,
        `السلام عليكم، أستفسر بخصوص إعلانك على منصة عقار مأرب: ${property.title}`
      )
    : null;

  return (
    <div className="bg-[#FAF8F3] pb-20">
      {/* Breadcrumb Strip */}
      <div className="bg-white border-b border-[#E4DFD4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center flex-wrap gap-2 text-xs text-[#555D58]">
          <Link to="/" className="hover:text-[#0D281D]">الرئيسية</Link>
          <span>/</span>
          <Link to="/properties" className="hover:text-[#0D281D]">العقارات</Link>
          <span>/</span>
          <span className="text-[#0D281D] font-medium truncate max-w-xs sm:max-w-md">{property.title}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Right / Main Column: Gallery + Full Specs + Location */}
          <div className="lg:col-span-8 space-y-8">
            {/* Professional Photo Gallery */}
            <div className="bg-white border border-[#E4DFD4]">
              <div className="relative aspect-[16/10] bg-[#0D281D] overflow-hidden">
                {images[activeImageIdx] ? (
                  <img
                    src={images[activeImageIdx]}
                    alt={`${property.title} - صورة ${activeImageIdx + 1}`}
                    referrerPolicy="no-referrer"
                    onClick={() => setLightboxOpen(true)}
                    className="w-full h-full object-cover cursor-zoom-in"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#C9A86A] font-display text-2xl">
                    عقار مأرب
                  </div>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveImageIdx((i) => (i === 0 ? images.length - 1 : i - 1))}
                      aria-label="الصورة السابقة"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0D281D]/80 text-white hover:bg-[#0D281D] flex items-center justify-center"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImageIdx((i) => (i === images.length - 1 ? 0 : i + 1))}
                      aria-label="الصورة التالية"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0D281D]/80 text-white hover:bg-[#0D281D] flex items-center justify-center"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-3 left-3 px-3 py-1 bg-[#0D281D]/85 text-[#FAF8F3] text-xs tabular-nums">
                      {activeImageIdx + 1} / {images.length}
                    </div>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="p-3 bg-[#FAF8F3] border-t border-[#E4DFD4] flex items-center gap-2.5 overflow-x-auto">
                  {images.map((src, idx) => (
                    <button
                      key={`${src}_${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-20 h-16 shrink-0 overflow-hidden border-2 transition-opacity ${
                        idx === activeImageIdx
                          ? 'border-[#B89352] opacity-100'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={src}
                        alt={`معاينة ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title, Key Specs & Description */}
            <div className="bg-white border border-[#E4DFD4] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center flex-wrap gap-2 text-xs text-[#555D58]">
                  <span className="font-semibold text-[#0D281D]">
                    {TRANSACTION_LABELS[property.transactionType]}
                  </span>
                  <span>·</span>
                  <span>{typeMeta?.label || property.propertyType}</span>
                  <span>·</span>
                  <span>{PROPERTY_STATUS_LABELS[property.status]}</span>
                  <span>·</span>
                  <span className="tabular-nums">نُشر في {formatArabicDate(property.createdAt)}</span>
                  {property.isFeatured && (
                    <>
                      <span>·</span>
                      <span className="text-[#8E6F36] font-semibold">عقار مميز</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleFavoriteProperty(property)}
                    className={`px-3.5 py-2 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      isFav
                        ? 'bg-[#0D281D] text-[#C9A86A] border-[#0D281D]'
                        : 'border-[#D9D3C5] text-[#1E2220] hover:border-[#0D281D]'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    <span>{isFav ? 'محفوظ في المفضلة' : 'حفظ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    className="px-3.5 py-2 border border-[#D9D3C5] text-[#1E2220] hover:border-[#0D281D] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>مشاركة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="px-3.5 py-2 border border-[#D9D3C5] text-[#7F1D1D] hover:border-red-400 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>إبلاغ</span>
                  </button>
                </div>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0D281D] leading-snug mb-3">
                  {property.title}
                </h1>
                <div className="flex items-baseline flex-wrap gap-3">
                  <p className="text-2xl sm:text-3xl font-bold text-[#0D281D] tabular-nums">
                    {formatYemeniRial(property.priceYemeniRial)}
                  </p>
                  {property.isNegotiable && (
                    <span className="text-xs font-semibold text-[#8E6F36]">قابل للتفاوض</span>
                  )}
                </div>
              </div>

              {/* Clean Tabular Spec Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#F0ECE2]">
                <div>
                  <p className="text-xs text-[#6B736E] mb-1">المساحة الإجمالية</p>
                  <p className="text-base font-bold text-[#0D281D] tabular-nums">
                    {formatNumberAr(property.areaSqm)} م²
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B736E] mb-1">نوع العقار</p>
                  <p className="text-base font-bold text-[#0D281D]">{typeMeta?.label}</p>
                </div>
                {typeMeta?.hasRooms && property.rooms > 0 && (
                  <div>
                    <p className="text-xs text-[#6B736E] mb-1">عدد الغرف</p>
                    <p className="text-base font-bold text-[#0D281D] tabular-nums">
                      {formatNumberAr(property.rooms)}
                    </p>
                  </div>
                )}
                {typeMeta?.hasBathrooms && property.bathrooms > 0 && (
                  <div>
                    <p className="text-xs text-[#6B736E] mb-1">عدد الحمامات</p>
                    <p className="text-base font-bold text-[#0D281D] tabular-nums">
                      {formatNumberAr(property.bathrooms)}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-[#0D281D] mb-3">الوصف التفصيلي</h2>
                <p className="text-sm sm:text-base text-[#363C38] leading-8 whitespace-pre-line">
                  {property.description}
                </p>
              </div>
            </div>

            {/* Text-Only Structured Geographic Location (NO Maps / NO GPS per Section 8) */}
            <div className="bg-white border border-[#E4DFD4] p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2 text-[#0D281D]">
                <MapPin className="w-5 h-5 text-[#B89352]" />
                <h2 className="font-display text-xl font-bold">بيانات الموقع الجغرافي</h2>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 bg-[#FAF8F3] border border-[#EFECE4]">
                  <dt className="text-xs text-[#6B736E] mb-1">المحافظة</dt>
                  <dd className="font-semibold text-[#1E2220]">{property.governorate}</dd>
                </div>
                <div className="p-3.5 bg-[#FAF8F3] border border-[#EFECE4]">
                  <dt className="text-xs text-[#6B736E] mb-1">المدينة / المديرية</dt>
                  <dd className="font-semibold text-[#1E2220]">{property.district}</dd>
                </div>
                <div className="p-3.5 bg-[#FAF8F3] border border-[#EFECE4]">
                  <dt className="text-xs text-[#6B736E] mb-1">الحي</dt>
                  <dd className="font-semibold text-[#1E2220]">{property.neighborhood}</dd>
                </div>
                <div className="p-3.5 bg-[#FAF8F3] border border-[#EFECE4]">
                  <dt className="text-xs text-[#6B736E] mb-1">الشارع</dt>
                  <dd className="font-semibold text-[#1E2220]">{property.street || 'غير محدد'}</dd>
                </div>
              </dl>

              {property.locationNotes && (
                <div className="p-4 bg-[#FAF8F3] border border-[#EFECE4]">
                  <p className="text-xs text-[#6B736E] mb-1">وصف إضافي للموقع</p>
                  <p className="text-sm text-[#1E2220] leading-relaxed">{property.locationNotes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Left / Sticky Sidebar: Advertiser Card & Hardened Phone Gate */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E4DFD4] p-6 space-y-5">
              <div className="pb-4 border-b border-[#F0ECE2] space-y-1.5">
                <p className="text-xs text-[#6B736E]">بيانات المعلن</p>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-[#0D281D]">
                    {property.advertiserName}
                  </h2>
                  {property.advertiserVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D281D]" title="معلن موثق">
                      <BadgeCheck className="w-4 h-4 text-[#B89352]" />
                      <span>موثق</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#555D58]">
                  {ADVERTISER_TYPE_LABELS[property.advertiserType]}
                </p>
              </div>

              {/* HARDENED PROTECTED CONTACT MODULE */}
              {contact && !contactDenied ? (
                <div className="space-y-4">
                  <div className="p-4 bg-[#0D281D] text-[#FAF8F3] space-y-1">
                    <p className="text-xs text-[#C9A86A]">رقم التواصل المباشر (محمي للمشتركين)</p>
                    <p className="font-mono text-xl font-semibold tracking-wider tabular-nums" dir="ltr">
                      {contact.phone}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <a
                      href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                      className="w-full py-3 px-4 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#C9A86A]" />
                      <span>اتصال مباشر بالمعلن</span>
                    </a>

                    {advertiserWhatsAppUrl && (
                      <a
                        href={advertiserWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 bg-[#B89352] text-[#0D281D] hover:bg-[#C9A86A] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>مراسلة المعلن عبر واتساب</span>
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-[#FAF8F3] border border-[#E4DFD4] p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-[#0D281D] text-[#C9A86A] flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#0D281D] mb-1">
                        رقم هاتف المعلن محمي
                      </h3>
                      <p className="text-xs text-[#555D58] leading-relaxed">
                        أرقام الهواتف محمية على مستوى قاعدة البيانات ولا تظهر إلا لأصحاب اشتراك <strong>المستخدم المميز</strong> الفعال لضمان جدية التواصل وحماية خصوصية المعلنين.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {!firebaseUser ? (
                      <Link
                        to="/auth"
                        className="block w-full py-2.5 px-4 bg-[#0D281D] text-[#FAF8F3] text-center text-sm font-semibold hover:bg-[#143B2B]"
                      >
                        تسجيل الدخول أو إنشاء حساب
                      </Link>
                    ) : null}
                    <Link
                      to="/subscriptions"
                      className="block w-full py-2.5 px-4 bg-[#B89352] text-[#0D281D] text-center text-sm font-semibold hover:bg-[#C9A86A]"
                    >
                      اشترك كمستخدم مميز لعرض الرقم
                    </Link>
                  </div>
                </div>
              )}

              <p className="text-xs text-[#6B736E] leading-relaxed pt-2 border-t border-[#F0ECE2]">
                تنبيه أمني: منصة عقار مأرب لا تتقاضى أي عمولة ولا تتدخل في الدفع بين المشتري والبائع. يُنصح بمعاينة العقار والتأكد من الوثائق الرسمية قبل سداد أي مبلغ.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && images[activeImageIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 left-5 w-11 h-11 bg-white/10 text-white hover:bg-white/20 flex items-center justify-center"
            aria-label="إغلاق المعرض"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={images[activeImageIdx]}
            alt={property.title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] object-contain"
          />
        </div>
      )}

      {/* Report Violation Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4DFD4] max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#F0ECE2] pb-3">
              <h3 className="font-display text-xl font-bold text-[#0D281D]">الإبلاغ عن إعلان مخالف</h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1 text-[#555D58] hover:text-[#0D281D]"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!firebaseUser ? (
              <div className="space-y-4 text-sm text-[#555D58]">
                <p>يرجى تسجيل الدخول أولاً لتتمكن من تقديم بلاغ رسمي لإدارة المنصة.</p>
                <Link
                  to="/auth"
                  className="block w-full py-2.5 bg-[#0D281D] text-[#FAF8F3] text-center font-semibold"
                >
                  الذهاب لتسجيل الدخول
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#555D58] mb-1.5">سبب البلاغ</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full h-10 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#555D58] mb-1.5">تفاصيل إضافية</label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    maxLength={1200}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="اشرح سبب المخالفة بوضوح لمساعدة الإدارة في التحقق..."
                    className="w-full p-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-4 py-2 text-sm text-[#555D58] border border-[#D9D3C5]"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="px-5 py-2 text-sm font-semibold bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] disabled:opacity-50"
                  >
                    {submittingReport ? 'جارٍ الإرسال...' : 'إرسال البلاغ'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
