import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastBanner } from './components/ToastBanner';
import { HomePage } from './pages/HomePage';
import { PropertiesCatalogPage } from './pages/PropertiesCatalogPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdvertiserDashboardPage } from './pages/AdvertiserDashboardPage';
import { PropertyFormPage } from './pages/PropertyFormPage';
import { PremiumDashboardPage } from './pages/PremiumDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  AboutPage,
  ContactPage,
  PrivacyPage,
  SubscriptionPolicyPage,
  TermsPage,
  ViolationsPolicyPage,
} from './pages/StaticPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1E2220]" dir="rtl">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />

                {/* Search & Separate Category Pages (Section 11) */}
                <Route path="/properties" element={<PropertiesCatalogPage preset="all" />} />
                <Route path="/properties/sale" element={<PropertiesCatalogPage preset="sale" />} />
                <Route path="/properties/rent" element={<PropertiesCatalogPage preset="rent" />} />
                <Route
                  path="/properties/houses-villas"
                  element={<PropertiesCatalogPage preset="houses-villas" />}
                />
                <Route
                  path="/properties/apartments"
                  element={<PropertiesCatalogPage preset="apartments" />}
                />
                <Route path="/properties/lands" element={<PropertiesCatalogPage preset="lands" />} />
                <Route path="/properties/shops" element={<PropertiesCatalogPage preset="shops" />} />
                <Route
                  path="/properties/offices"
                  element={<PropertiesCatalogPage preset="offices" />}
                />
                <Route
                  path="/properties/warehouses"
                  element={<PropertiesCatalogPage preset="warehouses" />}
                />

                {/* Direct Property Link & Details (Section 13) */}
                <Route path="/property/:id" element={<PropertyDetailPage />} />

                {/* Subscriptions & Auth */}
                <Route path="/subscriptions" element={<SubscriptionsPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                {/* Dashboards (Sections 14, 15, 16) */}
                <Route path="/dashboard/advertiser" element={<AdvertiserDashboardPage />} />
                <Route path="/dashboard/advertiser/add" element={<PropertyFormPage />} />
                <Route path="/dashboard/advertiser/edit/:id" element={<PropertyFormPage />} />
                <Route path="/dashboard/premium" element={<PremiumDashboardPage />} />
                <Route path="/dashboard/admin" element={<AdminDashboardPage />} />

                {/* Legal & Contact Pages (Section 19) */}
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/subscription-policy" element={<SubscriptionPolicyPage />} />
                <Route path="/violations-policy" element={<ViolationsPolicyPage />} />

                {/* Fallback */}
                <Route path="*" element={<HomePage />} />
              </Routes>
            </main>
            <Footer />
            <ToastBanner />
          </div>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
