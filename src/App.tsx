import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CartProvider } from './context/CartContext';
import { ChromeVisibilityProvider } from './context/ChromeVisibilityContext';
import { AiAssistantProvider } from './context/AiAssistantContext';
import { Header } from './components/Header';
import { NoticeMarqueeBar } from './components/NoticeMarqueeBar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { HomePage } from './pages/HomePage';

const ServicesCatalogPage = lazy(() =>
  import('./pages/ServicesCatalogPage').then((m) => ({ default: m.ServicesCatalogPage }))
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage }))
);
const PrivateServicesPage = lazy(() =>
  import('./pages/PrivateServicesPage').then((m) => ({ default: m.PrivateServicesPage }))
);
const NewsPage = lazy(() =>
  import('./pages/NewsPage').then((m) => ({ default: m.NewsPage }))
);
const OfficeDirectoryPage = lazy(() =>
  import('./pages/OfficeDirectoryPage').then((m) => ({ default: m.OfficeDirectoryPage }))
);
const DocumentServicesPage = lazy(() =>
  import('./pages/DocumentServicesPage').then((m) => ({ default: m.DocumentServicesPage }))
);
const RequestServicePage = lazy(() =>
  import('./pages/RequestServicePage').then((m) => ({ default: m.RequestServicePage }))
);
const TrackRequestPage = lazy(() =>
  import('./pages/TrackRequestPage').then((m) => ({ default: m.TrackRequestPage }))
);
const ReportsPortalPage = lazy(() =>
  import('./pages/ReportsPortalPage').then((m) => ({ default: m.ReportsPortalPage }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoAndLegalPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/InfoAndLegalPages').then((m) => ({ default: m.ContactPage }))
);
const FaqHelpPage = lazy(() =>
  import('./pages/InfoAndLegalPages').then((m) => ({ default: m.FaqHelpPage }))
);
const LegalPolicyPage = lazy(() =>
  import('./pages/InfoAndLegalPages').then((m) => ({ default: m.LegalPolicyPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/InfoAndLegalPages').then((m) => ({ default: m.NotFoundPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.AuthPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const ToolsConverterPage = lazy(() =>
  import('./pages/ToolsConverterPage').then((m) => ({ default: m.ToolsConverterPage }))
);
const MentorsCommunityPage = lazy(() =>
  import('./pages/MentorsCommunityPage').then((m) => ({ default: m.MentorsCommunityPage }))
);
const PartnerRegisterPage = lazy(() =>
  import('./pages/PartnerRegisterPage').then((m) => ({ default: m.PartnerRegisterPage }))
);
const ShopStorePage = lazy(() =>
  import('./pages/ShopStorePage').then((m) => ({ default: m.ShopStorePage }))
);
const BusinessNearMePage = lazy(() =>
  import('./pages/BusinessNearMePage').then((m) => ({ default: m.BusinessNearMePage }))
);
const BusinessRegistrationPage = lazy(() =>
  import('./pages/BusinessRegistrationPage').then((m) => ({ default: m.BusinessRegistrationPage }))
);
const MobileAppPage = lazy(() =>
  import('./pages/MobileAppPage').then((m) => ({ default: m.MobileAppPage }))
);
const UpdateAccountDetailsPage = lazy(() =>
  import('./pages/UpdateAccountDetailsPage').then((m) => ({ default: m.UpdateAccountDetailsPage }))
);
const MessagesInboxPage = lazy(() =>
  import('./pages/MessagesInboxPage').then((m) => ({ default: m.MessagesInboxPage }))
);
const ServiceBookingsPortalPage = lazy(() =>
  import('./pages/ServiceBookingsPortalPage').then((m) => ({ default: m.ServiceBookingsPortalPage }))
);
const ServiceRegistrationPage = lazy(() =>
  import('./pages/ServiceRegistrationPage').then((m) => ({ default: m.ServiceRegistrationPage }))
);

function PageLoader() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center px-4 py-12">
      <div className="w-8 h-8 rounded-full border-3 border-[#1877F2]/25 border-t-[#1877F2] animate-spin" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const ROUTER_BASENAME = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/';

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <DataProvider>
            <CartProvider>
              <BrowserRouter basename={ROUTER_BASENAME === '/' ? undefined : ROUTER_BASENAME}>
                <ChromeVisibilityProvider>
                  <AiAssistantProvider>
                    <ScrollToTop />
                    <div className="min-h-screen flex flex-col bg-[#F0F2F5] text-[#050505] pb-[62px] lg:pb-0">
                      <Header />
                      <main className="flex-1 pt-16">
                        <NoticeMarqueeBar />
                        <Suspense fallback={<PageLoader />}>
                        <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/mobile-app" element={<MobileAppPage />} />
                    <Route path="/download-app" element={<MobileAppPage />} />
                    <Route path="/shop" element={<ShopStorePage />} />
                    <Route path="/shop/category/:categorySlug" element={<ShopStorePage />} />
                    <Route path="/shop/product/:productSlug" element={<ShopStorePage />} />
                    <Route path="/business-near-me" element={<BusinessNearMePage />} />
                    <Route path="/business-near-me/register" element={<BusinessRegistrationPage />} />
                    <Route path="/business-near-me/category/:categorySlug" element={<BusinessNearMePage />} />
                    <Route path="/business-near-me/:slug" element={<BusinessNearMePage />} />
                    <Route path="/services" element={<ServicesCatalogPage />} />
                  <Route path="/services/:slug" element={<ServiceDetailPage />} />
                  <Route
                    path="/government-services"
                    element={
                      <ServicesCatalogPage
                        pageTitleEn="Government Service Directory"
                        pageTitleNe="सरकारी सेवा निर्देशिका"
                        pageSubtitleEn="Verified procedures, eligibility, required documents, and official portals across all 10 Nepal government service sectors."
                        pageSubtitleNe="नेपालका १० वटै सरकारी सेवा क्षेत्रका प्रमाणित प्रक्रिया, योग्यता, आवश्यक कागजात र आधिकारिक पोर्टलहरू।"
                      />
                    }
                  />
                  <Route path="/private-services" element={<PrivateServicesPage />} />
                  <Route path="/private-services/:slug" element={<PrivateServicesPage />} />
                  <Route path="/education" element={<Navigate to="/services" replace />} />
                  <Route path="/employment" element={<Navigate to="/services" replace />} />
                  <Route
                    path="/business-tax"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="business-tax"
                        pageTitleEn="Business, Company & Tax Services"
                        pageTitleNe="व्यवसाय, कम्पनी दर्ता तथा कर सेवा"
                        pageSubtitleEn="PAN, VAT, tax clearance, OCR company registration, EXIM code, and e-GP guidance."
                        pageSubtitleNe="प्यान, भ्याट, कर चुक्ता, कम्पनी दर्ता, एक्जिम कोड र ई-जीपी (e-GP) मार्गदर्शन।"
                      />
                    }
                  />
                  <Route
                    path="/health"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="health-social"
                        pageTitleEn="Health & Social Security Services"
                        pageTitleNe="स्वास्थ्य तथा सामाजिक सुरक्षा सेवा"
                        pageSubtitleEn="National Health Insurance Board, public hospitals, senior citizen, and disability ID guidance."
                        pageSubtitleNe="स्वास्थ्य बीमा बोर्ड, सरकारी अस्पताल, ज्येष्ठ नागरिक तथा अपाङ्गता परिचयपत्र मार्गदर्शन।"
                      />
                    }
                  />
                  <Route
                    path="/agriculture"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="agriculture-livestock"
                        pageTitleEn="Agriculture & Livestock Services"
                        pageTitleNe="कृषि तथा पशुपालन सेवा"
                        pageSubtitleEn="Farmer registration, subsidies, seeds & fertilizer programmes, and crop/livestock insurance."
                        pageSubtitleNe="किसान सूचीकरण, कृषि अनुदान, बीउ/मल कार्यक्रम तथा कृषि बीमा।"
                      />
                    }
                  />
                  <Route
                    path="/legal-services"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="legal-services"
                        pageTitleEn="Legal Guidance & Applications"
                        pageTitleNe="कानुनी मार्गदर्शन तथा निवेदन सेवा"
                        pageSubtitleEn="Petition formats, relationship & residence verifications, and documentation assistance."
                        pageSubtitleNe="औपचारिक निवेदन, नाता प्रमाणित, बसोबास सिफारिस र कागजात सहायता।"
                      />
                    }
                  />
                  <Route
                    path="/land-property"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="land-property"
                        pageTitleEn="Land, Survey & Property Services"
                        pageTitleNe="भूमि, नापी तथा सम्पत्ति सेवा"
                        pageSubtitleEn="Lalpurja records, Mero Kitta survey maps, land tax, and building permit guidance."
                        pageSubtitleNe="लालपुर्जा अभिलेख, मेरो कित्ता नक्सा, मालपोत कर र घर नक्सा मार्गदर्शन।"
                      />
                    }
                  />
                  <Route
                    path="/transport"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="transport"
                        pageTitleEn="Transport & Driving Licence Services"
                        pageTitleNe="यातायात तथा सवारी चालक अनुमतिपत्र सेवा"
                        pageSubtitleEn="Driving licence application, renewal, category addition, bluebook renewal, and vehicle tax."
                        pageSubtitleNe="ड्राइभिङ लाइसेन्स आवेदन, नवीकरण, वर्ग थप, ब्लुबुक नवीकरण र सवारी कर।"
                      />
                    }
                  />
                  <Route
                    path="/foreign-employment"
                    element={
                      <ServicesCatalogPage
                        presetCategorySlug="foreign-employment"
                        pageTitleEn="Foreign Employment & Study NOC"
                        pageTitleNe="वैदेशिक रोजगार तथा अध्ययन एनओसी"
                        pageSubtitleEn="Labour permit (FEIMS), foreign study NOC, pre-departure orientation, and police clearance."
                        pageSubtitleNe="श्रम स्वीकृति (FEIMS), वैदेशिक अध्ययन एनओसी, अभिमुखीकरण र पुलिस रिपोर्ट।"
                      />
                    }
                  />
                  <Route path="/office-directory" element={<OfficeDirectoryPage initialView="offices" />} />
                  <Route path="/office-directory/:slug" element={<OfficeDirectoryPage initialView="offices" />} />
                  <Route path="/provinces" element={<OfficeDirectoryPage initialView="provinces" />} />
                  <Route path="/districts" element={<OfficeDirectoryPage initialView="districts" />} />
                  <Route path="/municipalities" element={<OfficeDirectoryPage initialView="municipalities" />} />
                  <Route path="/partners" element={<MentorsCommunityPage />} />
                  <Route path="/partners/register" element={<PartnerRegisterPage />} />
                  <Route path="/partners/:uid" element={<MentorsCommunityPage />} />
                  <Route path="/mentors" element={<MentorsCommunityPage />} />
                  <Route path="/mentors/register" element={<PartnerRegisterPage />} />
                  <Route path="/mentors/:uid" element={<MentorsCommunityPage />} />
                  <Route path="/reports" element={<ReportsPortalPage />} />
                  <Route path="/news" element={<NewsPage />} />
                  <Route path="/news/:slug" element={<NewsPage />} />
                  <Route path="/document-services" element={<DocumentServicesPage />} />
                  <Route path="/request-service" element={<RequestServicePage />} />
                  <Route path="/track-request" element={<TrackRequestPage />} />
                  <Route path="/help" element={<FaqHelpPage mode="help" />} />
                  <Route path="/faq" element={<FaqHelpPage mode="faq" />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />
                  <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
                  <Route path="/update-account" element={<UpdateAccountDetailsPage />} />
                  <Route path="/book-services" element={<ServiceBookingsPortalPage />} />
                  <Route path="/bookings" element={<ServiceBookingsPortalPage />} />
                  <Route path="/bookings/register" element={<ServiceRegistrationPage />} />
                  <Route path="/service-booking" element={<ServiceBookingsPortalPage />} />
                  <Route path="/service-booking/register" element={<ServiceRegistrationPage />} />
                  <Route path="/flights" element={<ServiceBookingsPortalPage />} />
                  <Route path="/transport-booking" element={<ServiceBookingsPortalPage initialCategory="scorpio-jeep-rental" />} />
                  <Route path="/digital-marketing" element={<ServiceBookingsPortalPage />} />
                  <Route path="/education-abroad" element={<ServiceBookingsPortalPage />} />
                  <Route path="/gov-billing" element={<ServiceBookingsPortalPage />} />
                  <Route path="/tools" element={<ToolsConverterPage />} />
                  <Route path="/converters" element={<ToolsConverterPage />} />
                  <Route path="/date-converter" element={<ToolsConverterPage />} />
                  <Route path="/dashboard" element={<CustomerDashboardPage section="overview" />} />
                  <Route path="/dashboard/profile" element={<CustomerDashboardPage section="profile" />} />
                  <Route path="/dashboard/requests" element={<CustomerDashboardPage section="bookings" />} />
                  <Route path="/dashboard/bookings" element={<CustomerDashboardPage section="bookings" />} />
                  <Route path="/dashboard/orders" element={<CustomerDashboardPage section="orders" />} />
                  <Route path="/dashboard/business" element={<CustomerDashboardPage section="business" />} />
                  <Route path="/dashboard/partners" element={<CustomerDashboardPage section="mentors" />} />
                  <Route path="/dashboard/mentors" element={<CustomerDashboardPage section="mentors" />} />
                  <Route path="/dashboard/documents" element={<CustomerDashboardPage section="documents" />} />
                  <Route path="/dashboard/wallet" element={<CustomerDashboardPage section="documents" />} />
                  <Route path="/dashboard/notifications" element={<CustomerDashboardPage section="notifications" />} />
                  <Route path="/admin" element={<AdminDashboardPage section="overview" />} />
                  <Route path="/admin/users" element={<AdminDashboardPage section="users" />} />
                  <Route path="/admin/services" element={<AdminDashboardPage section="services" />} />
                  <Route path="/admin/bookings" element={<AdminDashboardPage section="bookings" />} />
                  <Route path="/admin/shop" element={<AdminDashboardPage section="shop" />} />
                  <Route path="/admin/business-near-me" element={<AdminDashboardPage section="business_near_me" />} />
                  <Route path="/admin/offices" element={<AdminDashboardPage section="offices" />} />
                  <Route path="/admin/requests" element={<AdminDashboardPage section="requests" />} />
                  <Route path="/admin/reports" element={<AdminDashboardPage section="reports" />} />
                  <Route path="/admin/news" element={<AdminDashboardPage section="news" />} />
                  <Route path="/messages" element={<MessagesInboxPage />} />
                  <Route path="/admin/community" element={<AdminDashboardPage section="community" />} />
                  <Route path="/admin/batches" element={<AdminDashboardPage section="batches" />} />
                  <Route path="/admin/messages" element={<AdminDashboardPage section="messages" />} />
                  <Route path="/admin/partners" element={<AdminDashboardPage section="community" />} />
                  <Route path="/admin/mentors" element={<AdminDashboardPage section="community" />} />
                  <Route path="/admin/database" element={<AdminDashboardPage section="database" />} />
                  <Route path="/admin/settings" element={<AdminDashboardPage section="settings" />} />
                  <Route path="/privacy-policy" element={<LegalPolicyPage policy="privacy" />} />
                  <Route path="/terms" element={<LegalPolicyPage policy="terms" />} />
                  <Route path="/disclaimer" element={<LegalPolicyPage policy="disclaimer" />} />
                  <Route path="/refund-policy" element={<LegalPolicyPage policy="refund" />} />
                  <Route path="/security" element={<LegalPolicyPage policy="security" />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
                </Suspense>
              </main>
              <Footer />
              <MobileBottomNav />
              <CartDrawer />
              <AiAssistantWidget />
              <OfflineIndicator />
            </div>
                  </AiAssistantProvider>
                </ChromeVisibilityProvider>
          </BrowserRouter>
        </CartProvider>
      </DataProvider>
    </AuthProvider>
    </LanguageProvider>
    </ErrorBoundary>
  );
}
