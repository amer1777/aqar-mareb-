import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { buildAdminWhatsAppUrl, formatYemeniRial } from '../lib/utils';

interface WhatsAppSubscribeButtonProps {
  planType: 'advertiser' | 'premium';
  isRenewal?: boolean;
  className?: string;
  label?: string;
}

export function WhatsAppSubscribeButton({
  planType,
  isRenewal = false,
  className = '',
  label,
}: WhatsAppSubscribeButtonProps) {
  const { settings, userProfile, firebaseUser, isAdmin } = useApp();

  const planName = planType === 'advertiser' ? 'اشتراك المعلن' : 'اشتراك المستخدم المميز';
  const amount =
    planType === 'advertiser'
      ? settings.advertiserPriceYemeniRial
      : settings.premiumPriceYemeniRial;
  const days = settings.subscriptionDurationDays || 30;

  const userSummary = userProfile
    ? `الاسم: ${userProfile.fullName}\nالبريد الإلكتروني: ${userProfile.email}\nمعرّف الحساب: ${userProfile.uid}`
    : firebaseUser
      ? `البريد الإلكتروني: ${firebaseUser.email}\nمعرّف الحساب: ${firebaseUser.uid}`
      : 'لم يتم تسجيل الدخول بعد (سأقوم بإنشاء حساب وإرسال البريد الإلكتروني).';

  const message = [
    `السلام عليكم إدارة منصة ${settings.siteName || 'عقار مأرب'}،`,
    `أرغب في ${isRenewal ? 'تجديد' : 'تفعيل'} (${planName}) بقيمة ${formatYemeniRial(amount)} لمدة ${days} يوماً.`,
    userSummary,
    'أرجو تزويدي بتفاصيل الدفع المتاحة (بنك الشرق أو التحويل أو الإيداع) لتفعيل الاشتراك.',
  ].join('\n');

  const url = buildAdminWhatsAppUrl(settings.adminWhatsapp, message);
  const buttonLabel = label || (isRenewal ? 'تجديد الاشتراك عبر واتساب' : 'تواصل معنا للاشتراك');

  if (!url) {
    return (
      <div className="space-y-2">
        <div className="px-4 py-3 bg-[#F3EFE6] border border-[#E4DFD4] text-xs text-[#555D58] leading-relaxed">
          لم يقم مدير المنصة بضبط رقم واتساب الإدارة بعد.
          {isAdmin && (
            <>
              {' '}
              <Link to="/dashboard/admin?tab=settings" className="text-[#0D281D] font-semibold underline">
                إضافة رقم الواتساب الآن من إعدادات الإدارة
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${className}`}
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span>{buttonLabel}</span>
    </a>
  );
}
