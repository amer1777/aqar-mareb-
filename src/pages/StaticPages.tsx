import { Link } from 'react-router-dom';
import { Mail, MessageCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { buildAdminWhatsAppUrl, formatYemeniRial } from '../lib/utils';

function PolicyShell({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[#FAF8F3] pb-20">
      <div className="bg-[#0D281D] text-[#FAF8F3] py-14 border-b border-[#1F4E3A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-2">
          <p className="text-xs font-semibold text-[#C9A86A]">{kicker}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">{title}</h1>
        </div>
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-10">
        <div className="bg-white border border-[#E4DFD4] p-7 sm:p-10 space-y-6 text-sm sm:text-base text-[#363C38] leading-8">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { settings } = useApp();
  return (
    <PolicyShell kicker="تعرف على المنصة" title={`من نحن – ${settings.siteName || 'عقار مأرب'}`}>
      <p>
        <strong>عقار مأرب – Aqar Mareb</strong> هي منصة عقارية إلكترونية رائدة تنطلق من محافظة مأرب في الجمهورية اليمنية، صُممت وفق أعلى معايير الموثوقية والفخامة لتكون همزة الوصل المباشرة بين أصحاب العقارات والمكاتب العقارية من جهة، والباحثين والمستثمرين من جهة أخرى.
      </p>
      <h2 className="font-display text-2xl font-bold text-[#0D281D] pt-2">رؤيتنا وهدفنا</h2>
      <p>
        تسهيل عرض العقارات السكنية والتجارية والأراضي والوصول إليها بدقة وسرعة، وتمكين التواصل المباشر بين المعلن والباحث دون وسطاء غير ضروريين. تنطلق المنصة في محافظة مأرب مع بنية مرنة مهيأة للتوسع نحو محافظات الجوف وشبوة وبقية محافظات اليمن.
      </p>
      <h2 className="font-display text-2xl font-bold text-[#0D281D] pt-2">لماذا بدون عمولة؟</h2>
      <p>
        نؤمن بنموذج عمل شفاف وعادل: لا تتقاضى منصة عقار مأرب أي عمولة على صفقات البيع أو الإيجار، بل تعتمد حصراً على اشتراكات شهرية رمزية وواضحة للمعلنين والمستخدمين المميزين، بما يضمن جدية الإعلانات ويحفظ حقوق الجميع.
      </p>
    </PolicyShell>
  );
}

export function ContactPage() {
  const { settings, isAdmin } = useApp();
  const waUrl = buildAdminWhatsAppUrl(
    settings.adminWhatsapp,
    'السلام عليكم إدارة منصة عقار مأرب، أرغب بالتواصل معكم بخصوص المنصة.'
  );

  return (
    <PolicyShell kicker="تواصل مباشر مع الإدارة" title="اتصل بنا">
      <p>
        يسعد فريق إدارة <strong>{settings.siteName || 'عقار مأرب'}</strong> باستقبال استفساراتكم وطلبات تفعيل أو تجديد الاشتراكات، وملاحظاتكم لتطوير المنصة.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
        <div className="p-6 bg-[#FAF8F3] border border-[#E4DFD4] space-y-3">
          <div className="flex items-center gap-2 text-[#0D281D] font-bold">
            <MessageCircle className="w-5 h-5 text-[#B89352]" />
            <span>واتساب الإدارة الرسمي</span>
          </div>
          {waUrl ? (
            <>
              <p className="text-xs text-[#555D58]">
                القناة الرسمية لتفعيل الاشتراكات والدعم السريع.
              </p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D281D] text-[#FAF8F3] text-sm font-semibold hover:bg-[#143B2B]"
              >
                <MessageCircle className="w-4 h-4 text-[#C9A86A]" />
                <span>فتح محادثة واتساب الإدارة</span>
              </a>
            </>
          ) : (
            <p className="text-xs text-[#6B736E] leading-relaxed">
              لم يتم إضافة رقم واتساب الإدارة في الإعدادات بعد.
              {isAdmin && (
                <>
                  {' '}
                  <Link to="/dashboard/admin?tab=settings" className="text-[#0D281D] font-semibold underline">
                    إضافته الآن من لوحة الإدارة
                  </Link>
                </>
              )}
            </p>
          )}
        </div>

        <div className="p-6 bg-[#FAF8F3] border border-[#E4DFD4] space-y-3">
          <div className="flex items-center gap-2 text-[#0D281D] font-bold">
            <Mail className="w-5 h-5 text-[#B89352]" />
            <span>البريد الإلكتروني</span>
          </div>
          <p className="text-xs text-[#555D58]">للمراسلات الرسمية والشراكات والبلاغات.</p>
          <p className="font-mono text-sm text-[#0D281D]" dir="ltr">
            {settings.contactEmail || '—'}
          </p>
        </div>
      </div>
    </PolicyShell>
  );
}

export function TermsPage() {
  return (
    <PolicyShell kicker="الوثائق القانونية" title="الشروط والأحكام">
      <p>
        باستخدامك لمنصة <strong>عقار مأرب – Aqar Mareb</strong> فإنك توافق على الالتزام الكامل بهذه الشروط والأحكام:
      </p>
      <ul className="list-disc list-inside space-y-2.5">
        <li>تعمل المنصة كوسيط تقني لعرض الإعلانات العقارية ولا تتحمل مسؤولية التحقق الميداني من صكوك الملكية أو إتمام التعاقدات المالية بين الأطراف.</li>
        <li>يتحمل المعلن كامل المسؤولية القانونية والأخلاقية عن دقة بيانات العقار وصوره وأسعاره وصفته القانونية (مالك، وكيل، أو مكتب عقاري).</li>
        <li>يُمنع منعاً باتاً نشر إعلانات وهمية أو مكررة أو استخدام صور لا تعود للعقار المعروض.</li>
        <li>تحتفظ إدارة المنصة بحق إخفاء أو إيقاف أو حذف أي إعلان مخالف أو إيقاف حساب المعلن عند ثبوت المخالفة.</li>
        <li>لا تتقاضى المنصة أي عمولة على عمليات البيع أو الإيجار؛ مصدر الدخل الوحيد هو رسوم الاشتراكات المعلنة.</li>
      </ul>
    </PolicyShell>
  );
}

export function PrivacyPage() {
  return (
    <PolicyShell kicker="الوثائق القانونية" title="سياسة الخصوصية وحماية البيانات">
      <p>
        نلتزم في منصة <strong>عقار مأرب</strong> بحماية خصوصية بيانات المستخدمين والمعلنين بأعلى معايير الأمان التقني:
      </p>
      <ul className="list-disc list-inside space-y-2.5">
        <li>يتم عزل أرقام هواتف المعلنين في سجلات محمية على مستوى قواعد أمان قاعدة البيانات (Firestore Security Rules)، ولا تُكشف إلا للمستخدمين أصحاب اشتراك «المستخدم المميز» الفعال.</li>
        <li>تُستخدم بيانات الحساب (الاسم، البريد الإلكتروني، رقم الهاتف) حصراً لتشغيل الحساب وتفعيل الاشتراكات والتواصل الإداري عند الحاجة.</li>
        <li>لا نبيع أو نشارك بيانات المستخدمين مع أي جهات تسويقية خارجية.</li>
        <li>يحق للمستخدم تعديل بيانات ملفه الشخصي أو حذف إعلاناته في أي وقت من لوحة التحكم.</li>
      </ul>
    </PolicyShell>
  );
}

export function SubscriptionPolicyPage() {
  const { settings } = useApp();
  return (
    <PolicyShell kicker="الوثائق القانونية" title="سياسة الاشتراكات والتفعيل">
      <ul className="list-disc list-inside space-y-2.5">
        <li>
          <strong>اشتراك المعلن:</strong> {formatYemeniRial(settings.advertiserPriceYemeniRial)} لمدة{' '}
          {settings.subscriptionDurationDays} يوماً، يتيح النشر الفوري وإدارة العقارات ورفع حتى 15 صورة لكل إعلان.
        </li>
        <li>
          <strong>اشتراك المستخدم المميز:</strong> {formatYemeniRial(settings.premiumPriceYemeniRial)} لمدة{' '}
          {settings.subscriptionDurationDays} يوماً، يتيح كشف أرقام هواتف المعلنين وحفظ المفضلة والبحث والتنبيهات.
        </li>
        <li>
          لا توجد بوابات دفع إلكترونية داخل الموقع؛ يتم الاتفاق على وسيلة الدفع (مثل بنك الشرق أو التحويل أو الإيداع) مباشرة عبر واتساب الإدارة.
        </li>
        <li>
          يتم تفعيل الاشتراك يدوياً من قبل إدارة المنصة فور تأكيد استلام المبلغ، وتبدأ صلاحية الـ {settings.subscriptionDurationDays} يوماً من لحظة التفعيل.
        </li>
        <li>
          تنتهي صلاحية الاشتراك تلقائياً بانقضاء مدته، وتتوقف الصلاحيات المرتبطة به تلقائياً على مستوى قاعدة البيانات حتى التجديد.
        </li>
      </ul>
    </PolicyShell>
  );
}

export function ViolationsPolicyPage() {
  return (
    <PolicyShell kicker="الوثائق القانونية" title="سياسة الإعلانات المخالفة">
      <p>
        لحماية الباحثين والحفاظ على جودة وموثوقية سوق العقارات في مأرب، تُعد الحالات التالية مخالفات تستوجب الإخفاء أو الإيقاف الفوري:
      </p>
      <ul className="list-disc list-inside space-y-2.5">
        <li>عرض عقارات غير حقيقية أو بأسعار تضليلية لا تعكس السعر الفعلي.</li>
        <li>استخدام صور منسوخة من الإنترنت أو غير مطابقة للواقع الفعلي للعقار.</li>
        <li>إدراج أرقام هواتف داخل نص الوصف أو العنوان بغرض التحايل على نظام حماية الأرقام.</li>
        <li>الإبقاء على إعلان مباع أو مؤجر كعقار متاح لفترة طويلة رغم تنبيه المستخدمين.</li>
        <li>يمكن لأي مستخدم مسجل الإبلاغ عن أي إعلان مخالف عبر زر «إبلاغ» في صفحة تفاصيل العقار لتتولى الإدارة مراجعته واتخاذ الإجراء اللازم.</li>
      </ul>
    </PolicyShell>
  );
}
