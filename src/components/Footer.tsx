import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { buildAdminWhatsAppUrl } from '../lib/utils';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { settings } = useApp();
  const whatsappUrl = buildAdminWhatsAppUrl(
    settings.adminWhatsapp,
    'السلام عليكم، أرغب بالتواصل مع إدارة منصة عقار مأرب.'
  );

  return (
    <footer className="bg-[#0D281D] text-[#FAF8F3] border-t border-[#1F4E3A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <BrandLogo inverted />
            <p className="text-sm text-[#D6D3C8] leading-relaxed">
              {settings.siteTagline ||
                'منصة عقارية متكاملة تبدأ في محافظة مأرب وتتيح التواصل المباشر بين الملاك والمكاتب والباحثين عن العقارات دون أي عمولة بيع أو إيجار.'}
            </p>
            <p className="text-xs text-[#C9A86A]">
              مأرب · الجوف · شبوة · الجمهورية اليمنية
            </p>
          </div>

          {/* Categories Column */}
          <div>
            <h3 className="font-display text-lg font-bold text-[#FAF8F3] mb-4">أقسام العقارات</h3>
            <ul className="space-y-2.5 text-sm text-[#D6D3C8]">
              <li><Link to="/properties" className="hover:text-[#C9A86A] transition-colors">جميع العقارات</Link></li>
              <li><Link to="/properties/sale" className="hover:text-[#C9A86A] transition-colors">عقارات للبيع</Link></li>
              <li><Link to="/properties/rent" className="hover:text-[#C9A86A] transition-colors">عقارات للإيجار</Link></li>
              <li><Link to="/properties/houses-villas" className="hover:text-[#C9A86A] transition-colors">المنازل والفلل</Link></li>
              <li><Link to="/properties/apartments" className="hover:text-[#C9A86A] transition-colors">الشقق السكنية</Link></li>
              <li><Link to="/properties/lands" className="hover:text-[#C9A86A] transition-colors">الأراضي والمخططات</Link></li>
              <li><Link to="/properties/shops" className="hover:text-[#C9A86A] transition-colors">المحلات التجارية</Link></li>
              <li><Link to="/properties/offices" className="hover:text-[#C9A86A] transition-colors">المكاتب والمستودعات</Link></li>
            </ul>
          </div>

          {/* Platform & Legal Column */}
          <div>
            <h3 className="font-display text-lg font-bold text-[#FAF8F3] mb-4">المنصة والسياسات</h3>
            <ul className="space-y-2.5 text-sm text-[#D6D3C8]">
              <li><Link to="/subscriptions" className="hover:text-[#C9A86A] transition-colors">باقات الاشتراكات</Link></li>
              <li><Link to="/about" className="hover:text-[#C9A86A] transition-colors">من نحن</Link></li>
              <li><Link to="/contact" className="hover:text-[#C9A86A] transition-colors">اتصل بنا</Link></li>
              <li><Link to="/terms" className="hover:text-[#C9A86A] transition-colors">الشروط والأحكام</Link></li>
              <li><Link to="/privacy" className="hover:text-[#C9A86A] transition-colors">سياسة الخصوصية</Link></li>
              <li><Link to="/subscription-policy" className="hover:text-[#C9A86A] transition-colors">سياسة الاشتراكات</Link></li>
              <li><Link to="/violations-policy" className="hover:text-[#C9A86A] transition-colors">سياسة الإعلانات المخالفة</Link></li>
            </ul>
          </div>

          {/* Direct Admin Contact */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-[#FAF8F3] mb-4">التواصل مع الإدارة</h3>
            <p className="text-sm text-[#D6D3C8] leading-relaxed">
              تفعيل وتجديد اشتراكات المعلنين والمستخدمين المميزين يتم بالتنسيق المباشر مع إدارة المنصة عبر واتساب.
            </p>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#B89352] text-[#0D281D] text-sm font-semibold hover:bg-[#C9A86A] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>تواصل عبر واتساب الإدارة</span>
              </a>
            ) : (
              <p className="text-xs text-[#C9A86A] leading-relaxed border border-[#1F4E3A] p-3">
                لم يتم ضبط رقم واتساب الإدارة بعد. يمكن للمدير إضافته من لوحة الإدارة &gt; إعدادات المنصة.
              </p>
            )}
            {settings.contactEmail && (
              <p className="text-xs text-[#B6B9B4] font-mono" dir="ltr">
                {settings.contactEmail}
              </p>
            )}
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#1F4E3A] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B6B9B4]">
          <p>© {new Date().getFullYear()} {settings.siteName || 'عقار مأرب'} – Aqar Mareb. جميع الحقوق محفوظة.</p>
          <p>بدون عمولة بيع أو إيجار · منصة اشتراكات مباشرة</p>
        </div>
      </div>
    </footer>
  );
}
