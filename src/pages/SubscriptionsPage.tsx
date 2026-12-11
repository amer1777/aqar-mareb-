import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatYemeniRial } from '../lib/utils';
import { WhatsAppSubscribeButton } from '../components/WhatsAppSubscribeButton';

export function SubscriptionsPage() {
  const { settings, firebaseUser } = useApp();
  const [selectedPlan, setSelectedPlan] = useState<'advertiser' | 'premium'>('advertiser');

  const plans = {
    advertiser: {
      title: 'اشتراك المعلن',
      audience: 'لملاك العقارات والمعلنين نيابة عن الملاك والمكاتب العقارية',
      price: settings.advertiserPriceYemeniRial,
      days: settings.subscriptionDurationDays,
      features: [
        'إضافة العقارات ونشرها فوراً للزوار دون انتظار موافقة مسبقة',
        'رفع حتى 15 صورة عالية الدقة لكل إعلان مع إعادة الترتيب والضغط التلقائي',
        'تعديل وحذف الإعلانات وتغيير حالة العقار (متاح، مباع، مؤجر)',
        'لوحة تحكم كاملة لمتابعة عدد المشاهدات وتاريخ انتهاء الاشتراك',
        'صفر عمولة للمنصة على أي صفقة بيع أو إيجار',
      ],
    },
    premium: {
      title: 'اشتراك المستخدم المميز',
      audience: 'للباحثين الجادين والمشترين والمستثمرين في محافظة مأرب',
      price: settings.premiumPriceYemeniRial,
      days: settings.subscriptionDurationDays,
      features: [
        'مشاهدة أرقام الهواتف وواتساب المعلنين المحمية بالكامل',
        'التواصل المباشر مع أصحاب العقارات والمكاتب دون وساطة',
        'حفظ العقارات في قائمة المفضلة للرجوع إليها في أي وقت',
        'حفظ عمليات البحث وتفعيل تنبيهات العقارات الجديدة',
        'الاطلاع على سجل العقارات التي تمت مشاهدتها وإدارة الاشتراك',
      ],
    },
  };

  const activePlan = plans[selectedPlan];

  return (
    <div className="bg-[#FAF8F3] pb-20">
      <div className="bg-[#0D281D] text-[#FAF8F3] py-16 border-b border-[#1F4E3A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <p className="text-xs font-semibold text-[#C9A86A]">الاشتراكات وطريقة التفعيل</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold">
            اشتراكات مباشرة بدون عمولات
          </h1>
          <p className="text-sm sm:text-base text-[#D6D3C8] leading-relaxed max-w-2xl mx-auto">
            تعتمد منصة عقار مأرب على نظام اشتراكات شهري واضح، ويتم الاتفاق على وسيلة الدفع وتفعيل الاشتراك يدوياً عبر إدارة المنصة بكل موثوقية وشفافية.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-8 space-y-12">
        {/* Step 1: Select Plan Interactive Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => setSelectedPlan('advertiser')}
            className={`text-right p-7 border transition-colors ${
              selectedPlan === 'advertiser'
                ? 'bg-white border-[#B89352] shadow-md'
                : 'bg-[#F3EFE6] border-[#E4DFD4] hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#8E6F36]">الباقة الأولى</span>
              <Sparkles className="w-5 h-5 text-[#B89352]" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0D281D] mb-1">
              {plans.advertiser.title}
            </h2>
            <p className="text-xs text-[#555D58] mb-5">{plans.advertiser.audience}</p>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
                {formatYemeniRial(plans.advertiser.price)}
              </span>
              <span className="text-xs text-[#555D58]">لمدة {plans.advertiser.days} يوماً</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('premium')}
            className={`text-right p-7 border transition-colors ${
              selectedPlan === 'premium'
                ? 'bg-white border-[#B89352] shadow-md'
                : 'bg-[#F3EFE6] border-[#E4DFD4] hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#8E6F36]">الباقة الثانية</span>
              <ShieldCheck className="w-5 h-5 text-[#B89352]" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0D281D] mb-1">
              {plans.premium.title}
            </h2>
            <p className="text-xs text-[#555D58] mb-5">{plans.premium.audience}</p>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
                {formatYemeniRial(plans.premium.price)}
              </span>
              <span className="text-xs text-[#555D58]">لمدة {plans.premium.days} يوماً</span>
            </div>
          </button>
        </div>

        {/* Step 2: Selected Plan Summary & Direct Admin WhatsApp Action */}
        <div className="bg-white border border-[#E4DFD4] p-8 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#F0ECE2]">
            <div>
              <p className="text-xs font-semibold text-[#8E6F36] mb-1">الباقة المختارة</p>
              <h3 className="font-display text-3xl font-bold text-[#0D281D]">{activePlan.title}</h3>
              <p className="text-sm text-[#555D58] mt-1">{activePlan.audience}</p>
            </div>
            <div className="bg-[#FAF8F3] border border-[#E4DFD4] px-6 py-4 text-center shrink-0">
              <p className="text-xs text-[#555D58] mb-1">قيمة الاشتراك</p>
              <p className="font-display text-3xl font-bold text-[#0D281D] tabular-nums">
                {formatYemeniRial(activePlan.price)}
              </p>
              <p className="text-xs text-[#8E6F36] font-medium mt-0.5">
                المدة: {activePlan.days} يوماً من وقت التفعيل
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-[#0D281D]">مزايا الباقة:</h4>
              <ul className="space-y-3 text-sm text-[#1E2220]">
                {activePlan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#B89352] shrink-0 mt-1" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FAF8F3] border border-[#E4DFD4] p-6 space-y-4">
              <h4 className="font-semibold text-sm text-[#0D281D]">خطوات تفعيل الاشتراك:</h4>
              <ol className="space-y-2.5 text-xs sm:text-sm text-[#4A524E] list-decimal list-inside leading-relaxed">
                <li>أنشئ حسابك في المنصة أو سجّل الدخول أولاً.</li>
                <li>اضغط على زر «تواصل معنا للاشتراك» بالأسفل لفتح واتساب الإدارة مباشرة.</li>
                <li>اتفق مع الإدارة على وسيلة الدفع المناسبة (بنك الشرق، التحويل، الإيداع، أو أي وسيلة متفق عليها خارج الموقع).</li>
                <li>بعد تأكيد وصول المبلغ، يقوم مدير المنصة بتفعيل اشتراكك فوراً لمدة {activePlan.days} يوماً ويصلك إشعار داخل الموقع.</li>
              </ol>

              <div className="pt-3 space-y-3">
                {!firebaseUser && (
                  <Link
                    to="/auth?mode=register"
                    className="block w-full py-2.5 px-4 border border-[#0D281D] text-[#0D281D] text-center text-sm font-semibold hover:bg-white transition-colors"
                  >
                    إنشاء حساب أولاً (اختياري قبل التواصل)
                  </Link>
                )}
                <WhatsAppSubscribeButton
                  planType={selectedPlan}
                  className="w-full bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
