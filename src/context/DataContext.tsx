import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AssistanceTypeItem } from '../lib/applicantProfile';
import { apiUrl, parseJsonResponse } from '../lib/api';
import { getStaticBootstrapData } from '../lib/staticBootstrap';

export interface Province {
  id: number;
  code: string;
  nameEn: string;
  nameNe: string;
  capitalEn: string;
  capitalNe: string;
  districtCount: number;
}

export interface District {
  id: number;
  provinceId: number;
  nameEn: string;
  nameNe: string;
  headquartersEn: string;
  headquartersNe: string;
}

export interface Municipality {
  id: number;
  districtId: number;
  nameEn: string;
  nameNe: string;
  type: string;
  wardCount: number;
}

export interface ServiceCategory {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  section: string;
  icon: string;
  sortOrder: number;
}

export interface ServiceItem {
  id: number;
  slug: string;
  categoryId: number;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  descriptionEn: string;
  descriptionNe: string;
  authorityEn: string;
  authorityNe: string;
  eligibilityEn: string;
  eligibilityNe: string;
  stepsJson: string;
  faqJson: string;
  officialUrl: string;
  imageUrl?: string;
  youtubeUrl: string;
  govFeeEn: string;
  govFeeNe: string;
  assistanceFeeNpr: number;
  processingTimeEn: string;
  processingTimeNe: string;
  contactInfo: string;
  verificationStatus: string;
  lastVerifiedDate: string;
  isPopular: boolean;
  isFeatured: boolean;
}

export interface OfficeItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  officeType: string;
  provinceId: number | null;
  districtId: number | null;
  municipalityId: number | null;
  addressEn: string;
  addressNe: string;
  phone: string;
  email: string;
  website: string;
  openingHoursEn: string;
  openingHoursNe: string;
  servicesOfferedEn: string;
  servicesOfferedNe: string;
  verificationStatus: string;
  isSample: boolean;
  lastVerifiedAt: string;
}

export interface InstitutionItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  sector: string;
  descriptionEn: string;
  descriptionNe: string;
  provinceId: number | null;
  districtId: number | null;
  addressEn: string;
  addressNe: string;
  website: string;
  contactPhone: string;
  contactEmail: string;
  availableServicesEn: string;
  availableServicesNe: string;
  applicationUrl: string;
  openingHours: string;
  verificationStatus: string;
}

export interface VacancyItem {
  id: number;
  slug: string;
  titleEn: string;
  titleNe: string;
  organizationEn: string;
  organizationNe: string;
  category: string;
  employmentType: string;
  experienceLevel: string;
  openingsCount: number;
  qualificationEn: string;
  qualificationNe: string;
  locationEn: string;
  locationNe: string;
  descriptionEn: string;
  descriptionNe: string;
  salary: string;
  deadline: string;
  publishedDate: string;
  imageUrl: string;
  videoUrl: string;
  contactEmail: string;
  contactPhone: string;
  officialNoticeUrl: string;
  applicationUrl: string;
  postedByUid: string;
  postedByName: string;
  postedByRole: string;
  verificationStatus: string;
  isActive: boolean;
  isFeaturedOnHome: boolean;
}

export interface NewsItem {
  id: number;
  slug: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  bodyEn: string;
  bodyNe: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl?: string;
  videoUrl?: string;
  publishedDate: string;
  nepaliDate: string;
  verificationStatus: string;
}

export interface BookingOfferingItem {
  id: number;
  slug: string;
  division: 'flight' | 'transport_ev' | 'marketing' | 'education' | 'gov_billing' | string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceLabelEn: string;
  priceLabelNe: string;
  baseFeeNpr: number;
  imageUrl: string;
  videoUrl: string;
  esewaCode: string;
  highlightsJson: string;
  sortOrder: number;
  isFeaturedOnHome: boolean;
  isActive: boolean;
}

export interface CommunityTopicItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ShopCategoryItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  imageUrl: string;
  accentColor: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ShopProductItem {
  id: number;
  slug: string;
  categorySlug: string;
  sku: string;
  brand: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: number;
  originalPriceNpr: number;
  stockQty: number;
  imageUrl: string;
  videoUrl: string;
  variantsJson: string;
  highlightsJson: string;
  isFeatured: boolean;
  showOnHome: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface CourseCategoryItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  imageUrl: string;
  accentColor: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CourseSubjectModule {
  title: string;
  lessonsCount: number;
  duration: string;
  videoUrl: string;
  pdfUrl: string;
  description: string;
  isFreePreview?: boolean;
}

export interface CourseItem {
  id: number;
  slug: string;
  categorySlug: string;
  code: string;
  instructorName: string;
  levelLabel: string;
  durationLabel: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: number;
  originalPriceNpr: number;
  imageUrl: string;
  videoUrl: string;
  pdfUrl: string;
  subjectsJson: string;
  highlightsJson: string;
  isFeatured: boolean;
  showOnHome: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface MarqueeNoticeItem {
  id: number;
  titleEn: string;
  titleNe: string;
  serviceCategory: string;
  linkUrl: string;
  highlightColor: string;
  sortOrder: number;
  isActive: boolean;
}

export interface WecareFacilityItem {
  id: number;
  slug: string;
  category: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: number;
  originalPriceNpr: number;
  turnaroundLabel: string;
  hospitalOrPartner: string;
  locationLabel: string;
  contactPhone: string;
  imageUrl: string;
  highlightsJson: string;
  isFeaturedOnHome: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface WecareDoctorItem {
  id: number;
  slug: string;
  fullName: string;
  specialtyEn: string;
  specialtyNe: string;
  qualification: string;
  nmcNumber: string;
  hospitalName: string;
  experienceYears: number;
  consultationFeeNpr: number;
  telemedicineAvailable: boolean;
  opdAvailable: boolean;
  availableDays: string;
  availableHours: string;
  avatarUrl: string;
  bioEn: string;
  bioNe: string;
  isActive: boolean;
  sortOrder: number;
}

export interface WecareBloodDonorItem {
  id: number;
  entryType: string;
  fullNameOrBank: string;
  bloodGroup: string;
  province: string;
  district: string;
  cityArea: string;
  phone: string;
  availabilityStatus: string;
  lastDonatedDate: string;
  notes: string;
  userUid?: string;
  isVerified: boolean;
  isActive: boolean;
}

export interface WecareAmbulanceItem {
  id: number;
  vehicleCode: string;
  providerName: string;
  vehicleType: string;
  province: string;
  district: string;
  baseHospital: string;
  driverPhone: string;
  baseFeeNpr: number;
  isAvailable24x7: boolean;
  status: string;
  isActive: boolean;
}

export interface HeroCarouselPhotoItem {
  id: number;
  titleEn: string;
  titleNe: string;
  subtitleEn: string;
  subtitleNe: string;
  badgeEn: string;
  badgeNe: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BusinessCategoryItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  icon: string;
  accentColor: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface LocalBusinessItem {
  id: number;
  slug: string;
  ownerUid: string;
  ownerName: string;
  categorySlug: string;
  businessNameEn: string;
  businessNameNe: string;
  taglineEn: string;
  taglineNe: string;
  descriptionEn: string;
  descriptionNe: string;
  provinceId: number | null;
  districtId: number | null;
  municipalityName: string;
  wardNo: string;
  streetAddress: string;
  landmark: string;
  latitude: string;
  longitude: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  openingHours: string;
  logoUrl: string;
  coverImageUrl: string;
  deliveryAvailable: boolean;
  homeServiceAvailable: boolean;
  isVerified: boolean;
  isFeaturedOnHome: boolean;
  isActive: boolean;
}

export interface BusinessOfferingItem {
  id: number;
  businessId: number;
  offeringType: 'product' | 'service' | string;
  categorySlug: string;
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: number;
  originalPriceNpr: number;
  unitLabel: string;
  stockOrAvailability: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface BusinessInquiryItem {
  id: number;
  referenceNo: string;
  businessId: number;
  offeringId: number | null;
  userUid: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  quantity: number;
  message: string;
  status: string;
  ownerNotes: string;
  createdAt: string;
}

export interface SiteSettings {
  id?: number;
  brandNameEn: string;
  brandNameNe: string;
  domainName: string;
  taglineEn: string;
  taglineNe: string;
  phone: string;
  phoneLabelEn: string;
  email: string;
  workingHoursEn: string;
  workingHoursNe: string;
  officeAddressEn: string;
  officeAddressNe: string;
  headerTopBarBgColor: string;
  headerBgColor: string;
  headerTextColor: string;
  footerBgColor: string;
  footerBottomBgColor: string;
  footerTextColor: string;
  logoBgColor: string;
  logoAccentColor: string;
  logoHighlightColor: string;
  primaryColor: string;
  secondaryColor: string;
  heroHeadlineEn: string;
  heroHeadlineNe: string;
  heroSubheadlineEn: string;
  heroSubheadlineNe: string;
  disclaimerBannerEn: string;
  disclaimerBannerNe: string;
  aboutSummaryEn: string;
  aboutSummaryNe: string;
  footerDescriptionEn: string;
  footerDescriptionNe: string;
  defaultYoutubeUrl: string;
  youtubeButtonLabelEn: string;
  youtubeButtonLabelNe: string;
  socialLinksJson: string;
  permissionsJson: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandNameEn: 'NagrikSewa',
  brandNameNe: 'नागरिक सेवा',
  domainName: 'NagrikSewa.com',
  taglineEn: 'Your Trusted Digital Service Partner.',
  taglineNe: 'हरेक नागरिकको डिजिटल साथी।',
  phone: '+977-01-5970000',
  phoneLabelEn: 'Help Desk',
  email: 'support@nagriksewa.com',
  workingHoursEn: 'Sun–Fri, 09:30–17:30 NPT',
  workingHoursNe: 'आइत–शुक्र, बिहान ९:३०–साँझ ५:३०',
  officeAddressEn: 'Kathmandu, Nepal',
  officeAddressNe: 'काठमाडौं, नेपाल',
  headerTopBarBgColor: '#102A43',
  headerBgColor: '#FFFFFF',
  headerTextColor: '#102A43',
  footerBgColor: '#102A43',
  footerBottomBgColor: '#0B1E30',
  footerTextColor: '#FFFFFF',
  logoBgColor: '#102A43',
  logoAccentColor: '#159447',
  logoHighlightColor: '#2385D1',
  primaryColor: '#159447',
  secondaryColor: '#102A43',
  heroHeadlineEn: 'All Essential Services, One Digital Platform.',
  heroHeadlineNe: 'सम्पूर्ण सेवाहरू, एउटै डिजिटल प्लेटफर्ममा।',
  heroSubheadlineEn:
    'Find government and private services, understand application procedures, prepare documents and access reliable service information across Nepal.',
  heroSubheadlineNe:
    'नेपालभरका सरकारी तथा निजी सेवाहरू खोज्नुहोस्, आवेदन प्रक्रिया बुझ्नुहोस्, कागजात तयार गर्नुहोस् र विश्वसनीय जानकारी प्राप्त गर्नुहोस्।',
  disclaimerBannerEn:
    'NagrikSewa.com is a private, independent digital citizen service assistance and information platform. It is NOT an official website of the Government of Nepal and never issues official certificates or approvals.',
  disclaimerBannerNe:
    'NagrikSewa.com एक स्वतन्त्र निजी डिजिटल नागरिक सेवा सहायता तथा सूचना प्लेटफर्म हो। यो नेपाल सरकारको आधिकारिक वेबसाइट होइन र आधिकारिक प्रमाणपत्र जारी गर्दैन।',
  aboutSummaryEn:
    'NagrikSewa.com is a private, independent digital citizen assistance and public information platform built for Nepal. Our mission is to make verified public and private service procedures, office directories across all 7 provinces and 77 districts, and transparent document preparation support accessible to every citizen in both Nepali and English.',
  aboutSummaryNe:
    'NagrikSewa.com नेपालका नागरिकहरूका लागि निर्मित एक स्वतन्त्र, निजी डिजिटल सेवा सहायता तथा सार्वजनिक सूचना प्लेटफर्म हो। ७ प्रदेश र ७७ जिल्लाका सेवा प्रक्रिया, कार्यालय विवरण तथा कागजात तयारी सहायता नेपाली र अंग्रेजी दुवै भाषामा सहज उपलब्ध गराउनु हाम्रो उद्देश्य हो।',
  footerDescriptionEn:
    'Nationwide bilingual citizen guidance, office directory, document preparation, and public reporting.',
  footerDescriptionNe:
    'देशव्यापी द्विभाषिक नागरिक मार्गदर्शन, कार्यालय निर्देशिका, कागजात तयारी तथा सार्वजनिक रिपोर्टिङ।',
  defaultYoutubeUrl: 'https://www.youtube.com/@NagrikSewa',
  youtubeButtonLabelEn: 'Watch Video Guide',
  youtubeButtonLabelNe: 'भिडियो गाइड हेर्नुहोस्',
  socialLinksJson: '',
  permissionsJson: JSON.stringify({
    admin: {
      editSiteSettings: true,
      manageServices: true,
      manageOffices: true,
      manageContent: true,
      manageRequests: true,
      manageUsers: true,
      manageAssistanceTypes: true,
      manageCommunity: true,
      manageDatabase: true,
    },
    content_editor: {
      editSiteSettings: true,
      manageServices: true,
      manageOffices: true,
      manageContent: true,
      manageRequests: true,
      manageUsers: false,
      manageAssistanceTypes: true,
      manageCommunity: true,
      manageDatabase: false,
    },
    service_operator: {
      editSiteSettings: false,
      manageServices: true,
      manageOffices: true,
      manageContent: true,
      manageRequests: true,
      manageUsers: false,
      manageAssistanceTypes: true,
      manageCommunity: true,
      manageDatabase: false,
    },
  }),
};

interface DataContextValue {
  loading: boolean;
  error: string | null;
  provinces: Province[];
  districts: District[];
  municipalities: Municipality[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  offices: OfficeItem[];
  institutions: InstitutionItem[];
  vacancies: VacancyItem[];
  news: NewsItem[];
  assistanceTypes: AssistanceTypeItem[];
  bookingOfferings: BookingOfferingItem[];
  communityTopics: CommunityTopicItem[];
  shopCategories: ShopCategoryItem[];
  shopProducts: ShopProductItem[];
  courseCategories: CourseCategoryItem[];
  courses: CourseItem[];
  marqueeNotices: MarqueeNoticeItem[];
  wecareFacilities: WecareFacilityItem[];
  wecareDoctors: WecareDoctorItem[];
  wecareBloodDonors: WecareBloodDonorItem[];
  wecareAmbulances: WecareAmbulanceItem[];
  heroCarouselPhotos: HeroCarouselPhotoItem[];
  businessCategories: BusinessCategoryItem[];
  localBusinesses: LocalBusinessItem[];
  businessOfferings: BusinessOfferingItem[];
  siteSettings: SiteSettings;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [offices, setOffices] = useState<OfficeItem[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionItem[]>([]);
  const [vacancies, setVacancies] = useState<VacancyItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [assistanceTypes, setAssistanceTypes] = useState<AssistanceTypeItem[]>([]);
  const [bookingOfferings, setBookingOfferings] = useState<BookingOfferingItem[]>([]);
  const [communityTopics, setCommunityTopics] = useState<CommunityTopicItem[]>([]);
  const [shopCategories, setShopCategories] = useState<ShopCategoryItem[]>([]);
  const [shopProducts, setShopProducts] = useState<ShopProductItem[]>([]);
  const [courseCategories, setCourseCategories] = useState<CourseCategoryItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [marqueeNotices, setMarqueeNotices] = useState<MarqueeNoticeItem[]>([]);
  const [wecareFacilities, setWecareFacilities] = useState<WecareFacilityItem[]>([]);
  const [wecareDoctors, setWecareDoctors] = useState<WecareDoctorItem[]>([]);
  const [wecareBloodDonors, setWecareBloodDonors] = useState<WecareBloodDonorItem[]>([]);
  const [wecareAmbulances, setWecareAmbulances] = useState<WecareAmbulanceItem[]>([]);
  const [heroCarouselPhotos, setHeroCarouselPhotos] = useState<HeroCarouselPhotoItem[]>([]);
  const [businessCategories, setBusinessCategories] = useState<BusinessCategoryItem[]>([]);
  const [localBusinesses, setLocalBusinesses] = useState<LocalBusinessItem[]>([]);
  const [businessOfferings, setBusinessOfferings] = useState<BusinessOfferingItem[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const refreshData = useCallback(async () => {
    const applyPayload = (data: ReturnType<typeof getStaticBootstrapData>) => {
      setProvinces(data.provinces || []);
      setDistricts(data.districts || []);
      setMunicipalities(data.municipalities || []);
      setCategories(data.categories || []);
      setServices(data.services || []);
      setOffices(data.offices || []);
      setInstitutions(data.institutions || []);
      setVacancies(data.vacancies || []);
      setNews(data.news || []);
      setAssistanceTypes(data.assistanceTypes || []);
      setBookingOfferings(data.bookingOfferings || []);
      setCommunityTopics(data.communityTopics || []);
      setShopCategories(data.shopCategories || []);
      setShopProducts(data.shopProducts || []);
      setCourseCategories(data.courseCategories || []);
      setCourses(data.courses || []);
      setMarqueeNotices(data.marqueeNotices || []);
      setWecareFacilities(data.wecareFacilities || []);
      setWecareDoctors(data.wecareDoctors || []);
      setWecareBloodDonors(data.wecareBloodDonors || []);
      setWecareAmbulances(data.wecareAmbulances || []);
      setHeroCarouselPhotos(data.heroCarouselPhotos || []);
      setBusinessCategories(data.businessCategories || []);
      setLocalBusinesses(data.localBusinesses || []);
      setBusinessOfferings(data.businessOfferings || []);
      if (data.siteSettings) {
        setSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...data.siteSettings });
      }
    };

    try {
      setError(null);
      const res = await fetch(apiUrl('/api/bootstrap'));
      const data = res.ok
        ? await parseJsonResponse<ReturnType<typeof getStaticBootstrapData>>(res)
        : null;
      if (data && Array.isArray(data.provinces) && data.provinces.length > 0) {
        applyPayload(data);
      } else {
        applyPayload(getStaticBootstrapData());
      }
    } catch {
      applyPayload(getStaticBootstrapData());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  return (
    <DataContext.Provider
      value={{
        loading,
        error,
        provinces,
        districts,
        municipalities,
        categories,
        services,
        offices,
        institutions,
        vacancies,
        news,
        assistanceTypes,
        bookingOfferings,
        communityTopics,
        shopCategories,
        shopProducts,
        courseCategories,
        courses,
        marqueeNotices,
        wecareFacilities,
        wecareDoctors,
        wecareBloodDonors,
        wecareAmbulances,
        heroCarouselPhotos,
        businessCategories,
        localBusinesses,
        businessOfferings,
        siteSettings,
        refreshData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
