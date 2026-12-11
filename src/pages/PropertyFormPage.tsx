import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import {
  ADVERTISER_TYPE_LABELS,
  FIELD_LIMITS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_MAP,
} from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { getFriendlyArabicError } from '../lib/firestoreError';
import { cleanupUploadedStoragePaths } from '../lib/storageUpload';
import { generateFirestoreDocId } from '../lib/utils';
import {
  createPropertyWithContact,
  fetchPropertyById,
  fetchProtectedPropertyContact,
  updatePropertyWithContact,
} from '../services/firestoreService';
import {
  PropertyImageUploader,
  type ManagedImageItem,
} from '../components/PropertyImageUploader';
import { WhatsAppSubscribeButton } from '../components/WhatsAppSubscribeButton';
import type { AdvertiserType, PropertyStatus, PropertyType, TransactionType } from '../types';

export function PropertyFormPage() {
  const { id: editingId } = useParams<{ id: string }>();
  const isEditing = Boolean(editingId);
  const navigate = useNavigate();

  const {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    canPublishProperty,
    settings,
    showToast,
  } = useApp();

  const [propertyId] = useState(() => editingId || generateFirestoreDocId('prop'));
  const [loadingInitial, setLoadingInitial] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('house');
  const [transactionType, setTransactionType] = useState<TransactionType>('sale');
  const [priceYemeniRial, setPriceYemeniRial] = useState('');
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [areaSqm, setAreaSqm] = useState('');
  const [rooms, setRooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('2');
  const [description, setDescription] = useState('');

  // Structured text-only location (NO maps / NO GPS)
  const [governorate, setGovernorate] = useState('مأرب');
  const [district, setDistrict] = useState('مدينة مأرب');
  const [neighborhood, setNeighborhood] = useState('');
  const [street, setStreet] = useState('');
  const [locationNotes, setLocationNotes] = useState('');

  // Advertiser & isolated contact details
  const [advertiserName, setAdvertiserName] = useState('');
  const [advertiserType, setAdvertiserType] = useState<AdvertiserType>('owner');
  const [contactPhone, setContactPhone] = useState('');
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [status, setStatus] = useState<PropertyStatus>('available');

  // Managed images
  const [imageItems, setImageItems] = useState<ManagedImageItem[]>([]);

  useEffect(() => {
    if (!isEditing && userProfile) {
      setAdvertiserName((prev) => prev || userProfile.fullName);
      setContactPhone((prev) => prev || userProfile.phone || '');
      if (userProfile.accountType === 'advertiser_office') setAdvertiserType('office');
      else if (userProfile.accountType === 'advertiser_agent') setAdvertiserType('agent');
      else setAdvertiserType('owner');
    }
  }, [isEditing, userProfile]);

  useEffect(() => {
    if (!isEditing || !editingId || !authReady || !firebaseUser) return;
    let active = true;
    setLoadingInitial(true);

    Promise.all([fetchPropertyById(editingId), fetchProtectedPropertyContact(editingId)])
      .then(([prop, contactRes]) => {
        if (!active) return;
        if (!prop) {
          showToast('العقار المطلوب تعديله غير موجود.', 'error');
          navigate('/dashboard/advertiser', { replace: true });
          return;
        }
        if (prop.ownerId !== firebaseUser.uid && !isAdmin) {
          showToast('لا يمكنك تعديل عقارات لا تملكها.', 'error');
          navigate('/dashboard/advertiser', { replace: true });
          return;
        }

        setTitle(prop.title);
        setPropertyType(prop.propertyType);
        setTransactionType(prop.transactionType);
        setPriceYemeniRial(String(prop.priceYemeniRial));
        setIsNegotiable(prop.isNegotiable);
        setAreaSqm(String(prop.areaSqm));
        setRooms(String(prop.rooms || 0));
        setBathrooms(String(prop.bathrooms || 0));
        setDescription(prop.description);
        setGovernorate(prop.governorate);
        setDistrict(prop.district);
        setNeighborhood(prop.neighborhood);
        setStreet(prop.street);
        setLocationNotes(prop.locationNotes);
        setAdvertiserName(prop.advertiserName);
        setAdvertiserType(prop.advertiserType);
        setStatus(prop.status);
        setImageItems(
          prop.images.map((url, idx) => ({
            localId: `existing_${idx}_${Date.now()}`,
            previewUrl: url,
            remoteUrl: url,
            progress: 100,
            status: 'uploaded',
          }))
        );

        if (contactRes.contact) {
          setContactPhone(contactRes.contact.phone);
          setContactWhatsapp(contactRes.contact.whatsapp || '');
        }
      })
      .catch((err) => {
        if (active) showToast(getFriendlyArabicError(err), 'error');
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });

    return () => {
      active = false;
    };
  }, [isEditing, editingId, authReady, firebaseUser, isAdmin, navigate, showToast]);

  const typeMeta = PROPERTY_TYPE_MAP[propertyType];
  const selectedGov = useMemo(
    () => settings.governorates.find((g) => g.name === governorate),
    [settings.governorates, governorate]
  );
  const selectedDist = useMemo(
    () => selectedGov?.districts.find((d) => d.name === district),
    [selectedGov, district]
  );

  if (!authReady) {
    return <div className="py-16 text-center text-sm text-[#555D58]">جارٍ التحقق من الصلاحيات...</div>;
  }

  if (!firebaseUser) {
    return <Navigate to="/auth" replace />;
  }

  if (!canPublishProperty) {
    return (
      <div className="bg-[#FAF8F3] py-16 px-4 min-h-[75vh]">
        <div className="max-w-xl mx-auto bg-white border border-[#E4DFD4] p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto bg-[#0D281D] text-[#C9A86A] flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0D281D]">
            يتطلب نشر العقارات اشتراك معلن فعال
          </h1>
          <p className="text-sm text-[#555D58] leading-relaxed">
            {!firebaseUser.emailVerified
              ? 'يرجى تأكيد بريدك الإلكتروني أولاً من صفحة الملف الشخصي، ثم تفعيل اشتراك المعلن عبر إدارة المنصة.'
              : 'حسابك لا يملك اشتراك معلن فعال حالياً (أو انتهت صلاحية الاشتراك). بمجرد تفعيل الاشتراك عبر واتساب الإدارة ستتمكن من نشر عقاراتك فوراً.'}
          </p>
          <div className="pt-2 space-y-3">
            <WhatsAppSubscribeButton
              planType="advertiser"
              className="w-full bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B]"
            />
            <Link
              to="/dashboard/advertiser"
              className="block w-full py-2.5 border border-[#D9D3C5] text-sm font-medium text-[#4A524E]"
            >
              العودة إلى لوحة المعلن
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (imageItems.some((i) => i.status === 'uploading')) {
      showToast('يرجى الانتظار حتى يكتمل رفع جميع الصور.', 'info');
      return;
    }

    const uploadedUrls = imageItems
      .filter((i) => i.status === 'uploaded' && i.remoteUrl)
      .map((i) => i.remoteUrl!);

    if (uploadedUrls.length === 0) {
      showToast('يجب رفع صورة واحدة على الأقل للعقار قبل النشر.', 'error');
      return;
    }

    if (title.trim().length < FIELD_LIMITS.titleMin) {
      showToast(`عنوان الإعلان يجب أن يكون ${FIELD_LIMITS.titleMin} أحرف على الأقل.`, 'error');
      return;
    }
    if (description.trim().length < FIELD_LIMITS.descriptionMin) {
      showToast(`الوصف التفصيلي يجب أن يكون ${FIELD_LIMITS.descriptionMin} حرفاً على الأقل.`, 'error');
      return;
    }
    if (contactPhone.trim().length < 6) {
      showToast('يرجى إدخال رقم هاتف صحيح للتواصل (سيكون محمياً للمستخدمين المميزين فقط).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        propertyId,
        ownerId: firebaseUser.uid,
        advertiserName: advertiserName.trim() || userProfile?.fullName || 'معلن عقار مأرب',
        advertiserType,
        advertiserVerified: Boolean(userProfile?.isVerifiedAdvertiser),
        title: title.trim(),
        propertyType,
        transactionType,
        priceYemeniRial: Number(priceYemeniRial),
        isNegotiable,
        areaSqm: Number(areaSqm),
        rooms: typeMeta.hasRooms ? Math.max(0, Number(rooms) || 0) : 0,
        bathrooms: typeMeta.hasBathrooms ? Math.max(0, Number(bathrooms) || 0) : 0,
        description: description.trim(),
        governorate: governorate.trim(),
        district: district.trim(),
        neighborhood: neighborhood.trim(),
        street: street.trim(),
        locationNotes: locationNotes.trim(),
        images: uploadedUrls,
        coverImage: uploadedUrls[0],
        contactPhone: contactPhone.trim(),
        contactWhatsapp: contactWhatsapp.trim(),
        status: isEditing ? status : 'available',
      };

      if (isEditing) {
        await updatePropertyWithContact(payload);
        showToast('تم حفظ تعديلات العقار بنجاح.', 'success');
      } else {
        await createPropertyWithContact(payload);
        showToast('تم نشر عقارك فوراً وهو ظاهر الآن للزوار!', 'success');
      }
      navigate(`/property/${propertyId}`, { replace: true });
    } catch (err) {
      // Cleanup newly uploaded temp storage files if create fails
      if (!isEditing) {
        const newlyUploadedPaths = imageItems
          .map((it) => it.storagePath)
          .filter((p): p is string => Boolean(p));
        if (newlyUploadedPaths.length > 0) {
          void cleanupUploadedStoragePaths(newlyUploadedPaths);
        }
      }
      showToast(getFriendlyArabicError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return <div className="py-16 text-center text-sm text-[#555D58]">جارٍ تحميل بيانات العقار...</div>;
  }

  return (
    <div className="bg-[#FAF8F3] py-12 min-h-[80vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#8E6F36] mb-1">النشر الفوري للمعلنين</p>
            <h1 className="font-display text-3xl font-bold text-[#0D281D]">
              {isEditing ? 'تعديل بيانات العقار' : 'إضافة ونشر عقار جديد'}
            </h1>
          </div>
          <Link to="/dashboard/advertiser" className="text-sm font-medium text-[#555D58] hover:text-[#0D281D]">
            العودة للوحة ←
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-[#E4DFD4] p-6 sm:p-9 space-y-8">
          {/* 1. Core Specs */}
          <section className="space-y-5">
            <h2 className="font-display text-xl font-bold text-[#0D281D] pb-2 border-b border-[#F0ECE2]">
              1. البيانات الأساسية للعقار
            </h2>

            <div>
              <label className="block text-xs font-medium text-[#555D58] mb-1.5">عنوان الإعلان *</label>
              <input
                type="text"
                required
                minLength={FIELD_LIMITS.titleMin}
                maxLength={FIELD_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: فيلا حديثة دورين بحجر أبيض في حي المطار بمدينة مأرب"
                className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">نوع العقار *</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">نوع العملية *</label>
                <select
                  value={transactionType}
                  onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  <option value="sale">للبيع</option>
                  <option value="rent">للإيجار</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">
                  السعر بالريال اليمني *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={priceYemeniRial}
                  onChange={(e) => setPriceYemeniRial(e.target.value)}
                  placeholder="مثال: 45000000"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">المساحة (م²) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={areaSqm}
                  onChange={(e) => setAreaSqm(e.target.value)}
                  placeholder="مثال: 400"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                />
              </div>

              <div className="flex items-end pb-2.5">
                <label className="inline-flex items-center gap-2.5 text-sm text-[#1E2220] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNegotiable}
                    onChange={(e) => setIsNegotiable(e.target.checked)}
                    className="w-4 h-4 accent-[#0D281D]"
                  />
                  <span>السعر قابل للتفاوض</span>
                </label>
              </div>
            </div>

            {/* Adaptive Fields: Strictly hidden for Lands, Residential Plans, Warehouses! */}
            {(typeMeta.hasRooms || typeMeta.hasBathrooms) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {typeMeta.hasRooms && (
                  <div>
                    <label className="block text-xs font-medium text-[#555D58] mb-1.5">عدد الغرف</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={rooms}
                      onChange={(e) => setRooms(e.target.value)}
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                    />
                  </div>
                )}
                {typeMeta.hasBathrooms && (
                  <div>
                    <label className="block text-xs font-medium text-[#555D58] mb-1.5">عدد الحمامات</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm tabular-nums"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#555D58] mb-1.5">الوصف التفصيلي للعقار *</label>
              <textarea
                rows={5}
                required
                minLength={FIELD_LIMITS.descriptionMin}
                maxLength={FIELD_LIMITS.descriptionMax}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اذكر تفاصيل البناء، التشطيب، الخدمات المتوفرة، الواجهة، الوثائق..."
                className="w-full p-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm leading-relaxed"
              />
            </div>
          </section>

          {/* 2. Text-Only Location (No Maps / No GPS) */}
          <section className="space-y-5">
            <h2 className="font-display text-xl font-bold text-[#0D281D] pb-2 border-b border-[#F0ECE2]">
              2. الموقع الجغرافي
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">المحافظة *</label>
                <select
                  required
                  value={governorate}
                  onChange={(e) => {
                    const nextGov = e.target.value;
                    setGovernorate(nextGov);
                    const firstDist =
                      settings.governorates.find((g) => g.name === nextGov)?.districts[0]?.name || '';
                    setDistrict(firstDist);
                    setNeighborhood('');
                  }}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  {settings.governorates.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">المدينة / المديرية *</label>
                <select
                  required
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setNeighborhood('');
                  }}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  <option value="">اختر المديرية</option>
                  {(selectedGov?.districts || []).map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">اسم الحي *</label>
                {selectedDist && selectedDist.neighborhoods.length > 0 ? (
                  <div className="space-y-1.5">
                    <select
                      value={
                        selectedDist.neighborhoods.includes(neighborhood) ? neighborhood : ''
                      }
                      onChange={(e) => setNeighborhood(e.target.value)}
                      className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                    >
                      <option value="">اختر من القائمة أو اكتب بالأسفل</option>
                      {selectedDist.neighborhoods.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={FIELD_LIMITS.neighborhoodMax}
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="أو اكتب اسم الحي بدقة..."
                      className="w-full h-10 px-3 bg-white border border-[#D9D3C5] text-sm"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.neighborhoodMax}
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="اكتب اسم الحي"
                    className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">اسم الشارع</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.streetMax}
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="مثال: شارع الأربعين أو الشارع العام"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#555D58] mb-1.5">وصف إضافي للموقع</label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.locationNotesMax}
                value={locationNotes}
                onChange={(e) => setLocationNotes(e.target.value)}
                placeholder="مثال: قريب من المسجد والمدارس، ثاني ناصية من الشارع الرئيسي"
                className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
              />
            </div>
          </section>

          {/* 3. Images (Firebase Storage up to 15) */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0D281D] pb-2 border-b border-[#F0ECE2]">
              3. صور العقار
            </h2>
            <PropertyImageUploader
              userId={firebaseUser.uid}
              propertyId={propertyId}
              items={imageItems}
              onChange={setImageItems}
              onError={(msg) => showToast(msg, 'error')}
            />
          </section>

          {/* 4. Advertiser & Protected Phone Details */}
          <section className="space-y-5">
            <h2 className="font-display text-xl font-bold text-[#0D281D] pb-2 border-b border-[#F0ECE2]">
              4. بيانات المعلن والتواصل المحمي
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">اسم المعلن / المكتب *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={FIELD_LIMITS.fullNameMax}
                  value={advertiserName}
                  onChange={(e) => setAdvertiserName(e.target.value)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">صفة المعلن *</label>
                <select
                  value={advertiserType}
                  onChange={(e) => setAdvertiserType(e.target.value as AdvertiserType)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  {(Object.keys(ADVERTISER_TYPE_LABELS) as AdvertiserType[]).map((k) => (
                    <option key={k} value={k}>
                      {ADVERTISER_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">
                  رقم الهاتف للتواصل المباشر * (محمي للمشتركين المميزين فقط)
                </label>
                <input
                  type="tel"
                  required
                  minLength={6}
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="96777XXXXXXX"
                  dir="ltr"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1.5">
                  رقم واتساب المعلن (اختياري)
                </label>
                <input
                  type="tel"
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={contactWhatsapp}
                  onChange={(e) => setContactWhatsapp(e.target.value)}
                  placeholder="96777XXXXXXX"
                  dir="ltr"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right"
                />
              </div>
            </div>
          </section>

          <div className="pt-4 border-t border-[#E4DFD4] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#555D58]">
              سيُعرض العقار للزوار فور الضغط على زر النشر دون انتظار موافقة مسبقة.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3.5 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] text-sm font-bold transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'جارٍ الحفظ والنشر...'
                : isEditing
                  ? 'حفظ التعديلات'
                  : 'نشر العقار فوراً'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
