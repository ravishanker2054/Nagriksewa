import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CartProvider } from './context/CartContext';
import { Header } from './components/Header';
import { NoticeMarqueeBar } from './components/NoticeMarqueeBar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { HomePage } from './pages/HomePage';
import { ServicesCatalogPage } from './pages/ServicesCatalogPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { PrivateServicesPage } from './pages/PrivateServicesPage';
import { EducationPortalPage } from './pages/EducationPortalPage';
import { VacanciesPage } from './pages/VacanciesPage';
import { NewsPage } from './pages/NewsPage';
import { OfficeDirectoryPage } from './pages/OfficeDirectoryPage';
import { DocumentServicesPage } from './pages/DocumentServicesPage';
import { RequestServicePage } from './pages/RequestServicePage';
import { TrackRequestPage } from './pages/TrackRequestPage';
import { ReportsPortalPage } from './pages/ReportsPortalPage';
import {
  AboutPage,
  ContactPage,
  FaqHelpPage,
  LegalPolicyPage,
  NotFoundPage,
} from './pages/InfoAndLegalPages';
import { AuthPage } from './pages/AuthPages';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ToolsConverterPage } from './pages/ToolsConverterPage';
import { MentorsCommunityPage } from './pages/MentorsCommunityPage';
import { ServiceBookingsPortalPage } from './pages/ServiceBookingsPortalPage';
import { ShopStorePage } from './pages/ShopStorePage';
import { EducationCoursesPage } from './pages/EducationCoursesPage';
import { Wecare4lovePage } from './pages/Wecare4lovePage';
import { BusinessNearMePage } from './pages/BusinessNearMePage';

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
    <LanguageProvider>
      <AuthProvider>
        <DataProvider>
          <CartProvider>
            <BrowserRouter basename={ROUTER_BASENAME === '/' ? undefined : ROUTER_BASENAME}>
              <ScrollToTop />
              <div className="min-h-screen flex flex-col bg-[#F5F8FC] text-[#102A43]">
                <Header />
                <main className="flex-1">
                  <NoticeMarqueeBar />
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/wecare4love" element={<Wecare4lovePage />} />
                    <Route path="/courses" element={<EducationCoursesPage />} />
                    <Route path="/courses/category/:categorySlug" element={<EducationCoursesPage />} />
                    <Route path="/courses/course/:courseSlug" element={<EducationCoursesPage />} />
                    <Route path="/shop" element={<ShopStorePage />} />
                    <Route path="/shop/category/:categorySlug" element={<ShopStorePage />} />
                    <Route path="/shop/product/:productSlug" element={<ShopStorePage />} />
                    <Route path="/business-near-me" element={<BusinessNearMePage />} />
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
                  <Route path="/education" element={<EducationPortalPage />} />
                  <Route path="/employment" element={<VacanciesPage />} />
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
                  <Route path="/partners/:uid" element={<MentorsCommunityPage />} />
                  <Route path="/mentors" element={<MentorsCommunityPage />} />
                  <Route path="/mentors/:uid" element={<MentorsCommunityPage />} />
                  <Route path="/reports" element={<ReportsPortalPage />} />
                  <Route path="/news" element={<NewsPage />} />
                  <Route path="/news/:slug" element={<NewsPage />} />
                  <Route path="/vacancies" element={<VacanciesPage />} />
                  <Route path="/vacancies/:slug" element={<VacanciesPage />} />
                  <Route path="/document-services" element={<DocumentServicesPage />} />
                  <Route path="/request-service" element={<RequestServicePage />} />
                  <Route path="/track-request" element={<TrackRequestPage />} />
                  <Route path="/help" element={<FaqHelpPage mode="help" />} />
                  <Route path="/faq" element={<FaqHelpPage mode="faq" />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />
                  <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
                  <Route path="/book-services" element={<ServiceBookingsPortalPage />} />
                  <Route path="/flights" element={<ServiceBookingsPortalPage initialDivision="flight" />} />
                  <Route path="/transport-booking" element={<ServiceBookingsPortalPage initialDivision="transport_ev" />} />
                  <Route path="/digital-marketing" element={<ServiceBookingsPortalPage initialDivision="marketing" />} />
                  <Route path="/education-abroad" element={<ServiceBookingsPortalPage initialDivision="education" />} />
                  <Route path="/gov-billing" element={<ServiceBookingsPortalPage initialDivision="gov_billing" />} />
                  <Route path="/tools" element={<ToolsConverterPage />} />
                  <Route path="/converters" element={<ToolsConverterPage />} />
                  <Route path="/date-converter" element={<ToolsConverterPage />} />
                  <Route path="/dashboard" element={<CustomerDashboardPage section="overview" />} />
                  <Route path="/dashboard/profile" element={<CustomerDashboardPage section="profile" />} />
                  <Route path="/dashboard/requests" element={<CustomerDashboardPage section="bookings" />} />
                  <Route path="/dashboard/bookings" element={<CustomerDashboardPage section="bookings" />} />
                  <Route path="/dashboard/courses" element={<CustomerDashboardPage section="courses" />} />
                  <Route path="/dashboard/orders" element={<CustomerDashboardPage section="orders" />} />
                  <Route path="/dashboard/business" element={<CustomerDashboardPage section="business" />} />
                  <Route path="/dashboard/wecare" element={<CustomerDashboardPage section="wecare" />} />
                  <Route path="/dashboard/partners" element={<CustomerDashboardPage section="mentors" />} />
                  <Route path="/dashboard/mentors" element={<CustomerDashboardPage section="mentors" />} />
                  <Route path="/dashboard/vacancies" element={<CustomerDashboardPage section="vacancies" />} />
                  <Route path="/dashboard/documents" element={<CustomerDashboardPage section="documents" />} />
                  <Route path="/dashboard/wallet" element={<CustomerDashboardPage section="documents" />} />
                  <Route path="/dashboard/notifications" element={<CustomerDashboardPage section="notifications" />} />
                  <Route path="/admin" element={<AdminDashboardPage section="overview" />} />
                  <Route path="/admin/users" element={<AdminDashboardPage section="users" />} />
                  <Route path="/admin/services" element={<AdminDashboardPage section="services" />} />
                  <Route path="/admin/bookings" element={<AdminDashboardPage section="bookings" />} />
                  <Route path="/admin/academy" element={<AdminDashboardPage section="academy" />} />
                  <Route path="/admin/shop" element={<AdminDashboardPage section="shop" />} />
                  <Route path="/admin/business-near-me" element={<AdminDashboardPage section="business_near_me" />} />
                  <Route path="/admin/wecare" element={<AdminDashboardPage section="wecare" />} />
                  <Route path="/admin/offices" element={<AdminDashboardPage section="offices" />} />
                  <Route path="/admin/requests" element={<AdminDashboardPage section="requests" />} />
                  <Route path="/admin/reports" element={<AdminDashboardPage section="reports" />} />
                  <Route path="/admin/news" element={<AdminDashboardPage section="news" />} />
                  <Route path="/admin/community" element={<AdminDashboardPage section="community" />} />
                  <Route path="/admin/partners" element={<AdminDashboardPage section="community" />} />
                  <Route path="/admin/mentors" element={<AdminDashboardPage section="community" />} />
                  <Route path="/admin/vacancies" element={<AdminDashboardPage section="vacancies" />} />
                  <Route path="/admin/database" element={<AdminDashboardPage section="database" />} />
                  <Route path="/admin/settings" element={<AdminDashboardPage section="settings" />} />
                  <Route path="/privacy-policy" element={<LegalPolicyPage policy="privacy" />} />
                  <Route path="/terms" element={<LegalPolicyPage policy="terms" />} />
                  <Route path="/disclaimer" element={<LegalPolicyPage policy="disclaimer" />} />
                  <Route path="/refund-policy" element={<LegalPolicyPage policy="refund" />} />
                  <Route path="/security" element={<LegalPolicyPage policy="security" />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </main>
              <Footer />
              <CartDrawer />
              <AiAssistantWidget />
            </div>
          </BrowserRouter>
        </CartProvider>
      </DataProvider>
    </AuthProvider>
    </LanguageProvider>
  );
}
