export type Language = 'en' | 'ne';

export const STATUS_LABELS: Record<string, { en: string; ne: string }> = {
  submitted: { en: 'Submitted', ne: 'पेश गरिएको' },
  under_review: { en: 'Under Review', ne: 'समीक्षाधीन' },
  more_info_required: { en: 'More Information Required', ne: 'थप विवरण आवश्यक' },
  in_progress: { en: 'In Progress', ne: 'प्रक्रियामा' },
  completed: { en: 'Completed', ne: 'सम्पन्न' },
  cancelled: { en: 'Cancelled', ne: 'रद्द गरिएको' },
  categorized: { en: 'Categorized', ne: 'वर्गीकृत' },
  responded: { en: 'Responded', ne: 'जवाफ दिइएको' },
  closed: { en: 'Closed', ne: 'बन्द गरिएको' },
  verified: { en: 'Verified Reference', ne: 'प्रमाणित सन्दर्भ' },
  pending_verification: { en: 'Pending Verification', ne: 'प्रमाणीकरण बाँकी' },
  sample_record: { en: 'Sample Directory Record', ne: 'नमूना अभिलेख' },
  unpaid: { en: 'Unpaid', ne: 'भुक्तानी बाँकी' },
  pending_merchant_config: { en: 'Awaiting Gateway Config', ne: 'पेमेन्ट गेटवे सेटअप बाँकी' },
  pending_gateway: { en: 'Pending Gateway', ne: 'गेटवे प्रतीक्षामा' },
  refunded: { en: 'Refunded', ne: 'फिर्ता गरिएको' },
};

export function formatNepaliStatus(status: string, lang: Language): string {
  const item = STATUS_LABELS[status];
  if (!item) return status.replace(/_/g, ' ');
  return lang === 'ne' ? item.ne : item.en;
}

export const UI_COPY = {
  brandName: { en: 'NagrikSewa', ne: 'नागरिक सेवा' },
  tagline: {
    en: 'Your Trusted Digital Service Partner.',
    ne: 'हरेक नागरिकको डिजिटल साथी।',
  },
  disclaimerBanner: {
    en: 'Independent Private Platform: NagrikSewa.com is a private digital service assistance and information portal. It is NOT an official Government of Nepal website.',
    ne: 'स्वतन्त्र निजी प्लेटफर्म: NagrikSewa.com एक निजी डिजिटल सेवा सहायता तथा सूचना पोर्टल हो। यो नेपाल सरकारको आधिकारिक वेबसाइट होइन।',
  },
  workingHours: {
    en: 'Support: Sun–Fri, 09:30–17:30 NPT',
    ne: 'सहायता समय: आइत–शुक्र, ०९:३०–१७:३०',
  },
  heroHeadline: {
    en: 'All Essential Services, One Digital Platform.',
    ne: 'सम्पूर्ण सेवाहरू, एउटै डिजिटल प्लेटफर्ममा।',
  },
  heroSubheadline: {
    en: 'Find government and private services, understand application procedures, prepare documents and access reliable service information across Nepal.',
    ne: 'नेपालभरका सरकारी तथा निजी सेवाहरू खोज्नुहोस्, आवेदन प्रक्रिया बुझ्नुहोस्, कागजात तयार गर्नुहोस् र विश्वसनीय सेवा जानकारी प्राप्त गर्नुहोस्।',
  },
  searchPlaceholder: {
    en: 'Search service, office, district, vacancy, or notice...',
    ne: 'सेवा, कार्यालय, जिल्ला, रोजगारी वा सूचना खोज्नुहोस्...',
  },
  browseAllServices: { en: 'Browse All Services', ne: 'सबै सेवाहरू हेर्नुहोस्' },
  requestAssistance: { en: 'Request Assistance', ne: 'सेवा सहायता अनुरोध' },
  trackRequest: { en: 'Track Request', ne: 'अनुरोध ट्र्याक' },
  loginRegister: { en: 'Sign In / Register', ne: 'लगइन / दर्ता' },
  myDashboard: { en: 'My Dashboard', ne: 'मेरो ड्यासबोर्ड' },
  adminPanel: { en: 'Admin Console', ne: 'प्रशासन प्यानल' },
  signOut: { en: 'Sign Out', ne: 'लगआउट' },
  popularServices: { en: 'Popular Citizen Services', ne: 'लोकप्रिय नागरिक सेवाहरू' },
  mainCategories: { en: 'Service Categories Across Nepal', ne: 'नेपालभरका मुख्य सेवा क्षेत्रहरू' },
  howItWorks: { en: 'How NagrikSewa Works', ne: 'नागरिक सेवाले कसरी काम गर्छ' },
  govInstitutions: { en: 'Government & Public Institutions', ne: 'सरकारी तथा सार्वजनिक निकायहरू' },
  privateInstitutions: { en: 'Private & Non-Government Directory', ne: 'निजी तथा गैर-सरकारी सेवा निर्देशिका' },
  latestNotices: { en: 'Latest Notices & Verified Guidance', ne: 'पछिल्ला सूचना तथा प्रमाणित मार्गदर्शन' },
  latestVacancies: { en: 'Latest Job & Career Opportunities', ne: 'पछिल्ला रोजगारी तथा विज्ञापनहरू' },
  provinceDirectory: { en: 'Province & District Directory (7 Provinces · 77 Districts)', ne: 'प्रदेश तथा जिल्ला निर्देशिका (७ प्रदेश · ७७ जिल्ला)' },
  docPrepCenter: { en: 'Document Preparation & Online Assistance', ne: 'कागजात तयारी तथा अनलाइन सहायता केन्द्र' },
  publicReporting: { en: 'Public Reporting & Civic Feedback', ne: 'सार्वजनिक गुनासो तथा रिपोर्टिङ पोर्टल' },
  faqTitle: { en: 'Frequently Asked Questions', ne: 'बारम्बार सोधिने प्रश्नहरू' },
  contactSupport: { en: 'Contact & Citizen Support', ne: 'सम्पर्क तथा नागरिक सहायता' },
};
