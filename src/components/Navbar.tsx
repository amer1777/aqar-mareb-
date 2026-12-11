import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandLogo } from './BrandLogo';

const NAV_LINKS = [
  { to: '/properties', label: 'جميع العقارات' },
  { to: '/properties/sale', label: 'للبيع' },
  { to: '/properties/rent', label: 'للإيجار' },
  { to: '/properties/lands', label: 'الأراضي' },
  { to: '/subscriptions', label: 'الاشتراكات' },
];

export function Navbar() {
  const { firebaseUser, isAdmin, unreadNotificationsCount, logout } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const dashboardPath = isAdmin
    ? '/dashboard/admin'
    : '/dashboard/advertiser';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-md border-b border-[#E4DFD4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link to="/" className="shrink-0 focus-visible:outline-2" aria-label="عقار مأرب الصفحة الرئيسية">
          <BrandLogo />
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A524E]" aria-label="التنقل الرئيسي">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                isActive(item.to)
                  ? 'text-[#0D281D] border-[#B89352] font-semibold'
                  : 'border-transparent hover:text-[#0D281D] hover:border-[#E4DFD4]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Account Access & Primary CTA */}
        <div className="hidden lg:flex items-center gap-5 shrink-0">
          {firebaseUser ? (
            <>
              <Link
                to={dashboardPath}
                className="text-sm font-medium text-[#1E2220] hover:text-[#0D281D] whitespace-nowrap shrink-0 transition-colors"
              >
                {isAdmin ? 'لوحة الإدارة' : 'لوحة التحكم'}
                {unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}
              </Link>
              <Link
                to="/dashboard/advertiser/add"
                className="px-5 py-2.5 bg-[#0D281D] text-[#FAF8F3] text-sm font-medium hover:bg-[#143B2B] transition-colors whitespace-nowrap shrink-0"
              >
                نشر عقارك
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="text-sm font-medium text-[#1E2220] hover:text-[#0D281D] whitespace-nowrap shrink-0 transition-colors"
              >
                تسجيل الدخول
              </Link>
              <Link
                to="/auth?mode=register"
                className="text-sm font-medium text-[#555D58] hover:text-[#0D281D] whitespace-nowrap shrink-0 transition-colors"
              >
                إنشاء حساب
              </Link>
              <Link
                to="/dashboard/advertiser/add"
                className="px-5 py-2.5 bg-[#0D281D] text-[#FAF8F3] text-sm font-medium hover:bg-[#143B2B] transition-colors whitespace-nowrap shrink-0"
              >
                نشر عقارك
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden p-2.5 text-[#0D281D] hover:bg-[#F3EFE6] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E4DFD4] bg-[#FAF8F3] px-4 py-5 space-y-4">
          <nav className="flex flex-col space-y-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 px-3 text-sm font-medium text-[#1E2220] hover:bg-[#F3EFE6]"
            >
              الرئيسية
            </Link>
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`py-2.5 px-3 text-sm font-medium ${
                  isActive(item.to)
                    ? 'bg-[#0D281D] text-[#FAF8F3]'
                    : 'text-[#1E2220] hover:bg-[#F3EFE6]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#E4DFD4] flex flex-col gap-2.5">
            {firebaseUser ? (
              <>
                <Link
                  to="/dashboard/advertiser"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 text-sm font-medium text-[#0D281D] bg-[#F3EFE6] text-center"
                >
                  لوحة المعلن
                </Link>
                <Link
                  to="/dashboard/premium"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 text-sm font-medium text-[#0D281D] bg-[#F3EFE6] text-center"
                >
                  لوحة المستخدم المميز
                </Link>
                {isAdmin && (
                  <Link
                    to="/dashboard/admin"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-3 text-sm font-medium text-[#FAF8F3] bg-[#B89352] text-center"
                  >
                    لوحة الإدارة
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 text-sm font-medium text-[#4A524E] text-center"
                >
                  الملف الشخصي
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                  className="py-2.5 px-3 text-sm font-medium text-red-700 border border-red-200 text-center"
                >
                  تسجيل الخروج
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-4 text-sm font-medium text-[#0D281D] border border-[#0D281D] text-center"
                >
                  تسجيل الدخول
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-4 text-sm font-medium text-[#0D281D] bg-[#F3EFE6] text-center"
                >
                  إنشاء حساب
                </Link>
              </div>
            )}
            <Link
              to="/dashboard/advertiser/add"
              onClick={() => setMobileOpen(false)}
              className="py-3 px-4 text-sm font-medium bg-[#0D281D] text-[#FAF8F3] text-center"
            >
              نشر عقارك الآن
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
