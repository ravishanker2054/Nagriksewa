import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assistanceTypes,
  bookingOfferings,
  businessCategories,
  businessOfferings,
  communityPosts,
  communityTopics,
  courseCategories,
  courses,
  districts,
  heroCarouselPhotos,
  institutions,
  localBusinesses,
  marqueeNotices,
  municipalities,
  news,
  offices,
  postComments,
  profiles,
  provinces,
  roles,
  serviceCategories,
  serviceRequirements,
  services,
  serviceSources,
  shopCategories,
  shopProducts,
  siteSettings,
  vacancies,
  wards,
  wecareAmbulances,
  wecareBloodDonors,
  wecareDoctors,
  wecareFacilities,
} from './schema.ts';
import {
  SEED_COURSE_CATEGORIES,
  SEED_COURSES,
} from './academySeedData.ts';
import {
  SEED_MARQUEE_NOTICES,
  SEED_WECARE_AMBULANCES,
  SEED_WECARE_BLOOD_DONORS,
  SEED_WECARE_DOCTORS,
  SEED_WECARE_FACILITIES,
} from './wecareSeedData.ts';
import {
  SEED_BUSINESS_CATEGORIES,
  SEED_LOCAL_BUSINESSES,
} from './businessSeedData.ts';
import {
  NEPAL_PROVINCES,
  SEED_CATEGORIES,
  SEED_INSTITUTIONS,
  SEED_NEWS,
  SEED_OFFICES,
  SEED_ROLES,
  SEED_SERVICES,
  SEED_VACANCIES,
} from './seedData.ts';

let seedPromise: Promise<void> | null = null;

const SEED_HERO_CAROUSEL_PHOTOS = [
  {
    titleEn: 'Work-From-Home Citizen Office Support',
    titleNe: 'घरमै बसेर सरकारी तथा निजी कार्यालय सेवा',
    subtitleEn: 'PAN, Driving Licence, CDO, Malpot, TU/NEB, Loksewa, Scholarship & Voter ID assistance across Nepal.',
    subtitleNe: 'PAN, सवारी चालक अनुमतिपत्र, CDO, मालपोत, TU/NEB, लोकसेवा, छात्रवृत्ति र मतदाता परिचयपत्र सहयोग।',
    badgeEn: 'Popular Poster',
    badgeNe: 'लोकप्रिय सेवा',
    imageUrl: '/assets/aistudio/file_00000000397c82078cdf33a4f4fb5135_262b5091.png',
    linkUrl: '/services',
    sortOrder: 1,
    isActive: true,
  },
  {
    titleEn: 'Complete Government Office Help Desk',
    titleNe: 'सबै सरकारी कार्यालयको काममा सम्पूर्ण सहयोग',
    subtitleEn: 'Document preparation, online form submission & step-by-step guidance for every citizen.',
    subtitleNe: 'अनलाइन फारम भर्ने सहयोग, आवश्यक कागजात तयारी र भरपर्दो मार्गदर्शन।',
    badgeEn: 'Citizen Help',
    badgeNe: 'नागरिक सहयोग',
    imageUrl: '/assets/aistudio/file_000000000da482118a6b7c3ffe54c416_ccaeff74.png',
    linkUrl: '/request-service',
    sortOrder: 2,
    isActive: true,
  },
  {
    titleEn: '12 Essential Citizen Services Portal',
    titleNe: '१२ प्रमुख नागरिक सेवा — एउटै डिजिटल प्लेटफर्म',
    subtitleEn: 'Government, Education, Employment, Business & Tax, Health, Agriculture, Legal & Office Directory.',
    subtitleNe: 'सरकारी, शिक्षा, रोजगारी, व्यवसाय, स्वास्थ्य, कृषि, कानुनी तथा कार्यालय निर्देशिका।',
    badgeEn: 'All Services',
    badgeNe: 'सबै सेवाहरू',
    imageUrl: '/assets/aistudio/file_0000000079d882119394ce2605ea8227_24f481df.png',
    linkUrl: '/services',
    sortOrder: 3,
    isActive: true,
  },
  {
    titleEn: 'Online Driving Licence Form in Nepal',
    titleNe: 'अनलाइन सवारी चालक अनुमतिपत्र आवेदन सहायता',
    subtitleEn: 'Fast application assistance, document preparation, biometric appointment & status tracking.',
    subtitleNe: 'सजिलो र छिटो अनलाइन आवेदन, कागजात तयारी तथा आवेदन स्थिति ट्र्याकिङ।',
    badgeEn: 'Transport & DOTM',
    badgeNe: 'यातायात सेवा',
    imageUrl: '/assets/aistudio/file_00000000758082118177bc7e637c416e_e0eade39.png',
    linkUrl: '/transport',
    sortOrder: 4,
    isActive: true,
  },
  {
    titleEn: 'TU & NEB Online Education Form Assistance',
    titleNe: 'TU र NEB पढाइसम्बन्धी सम्पूर्ण अनलाइन काम',
    subtitleEn: 'Registration, Exam, Admission, Transcript, Migration, SEE / Class 11-12 & Re-totaling support.',
    subtitleNe: 'रजिस्ट्रेशन, परीक्षा फारम, ट्रान्सक्रिप्ट, माइग्रेसन र SEE / कक्षा ११-१२ सहयोग।',
    badgeEn: 'TU / NEB',
    badgeNe: 'शिक्षा सेवा',
    imageUrl: '/assets/aistudio/file_00000000920482119fa67d1b94251bed_6af225cf.png',
    linkUrl: '/education',
    sortOrder: 5,
    isActive: true,
  },
  {
    titleEn: 'B.Ed. / BBS / MBS / M.Ed. & UGC Renewal',
    titleNe: 'B.Ed. | BBS | MBS | M.Ed. अनलाइन फारम सहायता',
    subtitleEn: 'Admission, Registration, Exam forms, Transcript guidance & UGC scholarship renewal support.',
    subtitleNe: 'भर्ना, रजिस्ट्रेशन, परीक्षा फारम र विश्वविद्यालय अनुदान आयोग छात्रवृत्ति नवीकरण।',
    badgeEn: 'Campus & Exam',
    badgeNe: 'क्याम्पस फारम',
    imageUrl: '/assets/aistudio/file_000000000f58821194db012c2527e9f0_4325cd7d.png',
    linkUrl: '/education',
    sortOrder: 6,
    isActive: true,
  },
  {
    titleEn: 'UGC Scholarship Renewal Notice — 2083 Poush 15',
    titleNe: 'UGC छात्रवृत्ति नवीकरण सूचना — २०८३ पुस १५',
    subtitleEn: 'First-year & ongoing installment scholarship renewal documentation checklist & guidance.',
    subtitleNe: 'पहिलो/बाँकी किस्ता छात्रवृत्ति नवीकरणका लागि आवश्यक कागजात तथा फारम सहायता।',
    badgeEn: 'Urgent Notice',
    badgeNe: 'महत्त्वपूर्ण सूचना',
    imageUrl: '/assets/aistudio/file_000000001de082078e4927800d9afef4_c3b07163.png',
    linkUrl: '/education',
    sortOrder: 7,
    isActive: true,
  },
  {
    titleEn: 'Sarlahi Campus Admission & UGC Scholarship',
    titleNe: 'सर्लाही क्याम्पस भर्ना, रजिस्ट्रेशन र छात्रवृत्ति',
    subtitleEn: 'Online registration form, admission & UGC scholarship application assistance from home.',
    subtitleNe: 'घरमै बसेर सर्लाही क्याम्पस रजिस्ट्रेशन, भर्ना र UGC छात्रवृत्ति फारम भर्नुहोस्।',
    badgeEn: 'Campus Desk',
    badgeNe: 'क्याम्पस डेस्क',
    imageUrl: '/assets/aistudio/file_0000000098b0820882f49a804a4f2761_c4caceb9.png',
    linkUrl: '/education',
    sortOrder: 8,
    isActive: true,
  },
  {
    titleEn: 'Wecare4love 24/7 Hospital & Telemedicine',
    titleNe: 'Wecare4love २४/७ अस्पताल र टेलिमेडिसिन सेवा',
    subtitleEn: 'Book verified doctors, Lab & X-Ray tests, Patient Records, Blood Donors & 24/7 Ambulances.',
    subtitleNe: 'डाक्टर अपोइन्टमेन्ट, ल्याब र एक्स-रे, बिरामी रेकर्ड, रक्तदान र एम्बुलेन्स बुकिङ।',
    badgeEn: 'Wecare4love',
    badgeNe: 'स्वास्थ्य सेवा',
    imageUrl: '/src/assets/images/wecare_hero_hospital_1796559640704.jpg',
    linkUrl: '/wecare4love',
    sortOrder: 9,
    isActive: true,
  },
  {
    titleEn: 'Education Course Academy & Career Prep',
    titleNe: 'शिक्षा कोर्स एकेडेमी — लोकसेवा, विद्यालय र AI',
    subtitleEn: 'Structured Lok Sewa PSC, School K-12, Computer & Practical AI video courses with PDFs.',
    subtitleNe: 'लोकसेवा, कक्षा १–१२, कम्प्युटर र AI प्रशिक्षणका भिडियो तथा PDF कोर्सहरू।',
    badgeEn: 'Education Course',
    badgeNe: 'तालिम कोर्स',
    imageUrl: '/src/assets/images/academy_hero_nepal_1796492623982.jpg',
    linkUrl: '/courses',
    sortOrder: 10,
    isActive: true,
  },
  {
    titleEn: 'NagrikSewa Shop Now Marketplace',
    titleNe: 'नागरिक सेवा अनलाइन पसल — उपहार, खेलौना र फेसन',
    subtitleEn: 'Curated gifts, kids toys, skincare, fashion & home essentials delivered across Nepal.',
    subtitleNe: 'उपहार, खेलौना, शिशु हेरचाह, स्किनकेयर, फेसन र घरायसी सामग्री नेपालभर डेलिभरी।',
    badgeEn: 'Shop Now',
    badgeNe: 'अनलाइन पसल',
    imageUrl: '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg',
    linkUrl: '/shop',
    sortOrder: 11,
    isActive: true,
  },
  {
    titleEn: 'Flights, Tourist Bus, EV Cab & Utility Bills',
    titleNe: 'हवाई टिकट, बस/EV गाडी र eSewa बिल भुक्तानी',
    subtitleEn: 'Domestic/international flights, intercity bus & EV cab booking and instant eSewa utility pay.',
    subtitleNe: 'उडान टिकट, बस तथा EV गाडी बुकिङ र बिजुली/पानी/इन्टरनेट eSewa बिल भुक्तानी।',
    badgeEn: 'Travel & Bills',
    badgeNe: 'यात्रा र बिल',
    imageUrl: '/src/assets/images/booking_ev_bus_nepal_1796465988254.jpg',
    linkUrl: '/bookings',
    sortOrder: 12,
    isActive: true,
  },
];

const SEED_ASSISTANCE_TYPES = [
  {
    code: 'psc_loksewa_form',
    nameEn: 'PSC / Lok Sewa Complete Profile & Online Form Assistance',
    nameNe: 'लोक सेवा आयोग (PSC) पूर्ण प्रोफाइल र अनलाइन फारम सहायता',
    descriptionEn:
      'Complete personal, family, permanent/temporary address, academic qualifications, training, experience, inclusive group, and photo/document preparation for PSC/Loksewa.',
    descriptionNe:
      'लोक सेवा आयोग आवेदनका लागि व्यक्तिगत, पारिवारिक, ठेगाना, शैक्षिक योग्यता, तालिम, अनुभव, समावेशी समूह र कागजात तयारी।',
    defaultFeeNpr: 250,
    collectApplicantDetails: true,
    enabledSectionsJson: JSON.stringify([
      'personal',
      'family',
      'address',
      'academic',
      'experience',
      'inclusive',
    ]),
    customFieldsJson: JSON.stringify([
      {
        key: 'pscTargetPost',
        labelEn: 'Target Advertisement / Post (e.g. Kharidar, Nayab Subba, Officer)',
        labelNe: 'लक्षित विज्ञापन / पद (जस्तै: खरिदार, नायब सुब्बा, अधिकृत)',
        fieldType: 'text',
        required: false,
      },
      {
        key: 'pscExamCenter',
        labelEn: 'Preferred PSC Exam Center / Office',
        labelNe: 'परीक्षा केन्द्र / आयोगको कार्यालय',
        fieldType: 'text',
        required: false,
      },
    ]),
    sortOrder: 1,
    isActive: true,
  },
  {
    code: 'service_guidance',
    nameEn: 'Service Guidance & Form Preparation',
    nameNe: 'सेवा मार्गदर्शन र फारम तयारी',
    descriptionEn: 'Step-by-step guidance and pre-submission form checks for citizen services.',
    descriptionNe: 'नागरिक सेवाका लागि चरणबद्ध मार्गदर्शन र फारम जाँच।',
    defaultFeeNpr: 200,
    collectApplicantDetails: true,
    enabledSectionsJson: JSON.stringify(['personal', 'family', 'address', 'academic']),
    customFieldsJson: '[]',
    sortOrder: 2,
    isActive: true,
  },
  {
    code: 'document_preparation',
    nameEn: 'Typing / CV / PDF / Translation',
    nameNe: 'टाइपिङ / सीभी / पीडीएफ / अनुवाद',
    descriptionEn: 'Nepali Unicode typing, formal letters, CV/resume design, PDF cleanup, or translation.',
    descriptionNe: 'नेपाली युनिकोड टाइपिङ, निवेदन, सीभी, पीडीएफ तथा अनुवाद सेवा।',
    defaultFeeNpr: 150,
    collectApplicantDetails: true,
    enabledSectionsJson: JSON.stringify(['personal', 'address', 'academic', 'experience']),
    customFieldsJson: '[]',
    sortOrder: 3,
    isActive: true,
  },
  {
    code: 'passport_nid_assistance',
    nameEn: 'e-Passport / National ID / Driving License Form',
    nameNe: 'ई-राहदानी / राष्ट्रिय परिचयपत्र / सवारी चालक अनुमतिपत्र फारम',
    descriptionEn: 'Full demographic, family, and pre-enrollment form preparation.',
    descriptionNe: 'व्यक्तिगत, पारिवारिक र प्रि-इनरोलमेन्ट फारम तयारी सहायता।',
    defaultFeeNpr: 250,
    collectApplicantDetails: true,
    enabledSectionsJson: JSON.stringify(['personal', 'family', 'address']),
    customFieldsJson: '[]',
    sortOrder: 4,
    isActive: true,
  },
  {
    code: 'business_proposal',
    nameEn: 'Business Proposal / Company / Tax Docs',
    nameNe: 'व्यावसायिक प्रस्ताव / कम्पनी / कर कागजात',
    descriptionEn: 'Business profiles, company registration prep, PAN/VAT assistance, and proposals.',
    descriptionNe: 'व्यावसायिक प्रस्ताव, कम्पनी दर्ता र प्यान/भ्याट कागजात तयारी।',
    defaultFeeNpr: 500,
    collectApplicantDetails: true,
    enabledSectionsJson: JSON.stringify(['personal', 'address', 'experience']),
    customFieldsJson: '[]',
    sortOrder: 5,
    isActive: true,
  },
];

async function runSeed(): Promise<void> {
  // Fast-path: if core tables and starter partners are already seeded, skip redundant sequential backfills
  const [
    provCount,
    bizCount,
    heroCount,
    marqueeCount,
    coursesCount,
    partnerReadyCount,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(provinces),
    db.select({ count: sql<number>`count(*)::int` }).from(localBusinesses),
    db.select({ count: sql<number>`count(*)::int` }).from(heroCarouselPhotos),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(eq(marqueeNotices.serviceCategory, 'business_near_me')),
    db.select({ count: sql<number>`count(*)::int` }).from(courses),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(profiles)
      .where(
        sql`${profiles.uid} IN ('mentor:loksewa-guide','mentor:passport-nid','mentor:business-tax','mentor:student-counselor','partner:legal-property','partner:digital-travel') AND ${profiles.officeName} <> ''`
      ),
  ]);

  if (
    (provCount[0]?.count ?? 0) > 0 &&
    (bizCount[0]?.count ?? 0) > 0 &&
    (heroCount[0]?.count ?? 0) > 0 &&
    (marqueeCount[0]?.count ?? 0) > 0 &&
    (coursesCount[0]?.count ?? 0) > 0 &&
    (partnerReadyCount[0]?.count ?? 0) >= 6
  ) {
    return;
  }

  const existingSettings = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(siteSettings);
  if ((existingSettings[0]?.count ?? 0) === 0) {
    await db.insert(siteSettings).values({});
  }

  const existingAssistanceTypes = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(assistanceTypes);
  if ((existingAssistanceTypes[0]?.count ?? 0) === 0) {
    for (const at of SEED_ASSISTANCE_TYPES) {
      await db
        .insert(assistanceTypes)
        .values(at)
        .onConflictDoNothing({ target: assistanceTypes.code });
    }
  }

  // Ensure seeded news items carry their visual covers when migrating from older DBs
  for (const item of SEED_NEWS) {
    if (item.imageUrl) {
      await db
        .update(news)
        .set({ imageUrl: item.imageUrl })
        .where(sql`${news.slug} = ${item.slug} AND ${news.imageUrl} = ''`);
    }
  }

  // Ensure all seeded vacancies exist and older rows carry rich metadata/images
  for (const vac of SEED_VACANCIES) {
    await db
      .insert(vacancies)
      .values({
        slug: vac.slug,
        titleEn: vac.titleEn,
        titleNe: vac.titleNe,
        organizationEn: vac.organizationEn,
        organizationNe: vac.organizationNe,
        category: vac.category,
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
        qualificationEn: vac.qualificationEn,
        qualificationNe: vac.qualificationNe,
        locationEn: vac.locationEn,
        locationNe: vac.locationNe,
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        salary: vac.salary,
        deadline: vac.deadline,
        publishedDate: vac.publishedDate,
        officialNoticeUrl: vac.officialNoticeUrl,
        applicationUrl: vac.applicationUrl,
        imageUrl: vac.imageUrl || '',
        videoUrl: vac.videoUrl || '',
        contactEmail: vac.contactEmail || '',
        contactPhone: vac.contactPhone || '',
        postedByRole: 'admin',
        postedByName: 'NagrikSewa Verified Desk',
        verificationStatus: vac.verificationStatus,
        isActive: true,
        isFeaturedOnHome: true,
      })
      .onConflictDoNothing({ target: vacancies.slug });

    await db
      .update(vacancies)
      .set({
        imageUrl: vac.imageUrl || '',
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
      })
      .where(sql`${vacancies.slug} = ${vac.slug} AND (${vacancies.imageUrl} = '' OR ${vacancies.descriptionEn} = '')`);
  }

  const existingTopics = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityTopics);
  if ((existingTopics[0]?.count ?? 0) === 0) {
    const seedTopics = [
      { slug: 'general', nameEn: 'General', nameNe: 'सामान्य', sortOrder: 1 },
      { slug: 'lok-sewa-psc', nameEn: 'Lok Sewa / PSC', nameNe: 'लोक सेवा / PSC', sortOrder: 2 },
      { slug: 'passport-nid', nameEn: 'Passport & NID', nameNe: 'राहदानी र परिचयपत्र', sortOrder: 3 },
      { slug: 'business-tax', nameEn: 'Business & Tax', nameNe: 'व्यवसाय र कर', sortOrder: 4 },
      { slug: 'education-noc', nameEn: 'Education & NOC', nameNe: 'शिक्षा र एनओसी', sortOrder: 5 },
      { slug: 'land-property', nameEn: 'Land & Property', nameNe: 'भूमि र सम्पत्ति', sortOrder: 6 },
      { slug: 'transport', nameEn: 'Transport', nameNe: 'यातायात र सवारी', sortOrder: 7 },
      { slug: 'foreign-employment', nameEn: 'Foreign Employment', nameNe: 'वैदेशिक रोजगार', sortOrder: 8 },
      { slug: 'flights-travel', nameEn: 'Flights & Travel', nameNe: 'उडान र यात्रा', sortOrder: 9 },
      { slug: 'digital-marketing', nameEn: 'Digital Marketing', nameNe: 'डिजिटल मार्केटिङ', sortOrder: 10 },
      { slug: 'esewa-gov-billing', nameEn: 'eSewa Gov Billing', nameNe: 'इसेवा सरकारी बिलिङ', sortOrder: 11 },
    ];
    for (const tp of seedTopics) {
      await db
        .insert(communityTopics)
        .values({ ...tp, isActive: true })
        .onConflictDoNothing({ target: communityTopics.slug });
    }
  }

  const existingOfferings = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookingOfferings);
  if ((existingOfferings[0]?.count ?? 0) === 0) {
    const seedOfferings = [
      {
        slug: 'domestic-nepal-flights',
        division: 'flight',
        titleEn: 'Domestic Air Ticket Booking (All Nepal Airports)',
        titleNe: 'आन्तरिक हवाई टिकट बुकिङ (नेपालभरका विमानस्थल)',
        summaryEn: 'Fast e-ticket issuance for Kathmandu, Pokhara, Bhairahawa, Biratnagar, Nepalgunj, Lukla, and mountain sectors.',
        summaryNe: 'काठमाडौँ, पोखरा, भैरहवा, विराटनगर, नेपालगञ्ज, लुक्ला लगायत सम्पूर्ण आन्तरिक गन्तव्यका हवाई टिकट।',
        descriptionEn: 'Book one-way or round-trip domestic Nepal flights with instant itinerary confirmation, baggage details, and eSewa/Khalti/Fonepay support.',
        descriptionNe: 'एकतर्फी वा दुईतर्फी आन्तरिक उडान टिकट, लगेज जानकारी र इसेवा/खल्ती/फोनपे भुक्तानी सहित तुरुन्त बुकिङ।',
        priceLabelEn: 'From NPR 3,800',
        priceLabelNe: 'रु. ३,८०० बाट',
        baseFeeNpr: 3800,
        imageUrl: '/src/assets/images/booking_flight_nepal_1796465988053.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-AIR-DOM',
        highlightsJson: JSON.stringify(['KTM · PKR · BWA · BIR · NPG', 'Instant PNR Ticket PDF', 'eSewa / Fonepay / Bank']),
        sortOrder: 1,
        isFeaturedOnHome: true,
        isActive: true,
      },
      {
        slug: 'international-flight-ticketing',
        division: 'flight',
        titleEn: 'International Flight Booking (Global Routes)',
        titleNe: 'अन्तर्राष्ट्रिय हवाई टिकट बुकिङ (विश्वव्यापी गन्तव्य)',
        summaryEn: 'Student fares, labour fares, family travel, and multi-city air tickets worldwide from TIA Kathmandu & GBIA.',
        summaryNe: 'विद्यार्थी, वैदेशिक रोजगार र पारिवारिक यात्राका लागि विश्वभरका अन्तर्राष्ट्रिय हवाई टिकट र विशेष भाडा।',
        descriptionEn: 'Compare transit routes, extra student baggage allowances, visa-ready flight itineraries, and flexible reschedule support.',
        descriptionNe: 'ट्रान्जिट रुट, विद्यार्थी अतिरिक्त लगेज सुविधा र भिसा-मैत्री उडान तालिका सहितको अन्तर्राष्ट्रिय टिकट सेवा।',
        priceLabelEn: 'Quote + Booking Desk',
        priceLabelNe: 'उत्तम दरमा बुकिङ',
        baseFeeNpr: 500,
        imageUrl: '/src/assets/images/booking_flight_nepal_1796465988053.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-AIR-INTL',
        highlightsJson: JSON.stringify(['Student & Worker Fares', 'Gulf · Europe · USA · Japan · AU', '24/7 Schedule Support']),
        sortOrder: 2,
        isFeaturedOnHome: true,
        isActive: true,
      },
      {
        slug: 'bus-ev-gadi-seat-ticket',
        division: 'transport_ev',
        titleEn: 'Bus & EV Gadi Seat Ticket Booking',
        titleNe: 'बस तथा ईभी गाडी सिट टिकट बुकिङ',
        summaryEn: 'Reserve AC Deluxe Bus, Sofa Seater, Electric Microbus (EV Hiace), and Tata Sumo seats across Nepal highways.',
        summaryNe: 'नेपालभरका राजमार्गमा एसी डिलक्स बस, सोफा सिट र इलेक्ट्रिक माइक्रो (EV गडी) को सिट बुकिङ।',
        descriptionEn: 'Choose day or night departure, boarding point, seat preference, and receive verified conductor contact & boarding pass.',
        descriptionNe: 'दिवा वा रात्री सेवा, चढ्ने स्थान र मनपर्ने सिट छानी तुरुन्त डिजिटल टिकट प्राप्त गर्नुहोस्।',
        priceLabelEn: 'From NPR 750 / Seat',
        priceLabelNe: 'रु. ७५० प्रति सिटबाट',
        baseFeeNpr: 750,
        imageUrl: '/src/assets/images/booking_ev_bus_nepal_1796465988254.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-BUS-EV',
        highlightsJson: JSON.stringify(['EV Micro / Hiace & AC Bus', 'Prithvi · East-West · BP Hwy', 'Instant Boarding Pass']),
        sortOrder: 3,
        isFeaturedOnHome: true,
        isActive: true,
      },
      {
        slug: 'whole-gadi-vehicle-reservation',
        division: 'transport_ev',
        titleEn: 'Whole Gadi (Full Vehicle) Charter Reservation',
        titleNe: 'सिंगो गाडी (Whole Gadi) रिजर्भेसन सेवा',
        summaryEn: 'Book full EV Van, Scorpio 4WD, Sedan Car, Coaster, or Tourist Bus for family tours, weddings, or official trips.',
        summaryNe: 'पारिवारिक भ्रमण, विवाह वा कार्यालय यात्राका लागि सिंगो ईभी भ्यान, स्कर्पियो, कार वा टुरिस्ट बस रिजर्भ।',
        descriptionEn: 'Reserve an entire dedicated vehicle with experienced driver, transparent per-day or round-trip pricing, and doorstep pickup.',
        descriptionNe: 'अनुभवी चालक र पारदर्शी भाडादरमा घरदैलो पिकअप सहित सिंगो गाडी रिजर्भेसन सुविधा।',
        priceLabelEn: 'From NPR 4,500 / Trip',
        priceLabelNe: 'रु. ४,५०० प्रति यात्राबाट',
        baseFeeNpr: 4500,
        imageUrl: '/src/assets/images/booking_ev_bus_nepal_1796465988254.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-GADI-RES',
        highlightsJson: JSON.stringify(['EV Micro · Scorpio · Bus', 'Doorstep Pickup & Drop', 'Verified Driver & AC']),
        sortOrder: 4,
        isFeaturedOnHome: true,
        isActive: true,
      },
      {
        slug: 'digital-marketing-ads-booking',
        division: 'marketing',
        titleEn: 'Digital Marketing & Advertising Campaign Booking',
        titleNe: 'डिजिटल मार्केटिङ तथा विज्ञापन बुकिङ प्याकेज',
        summaryEn: 'Targeted Facebook, Instagram, TikTok, YouTube & Google Ads, reel production, and SEO growth campaigns for Nepali businesses.',
        summaryNe: 'नेपाली व्यवसायका लागि फेसबुक, इन्स्टाग्राम, टिकटक, युट्युब र गुगल विज्ञापन, रिल्स र SEO अभियान बुकिङ।',
        descriptionEn: 'Launch measurable ad campaigns with Nepali/English creatives, local district targeting, lead forms, and transparent budget tracking.',
        descriptionNe: 'नेपाली तथा अंग्रेजी विज्ञापन सामग्री, लक्षित जिल्ला र स्पष्ट रिपोर्टिङ सहित व्यवसाय प्रवर्द्धन सेवा।',
        priceLabelEn: 'From NPR 3,500 / Campaign',
        priceLabelNe: 'रु. ३,५०० प्रति अभियानबाट',
        baseFeeNpr: 3500,
        imageUrl: '/src/assets/images/booking_digital_marketing_1796465987162.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-MKT-AD',
        highlightsJson: JSON.stringify(['Meta · TikTok · Google Ads', 'Graphic & Short Video Reels', 'District & Audience Targeting']),
        sortOrder: 5,
        isFeaturedOnHome: true,
        isActive: true,
      },
      {
        slug: 'study-abroad-education-consultant',
        division: 'education',
        titleEn: 'Global Study Abroad Consultant Booking (Any Country)',
        titleNe: 'वैदेशिक अध्ययन परामर्श बुकिङ (कुनै पनि देशका लागि)',
        summaryEn: 'One-on-one university admissions, SOP/documentation, scholarship & visa counseling for USA, Australia, UK, Canada, Japan, Korea, Europe & any country.',
        summaryNe: 'अष्ट्रेलिया, अमेरिका, बेलायत, क्यानडा, जापान, कोरिया, युरोप लगायत कुनै पनि देशमा उच्च शिक्षा, छात्रवृत्ति र भिसा परामर्श।',
        descriptionEn: 'Schedule online video or office counseling covering country comparison, IELTS/PTE/JLPT guidance, bank balance docs, and MoEST NOC readiness.',
        descriptionNe: 'विश्वविद्यालय छनोट, IELTS/PTE तयारी, आर्थिक कागजात र MoEST NOC मार्गदर्शनका लागि विशेषज्ञ परामर्श।',
        priceLabelEn: 'NPR 500 Booking (Adjustable)',
        priceLabelNe: 'रु. ५०० परामर्श बुकिङ',
        baseFeeNpr: 500,
        imageUrl: '/src/assets/images/booking_education_abroad_1796465988178.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-EDU-CONS',
        highlightsJson: JSON.stringify(['Any Country Worldwide', 'Bachelor · Master · PhD · Diploma', 'NOC & Visa Documentation']),
        sortOrder: 6,
        isFeaturedOnHome: true,
        isActive: true,
      },
      {
        slug: 'esewa-all-government-billing',
        division: 'gov_billing',
        titleEn: 'All Government Office Billing Facility (eSewa Included)',
        titleNe: 'सम्पूर्ण सरकारी कार्यालय बिलिङ तथा राजस्व भुक्तानी (इसेवा सहित)',
        summaryEn: 'Pay Traffic Fine (TPRS), e-Passport Revenue, Bluebook/Vehicle Tax, NEA Electricity, Khanepani, Malpot, PSC Exam Fee, IRD Tax & SSF.',
        summaryNe: 'ट्राफिक जरिवाना, राहदानी राजस्व, ब्लुबुक कर, बिजुली, खानेपानी, मालपोत, लोक सेवा शुल्क र करदाता राजस्व भुक्तानी।',
        descriptionEn: 'Submit official voucher numbers, chit numbers, or customer IDs through our unified eSewa Government Billing counter with instant receipt tracking.',
        descriptionNe: 'भौचर नम्बर, चिट नम्बर वा ग्राहक आईडी प्रविष्ट गरी इसेवा मार्फत सम्पूर्ण सरकारी कार्यालयको बिल र राजस्व सुरक्षित बुझाउनुहोस्।',
        priceLabelEn: 'Official Bill + NPR 25 Service',
        priceLabelNe: 'आधिकारिक बिल + रु. २५ सेवा शुल्क',
        baseFeeNpr: 25,
        imageUrl: '/src/assets/images/booking_gov_billing_esewa_1796465988396.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        esewaCode: 'ESW-GOV-ALL',
        highlightsJson: JSON.stringify(['Traffic · Passport · Bluebook', 'NEA · Khanepani · Malpot · PSC', 'Direct eSewa Billing Flow']),
        sortOrder: 7,
        isFeaturedOnHome: true,
        isActive: true,
      },
    ];
    for (const off of seedOfferings) {
      await db
        .insert(bookingOfferings)
        .values(off)
        .onConflictDoNothing({ target: bookingOfferings.slug });
    }
  }

  // Seed e-commerce categories & products if none exist yet
  const existingShopCategories = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(shopCategories);
  if ((existingShopCategories[0]?.count ?? 0) === 0) {
    const seedShopCats = [
      {
        slug: 'gift-items',
        nameEn: 'Gift Items',
        nameNe: 'उपहार सामग्री',
        descriptionEn: 'Curated hampers, festival gift boxes, keepsakes, and corporate gifting sets.',
        descriptionNe: 'सजाइएको उपहार बाकस, चाडपर्व ह्याम्पर र कर्पोरेट गिफ्ट सेटहरू।',
        imageUrl: '/src/assets/images/shop_cat_gifts_toys_1796490723612.jpg',
        accentColor: '#B45309',
        sortOrder: 1,
        isActive: true,
      },
      {
        slug: 'toys-games',
        nameEn: 'Toys & Games',
        nameNe: 'खेलौना तथा खेलकुद',
        descriptionEn: 'Montessori wooden toys, STEM magnetic blocks, puzzles, and kids playsets.',
        descriptionNe: 'बालबालिकाका लागि काठका खेलौना, शैक्षिक ब्लक र पजल सेटहरू।',
        imageUrl: '/src/assets/images/shop_cat_gifts_toys_1796490723612.jpg',
        accentColor: '#0284C7',
        sortOrder: 2,
        isActive: true,
      },
      {
        slug: 'baby-care',
        nameEn: 'Baby Care Products',
        nameNe: 'शिशु हेरचाह सामग्री',
        descriptionEn: 'Organic cotton swaddles, gentle baby lotions, feeding bottles, and diaper care.',
        descriptionNe: 'अर्ग्यानिक बेबी लोसन, नरम कटन र्‍याप र शिशु हेरचाहका सुरक्षित सामानहरू।',
        imageUrl: '/src/assets/images/shop_cat_baby_health_1796490725322.jpg',
        accentColor: '#0D9488',
        sortOrder: 3,
        isActive: true,
      },
      {
        slug: 'health-care',
        nameEn: 'Health Care',
        nameNe: 'स्वास्थ्य सामग्री',
        descriptionEn: 'Digital thermometers, BP monitors, pulse oximeters, first-aid, and wellness kits.',
        descriptionNe: 'डिजिटल थर्मोमिटर, बीपी मोनिटर, अक्सिमिटर र घरेलु स्वास्थ्य उपकरणहरू।',
        imageUrl: '/src/assets/images/shop_cat_baby_health_1796490725322.jpg',
        accentColor: '#159447',
        sortOrder: 4,
        isActive: true,
      },
      {
        slug: 'fashion',
        nameEn: 'Fashion & Apparel',
        nameNe: 'फेसन तथा पहिरन',
        descriptionEn: 'Contemporary casual shirts, Dhaka accents, breathable cottons, and daily wear.',
        descriptionNe: 'आधुनिक पहिरन, कटन सर्ट, ज्याकेट र दैनिक फेसन कलेक्सन।',
        imageUrl: '/src/assets/images/shop_cat_fashion_ladies_1796490724715.jpg',
        accentColor: '#1E293B',
        sortOrder: 5,
        isActive: true,
      },
      {
        slug: 'ladies-items',
        nameEn: 'Ladies Items',
        nameNe: 'महिला विशेष सामग्री',
        descriptionEn: 'Structured leather handbags, pure pashmina shawls, jewelry organizers, and clutches.',
        descriptionNe: 'लेदर ह्यान्डब्याग, शुद्ध पश्मिना सल, गहना र महिला शृङ्गार सामग्री।',
        imageUrl: '/src/assets/images/shop_cat_fashion_ladies_1796490724715.jpg',
        accentColor: '#BE185D',
        sortOrder: 6,
        isActive: true,
      },
      {
        slug: 'home-appliances',
        nameEn: 'Home Appliances',
        nameNe: 'घरायसी उपकरण',
        descriptionEn: 'Digital air fryers, gooseneck electric kettles, vacuum cleaners, and kitchen appliances.',
        descriptionNe: 'एयर फ्रायर, इलेक्ट्रिक केतली, मिक्सर र आधुनिक भान्सा उपकरणहरू।',
        imageUrl: '/src/assets/images/shop_cat_appliances_1796490724565.jpg',
        accentColor: '#334155',
        sortOrder: 7,
        isActive: true,
      },
      {
        slug: 'skincare-beauty',
        nameEn: 'Skincare & Beauty',
        nameNe: 'स्किनकेयर तथा सौन्दर्य',
        descriptionEn: 'Vitamin C luminosity serums, ceramide barrier creams, SPF sunscreen, and cleansers.',
        descriptionNe: 'भिटामिन सी सिरम, मोइस्चराइजर, सनस्क्रिन र छाला हेरचाहका उत्पादनहरू।',
        imageUrl: '/src/assets/images/shop_cat_skincare_1796490725220.jpg',
        accentColor: '#7C3AED',
        sortOrder: 8,
        isActive: true,
      },
      {
        slug: 'electronics-gadgets',
        nameEn: 'Electronics & Gadgets',
        nameNe: 'इलेक्ट्रोनिक्स तथा ग्याजेट',
        descriptionEn: 'Wireless ANC earbuds, GaN fast chargers, smartwatches, and desk accessories.',
        descriptionNe: 'वायरलेस इयरबड, फास्ट चार्जर, स्मार्टवाच र उपयोगी ग्याजेटहरू।',
        imageUrl: '/src/assets/images/hero_nepal_digital_1796396250320.jpg',
        accentColor: '#2563EB',
        sortOrder: 9,
        isActive: true,
      },
      {
        slug: 'organic-pantry',
        nameEn: 'Organic & Daily Pantry',
        nameNe: 'अर्ग्यानिक तथा दैनिक उपभोग्य',
        descriptionEn: 'Himalayan wildflower honey, Ilam orthodox tea, herbal infusions, and local staples.',
        descriptionNe: 'हिमाली मह, इलामको अर्ग्यानिक चिया र स्थानीय प्राकृतिक खाद्य सामग्री।',
        imageUrl: '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg',
        accentColor: '#059669',
        sortOrder: 10,
        isActive: true,
      },
    ];
    for (const sc of seedShopCats) {
      await db
        .insert(shopCategories)
        .values(sc)
        .onConflictDoNothing({ target: shopCategories.slug });
    }
  }

  const existingShopProducts = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(shopProducts);
  if ((existingShopProducts[0]?.count ?? 0) === 0) {
    const seedShopProds = [
      {
        slug: 'himalayan-celebration-gift-hamper',
        categorySlug: 'gift-items',
        sku: 'NS-GFT-101',
        brand: 'Koshi Craft Co.',
        titleEn: 'Himalayan Artisan Celebration Gift Hamper',
        titleNe: 'हिमाली विशेष उत्सव उपहार ह्याम्पर बक्स',
        summaryEn: 'Ribbon-tied kraft box with Orthodox Ilam tea, soy botanical candle, brass keepsake, and greeting card.',
        summaryNe: 'इलामको चिया, सुगन्धित मैनबत्ती र आकर्षक गिफ्ट कार्ड सहितको प्रिमियम उपहार बाकस।',
        descriptionEn: 'Thoughtfully curated in Kathmandu for birthdays, weddings, Dashain/Tihar gifting, and corporate appreciation. Packed inside a rigid keepsake box with silk ribbon and personalized note option.',
        descriptionNe: 'जन्मदिन, विवाह, चाडपर्व र विशेष अवसरमा प्रियजनलाई दिन उपयुक्त प्रिमियम उपहार सेट।',
        priceNpr: 2450,
        originalPriceNpr: 2950,
        stockQty: 32,
        imageUrl: '/src/assets/images/shop_cat_gifts_toys_1796490723612.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        variantsJson: JSON.stringify(['Classic Kraft Box', 'Crimson Festive Wrap', 'Gold Ribbon Deluxe']),
        highlightsJson: JSON.stringify(['Hand-curated local artisan items', 'Complimentary custom greeting note', 'Ready-to-gift keepsake box']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 1,
      },
      {
        slug: 'customized-brass-tea-light-gift-set',
        categorySlug: 'gift-items',
        sku: 'NS-GFT-102',
        brand: 'Patan Heritage',
        titleEn: 'Patan Handcrafted Brass Lantern & Candle Gift Set',
        titleNe: 'पाटन हस्तनिर्मित पित्तलको दियो तथा मैनबत्ती उपहार सेट',
        summaryEn: 'Traditional Nepali brass tealight pair presented in a velvet-lined gift case.',
        summaryNe: 'मखमली बक्समा सजाइएको परम्परागत पित्तलको दियो र सुगन्धित मैनबत्ती सेट।',
        descriptionEn: 'Crafted by Patan metal artisans with protective tarnish coat, ideal for housewarming ceremonies and festive family gifting.',
        descriptionNe: 'गृहप्रवेश तथा चाडपर्वका लागि आकर्षक परम्परागत उपहार।',
        priceNpr: 1850,
        originalPriceNpr: 2200,
        stockQty: 24,
        imageUrl: '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Antique Brass', 'Polished Gold']),
        highlightsJson: JSON.stringify(['Authentic Patan craftsmanship', '6 botanical tealights included', 'Velvet presentation box']),
        isFeatured: false,
        showOnHome: false,
        isActive: true,
        sortOrder: 2,
      },
      {
        slug: 'montessori-wooden-rainbow-stacker',
        categorySlug: 'toys-games',
        sku: 'NS-TOY-201',
        brand: 'LittleKtm Kids',
        titleEn: 'Montessori Wooden Rainbow Ring & Block Playset',
        titleNe: 'मोन्टेसरी काठको इन्द्रेणी रिङ र ब्लक खेलौना सेट',
        summaryEn: 'Non-toxic beechwood early learning stacking toy designed for toddlers ages 1–5.',
        summaryNe: '१ देखि ५ वर्षका बालबालिकाका लागि सुरक्षित र गैर-विषाक्त काठको शैक्षिक खेलौना।',
        descriptionEn: 'Smooth rounded edges finished with water-based child-safe paint. Builds hand-eye coordination, color recognition, and spatial balance without screen time.',
        descriptionNe: 'बालबालिकाको बौद्धिक र शारीरिक सीप विकासमा सहयोगी सुरक्षित खेलौना।',
        priceNpr: 1490,
        originalPriceNpr: 1850,
        stockQty: 45,
        imageUrl: '/src/assets/images/shop_cat_gifts_toys_1796490723612.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Pastel 10-Piece', 'Classic Bright 12-Piece']),
        highlightsJson: JSON.stringify(['BPA-free & child-safe finish', 'Supports motor skills & counting', 'Includes cotton storage pouch']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 3,
      },
      {
        slug: 'stem-magnetic-architect-tiles-64',
        categorySlug: 'toys-games',
        sku: 'NS-TOY-202',
        brand: 'KidSpark STEM',
        titleEn: 'STEM 64-Piece Magnetic Architect Building Tiles',
        titleNe: '६४ पिस म्याग्नेटिक बिल्डिङ ब्लक (STEM खेलौना)',
        summaryEn: 'Translucent 3D magnetic tiles with idea booklet for creative kids ages 3+.',
        summaryNe: '३ वर्षमाथिका बालबालिकाको रचनात्मकता बढाउने रंगीन म्याग्नेटिक ब्लक सेट।',
        descriptionEn: 'Ultrasonically sealed ABS tiles with strong embedded magnets let children construct castles, vehicles, and geometric towers safely.',
        descriptionNe: 'सुरक्षित र बलियो चुम्बकीय ब्लक जसले बालबालिकालाई रचनात्मक निर्माण गर्न सघाउँछ।',
        priceNpr: 2890,
        originalPriceNpr: 3400,
        stockQty: 28,
        imageUrl: '/src/assets/images/shop_cat_gifts_toys_1796490723612.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['64-Piece Starter', '100-Piece Master Box']),
        highlightsJson: JSON.stringify(['Food-grade ABS plastic', 'Rounded safety corners', 'Includes 24-page build guide']),
        isFeatured: false,
        showOnHome: false,
        isActive: true,
        sortOrder: 4,
      },
      {
        slug: 'organic-baby-botanical-care-bundle',
        categorySlug: 'baby-care',
        sku: 'NS-BBY-301',
        brand: 'HimalaBaby Pure',
        titleEn: 'Organic Baby Gentle Lotion, Wash & Muslin Swaddle Kit',
        titleNe: 'अर्ग्यानिक बेबी लोसन, वास र नरम मलमल स्वाडल किट',
        summaryEn: 'Pediatrician-tested oat & chamomile baby lotion + 2 breathable 100% bamboo-cotton wraps.',
        summaryNe: 'शिशुको कोमल छालाका लागि अर्ग्यानिक लोसन र शतप्रतिशत कटन स्वाडल सेट।',
        descriptionEn: 'Zero parabens, zero sulfates, and tear-free formulation paired with ultra-soft breathable muslin cloths ideal for newborns across every season in Nepal.',
        descriptionNe: 'नवजात शिशुको संवेदनशील छालाको सुरक्षाका लागि तयार पारिएको कोमल सेट।',
        priceNpr: 2150,
        originalPriceNpr: 2600,
        stockQty: 38,
        imageUrl: '/src/assets/images/shop_cat_baby_health_1796490725322.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Cream & Sage Set', 'Blush Peach Set']),
        highlightsJson: JSON.stringify(['Dermatologist & pediatrician tested', 'Paraben, sulfate & dye free', '100% organic cotton swaddles']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 5,
      },
      {
        slug: 'newborn-smart-bottle-sterilizer-set',
        categorySlug: 'baby-care',
        sku: 'NS-BBY-302',
        brand: 'MamaNest',
        titleEn: 'Anti-Colic PPSU Baby Feeding Bottle Trio & Brush Kit',
        titleNe: 'एन्टी-कोलिक बेबी फिडिङ बोतल ३ सेट र सरसफाइ ब्रस',
        summaryEn: 'BPA-free heat-resistant feeding bottles (150ml, 240ml, 300ml) with soft silicone nipples.',
        summaryNe: 'सुरक्षित र गन्धरहित बेबी बोतल र नरम सिलिकन निप्पल सेट।',
        descriptionEn: 'Dual-vent anti-colic valve minimizes air intake during feeds. Dishwasher and steam sterilizer safe up to 180°C.',
        descriptionNe: 'शिशुलाई ग्यास र पेट दुख्ने समस्या कम गर्ने आधुनिक एन्टी-कोलिक बोतल।',
        priceNpr: 1790,
        originalPriceNpr: 2100,
        stockQty: 26,
        imageUrl: '/src/assets/images/shop_cat_baby_health_1796490725322.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['3-Bottle Blue', '3-Bottle Rose']),
        highlightsJson: JSON.stringify(['Medical-grade PPSU', 'Dual anti-colic air vents', 'Includes bottle & nipple brush']),
        isFeatured: false,
        showOnHome: false,
        isActive: true,
        sortOrder: 6,
      },
      {
        slug: 'digital-infrared-thermometer-oximeter-kit',
        categorySlug: 'health-care',
        sku: 'NS-HLT-401',
        brand: 'CarePulse Nepal',
        titleEn: 'Contactless Infrared Thermometer & Fingertip Pulse Oximeter',
        titleNe: 'डिजिटल इन्फ्रारेड थर्मोमिटर र पल्स अक्सिमिटर कम्बो',
        summaryEn: '1-second forehead fever check + SpO2/BPM OLED oximeter with carrying pouch and batteries.',
        summaryNe: '१ सेकेन्डमै तापक्रम र अक्सिजन लेभल जाँच गर्ने परिवारमैत्री मेडिकल किट।',
        descriptionEn: 'Essential home health monitoring bundle featuring tricolor fever alert backlight, 32-reading memory, and clinical-grade optical oxygen sensor.',
        descriptionNe: 'घरमै परिवारको तापक्रम, मुटुको धड्कन र अक्सिजन स्तर नाप्ने भरपर्दो सेट।',
        priceNpr: 2650,
        originalPriceNpr: 3250,
        stockQty: 40,
        imageUrl: '/src/assets/images/shop_cat_baby_health_1796490725322.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Combo Kit (Thermometer + Oximeter)', 'Thermometer Only']),
        highlightsJson: JSON.stringify(['1-second instant reading', 'Dual Celsius/Fahrenheit mode', '1-year replacement warranty']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 7,
      },
      {
        slug: 'smart-voice-bp-monitor-adapter',
        categorySlug: 'health-care',
        sku: 'NS-HLT-402',
        brand: 'CarePulse Nepal',
        titleEn: 'Automatic Upper Arm Digital BP Monitor (USB-C + Cuff)',
        titleNe: 'अटोमेटिक डिजिटल ब्लड प्रेसर (BP) मेसिन',
        summaryEn: '99x2 user memory, irregular heartbeat detector, wide comfort cuff (22–42cm), and USB-C power.',
        summaryNe: 'ठूलो डिस्प्ले, मेमोरी र एडजस्टेबल कफ सहितको भरपर्दो बीपी मोनिटर।',
        descriptionEn: 'Clinically validated oscillometric blood pressure monitor built for home senior care with large backlit display and hypertension indicator bar.',
        descriptionNe: 'वृद्धवृद्धा तथा घरपरिवारका लागि नियमित रक्तचाप जाँच गर्न अत्यन्त उपयोगी।',
        priceNpr: 3450,
        originalPriceNpr: 4100,
        stockQty: 22,
        imageUrl: '/src/assets/images/shop_cat_baby_health_1796490725322.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Standard White', 'Large Cuff Edition']),
        highlightsJson: JSON.stringify(['2-person memory storage', 'Includes USB-C cable & 4xAA', 'Storage travel case included']),
        isFeatured: false,
        showOnHome: false,
        isActive: true,
        sortOrder: 8,
      },
      {
        slug: 'ladies-structured-leather-tote-bag',
        categorySlug: 'ladies-items',
        sku: 'NS-LDS-501',
        brand: 'Aabha Studio',
        titleEn: 'Aabha Structured Vegan Leather Ladies Tote & Crossbody',
        titleNe: 'आभा प्रिमियम लेडिज टोट तथा क्रसबडी ह्यान्डब्याग',
        summaryEn: 'Scratch-resistant pebbled finish with padded 14" laptop sleeve, zip clutch, and gold hardware.',
        summaryNe: '१४ इन्च ल्यापटप अट्ने, आकर्षक डिजाइन र भित्री पाउच सहितको प्रिमियम लेडिज ब्याग।',
        descriptionEn: 'Designed for office professionals, university students, and everyday elegance. Water-resistant lining, reinforced handles, and detachable shoulder strap.',
        descriptionNe: 'अफिस, कलेज र दैनिक प्रयोगका लागि अत्यन्तै टिकाउ र स्टाइलिस ब्याग।',
        priceNpr: 3250,
        originalPriceNpr: 3900,
        stockQty: 29,
        imageUrl: '/src/assets/images/shop_cat_fashion_ladies_1796490724715.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Warm Tan Caramel', 'Espresso Brown', 'Classic Midnight Black']),
        highlightsJson: JSON.stringify(['Fits up to 14-inch laptop', 'Includes matching inner zip pouch', 'Detachable adjustable strap']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 9,
      },
      {
        slug: 'kathmandu-cashmere-pashmina-shawl',
        categorySlug: 'ladies-items',
        sku: 'NS-LDS-502',
        brand: 'Pashmina Loom',
        titleEn: 'Hand-Loomed Pure Pashmina & Silk Blend Ladies Shawl',
        titleNe: 'हस्तनिर्मित शुद्ध पश्मिना र सिल्क मिश्रित सल',
        summaryEn: 'Featherlight warm wrap crafted in Kathmandu with hand-twisted tassels and gift sleeve.',
        summaryNe: 'काठमाडौंमा बुनिएको न्यानो, नरम र हल्का पश्मिना सल।',
        descriptionEn: '70% fine Himalayan cashmere blended with 30% mulberry silk for effortless drape across office outfits, sarees, and winter coats.',
        descriptionNe: 'साडी, कुर्ता वा कोटसँग मिलाएर लगाउन मिल्ने आकर्षक र न्यानो सल।',
        priceNpr: 4200,
        originalPriceNpr: 4950,
        stockQty: 18,
        imageUrl: '/src/assets/images/shop_cat_fashion_ladies_1796490724715.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Ivory Pearl', 'Crimson Maroon', 'Sandstone Beige']),
        highlightsJson: JSON.stringify(['Authentic Nepali handloom weave', '200cm x 70cm generous drape', 'Gift envelope included']),
        isFeatured: false,
        showOnHome: false,
        isActive: true,
        sortOrder: 10,
      },
      {
        slug: 'breathable-dhaka-accent-linen-shirt',
        categorySlug: 'fashion',
        sku: 'NS-FSH-601',
        brand: 'Loom & Peak',
        titleEn: 'Contemporary Cotton-Linen Casual Overshirt & Chino Set',
        titleNe: 'कटन-लिनन क्याजुअल सर्ट र ट्राउजर कलेक्सन',
        summaryEn: 'Pre-shrunk breathable organic cotton weave tailored for Nepal’s all-season comfort.',
        summaryNe: 'सबै मौसममा सुहाउँदो नरम र गुणस्तरीय कटन-लिनन फेसन पहिरन।',
        descriptionEn: 'Clean minimalist cut with subtle Palpali inner collar trim, corozo nut buttons, and reinforced double-needle seams.',
        descriptionNe: 'अफिस, यात्रा र क्याजुअल भेटघाटका लागि उपयुक्त आरामदायी र आकर्षक पहिरन।',
        priceNpr: 2290,
        originalPriceNpr: 2750,
        stockQty: 44,
        imageUrl: '/src/assets/images/shop_cat_fashion_ladies_1796490724715.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Olive Sage (M)', 'Olive Sage (L)', 'Sandstone (L)', 'Navy (XL)']),
        highlightsJson: JSON.stringify(['100% pre-shrunk breathable weave', 'Subtle Nepali collar accent', 'Easy machine wash']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 11,
      },
      {
        slug: 'digital-stainless-air-fryer-5l',
        categorySlug: 'home-appliances',
        sku: 'NS-APP-701',
        brand: 'EverestHome',
        titleEn: 'EverestHome 5.5L Digital Touch Air Fryer (1500W)',
        titleNe: 'एभरेष्टहोम ५.५ लिटर डिजिटल टच एयर फ्रायर',
        summaryEn: '85% less oil rapid-air crisper with 8 one-touch presets and non-stick dishwasher-safe basket.',
        summaryNe: '८५% कम तेलमा छिटो र स्वादिष्ट परिकार पकाउने डिजिटल टच एयर फ्रायर।',
        descriptionEn: 'Built for Nepal 220–240V power stability with smart overheat shutoff, LED timer/temperature screen, and viewing window for healthy family meals.',
        descriptionNe: 'नेपालको भोल्टेज अनुकूल, सुरक्षित र कम बिजुली खपत गर्ने आधुनिक भान्सा उपकरण।',
        priceNpr: 8950,
        originalPriceNpr: 10800,
        stockQty: 16,
        imageUrl: '/src/assets/images/shop_cat_appliances_1796490724565.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        variantsJson: JSON.stringify(['Matte Black & Steel 5.5L', 'Brushed Silver 6.5L']),
        highlightsJson: JSON.stringify(['8 smart cooking presets', '220-240V surge-protected', '2-year local service warranty']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 12,
      },
      {
        slug: 'precision-gooseneck-electric-kettle',
        categorySlug: 'home-appliances',
        sku: 'NS-APP-702',
        brand: 'EverestHome',
        titleEn: 'Precision 1.0L Stainless Electric Gooseneck Kettle',
        titleNe: '१ लिटर स्टेनलेस स्टिल इलेक्ट्रिक केतली',
        summaryEn: '304 food-grade steel with auto shut-off, rapid 3-minute boil, and ergonomic pour spout.',
        summaryNe: 'छिटो पानी उमाल्ने र अटो-कट सुविधा सहितको आधुनिक इलेक्ट्रिक केतली।',
        descriptionEn: 'Ideal for Ilam loose-leaf tea, pour-over coffee, and baby bottle warm water prep. Features dry-boil safety sensor and 360° cordless base.',
        descriptionNe: 'चिया, कफी र तातो पानीका लागि सुरक्षित र आकर्षक स्टिल केतली।',
        priceNpr: 3150,
        originalPriceNpr: 3700,
        stockQty: 30,
        imageUrl: '/src/assets/images/shop_cat_appliances_1796490724565.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Matte Charcoal', 'Brushed Steel']),
        highlightsJson: JSON.stringify(['304 food-grade stainless interior', 'Auto boil-dry shutoff', '1200W fast boil base']),
        isFeatured: false,
        showOnHome: false,
        isActive: true,
        sortOrder: 13,
      },
      {
        slug: 'botanical-vitamin-c-luminosity-skincare-duo',
        categorySlug: 'skincare-beauty',
        sku: 'NS-SKN-801',
        brand: 'Surya Botanics',
        titleEn: '15% Vitamin C Luminosity Serum & Ceramide Barrier Cream',
        titleNe: 'भिटामिन सी ग्लो सिरम र सेरामाइड मोइस्चराइजर कम्बो',
        summaryEn: 'Dermatologist-formulated daily brightening serum + deeply hydrating ceramic-jar moisturizer.',
        summaryNe: 'छालालाई चम्किलो र स्वस्थ राख्ने भिटामिन सी सिरम र मोइस्चराइजर सेट।',
        descriptionEn: 'Formulated with stable ethyl ascorbic acid, niacinamide, hyaluronic acid, and Himalayan seabuckthorn extract to fade dullness and protect skin against UV/urban pollution.',
        descriptionNe: 'नेपाली छाला र मौसम सुहाउँदो, पाराबिन र सल्फेट रहित दैनिक स्किनकेयर सेट।',
        priceNpr: 1990,
        originalPriceNpr: 2450,
        stockQty: 50,
        imageUrl: '/src/assets/images/shop_cat_skincare_1796490725220.jpg',
        videoUrl: 'https://www.youtube.com/@NagrikSewa',
        variantsJson: JSON.stringify(['Serum + Cream Duo', '30ml Serum Only', '50g Cream Only']),
        highlightsJson: JSON.stringify(['Fragrance-free & non-comedogenic', 'Brightens dark spots & hydrates', 'Suitable for all skin types']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 14,
      },
      {
        slug: 'anc-wireless-earbuds-pro-nepal',
        categorySlug: 'electronics-gadgets',
        sku: 'NS-ELC-901',
        brand: 'PeakSound',
        titleEn: 'PeakSound ANC Wireless Earbuds (40H Battery + Dual Mic)',
        titleNe: 'पिकसाउन्ड वायरलेस ANC इयरबड (४० घण्टा ब्याट्री)',
        summaryEn: 'Active noise cancellation, crystal clear call mics, IPX5 sweatproof, and USB-C fast charge.',
        summaryNe: 'स्पष्ट आवाज, लामो ब्याट्री ब्याकअप र न्वाइज क्यान्सिलेसन सहितको इयरबड।',
        descriptionEn: 'Built for online classes, remote meetings, and daily commute with low-latency Bluetooth 5.3 and pocket-sized matte charging case.',
        descriptionNe: 'अनलाइन क्लास, मिटिङ र संगीतका लागि उत्कृष्ट वायरलेस इयरबड।',
        priceNpr: 2990,
        originalPriceNpr: 3650,
        stockQty: 35,
        imageUrl: '/src/assets/images/hero_nepal_digital_1796396250320.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Obsidian Black', 'Pearl White']),
        highlightsJson: JSON.stringify(['35dB Active Noise Cancellation', '10-min charge = 3 hours play', '6-month replacement warranty']),
        isFeatured: true,
        showOnHome: true,
        isActive: true,
        sortOrder: 15,
      },
      {
        slug: 'himalayan-wildflower-raw-honey-ilam-tea',
        categorySlug: 'organic-pantry',
        sku: 'NS-PNT-1001',
        brand: 'Mustang & Ilam Co.',
        titleEn: 'Pure Himalayan Raw Wildflower Honey (750g) & Ilam Gold Tea',
        titleNe: 'हिमाली शुद्ध अर्ग्यानिक मह (७५० ग्राम) र इलाम गोल्ड चिया',
        summaryEn: '100% lab-tested unprocessed high-altitude honey paired with first-flush Ilam orthodox tea.',
        summaryNe: 'उच्च पहाडी क्षेत्रको शुद्ध मह र इलामको अर्ग्यानिक अर्थोडक्स चिया।',
        descriptionEn: 'Sourced directly from beekeeping cooperatives in Mustang/Jumla and small tea gardens in Ilam with zero added sugar or preservatives.',
        descriptionNe: 'प्रत्यक्ष किसान सहकारीबाट संकलित शतप्रतिशत प्राकृतिक मह र चिया।',
        priceNpr: 1650,
        originalPriceNpr: 1950,
        stockQty: 60,
        imageUrl: '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg',
        videoUrl: '',
        variantsJson: JSON.stringify(['Honey 750g + Tea 200g Combo', 'Raw Honey 1kg Jar']),
        highlightsJson: JSON.stringify(['Lab-tested zero sugar adulteration', 'Direct farmer cooperative source', 'Sealed glass jar packaging']),
        isFeatured: false,
        showOnHome: true,
        isActive: true,
        sortOrder: 16,
      },
    ];
    for (const sp of seedShopProds) {
      await db
        .insert(shopProducts)
        .values(sp)
        .onConflictDoNothing({ target: shopProducts.slug });
    }
  }

  // Seed Education Course Academy Categories & Courses
  const existingCourseCats = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(courseCategories);
  if ((existingCourseCats[0]?.count ?? 0) === 0) {
    for (const cat of SEED_COURSE_CATEGORIES) {
      await db
        .insert(courseCategories)
        .values(cat)
        .onConflictDoNothing({ target: courseCategories.slug });
    }
  }

  const existingCourses = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(courses);
  if ((existingCourses[0]?.count ?? 0) === 0) {
    for (const c of SEED_COURSES) {
      await db
        .insert(courses)
        .values(c)
        .onConflictDoNothing({ target: courses.slug });
    }
  }

  const starterPartners = [
    {
      uid: 'mentor:loksewa-guide',
      email: 'loksewa.partner@nagriksewa.com',
      fullName: 'Suman Adhikari',
      gender: 'Male',
      address: 'Putalisadak, Kathmandu',
      officeName: 'Public Service Study Circle',
      officeAddress: 'Putalisadak Chowk, Kathmandu-31',
      partnerPosition: 'Senior Civil Service Partner',
      occupationType: 'employee',
      occupationDetailsJson: JSON.stringify({
        position: 'Senior Civil Service Partner',
        officeName: 'Public Service Study Circle',
        officeAddress: 'Putalisadak Chowk, Kathmandu-31',
        employmentSector: 'Government / Civil Service',
      }),
      headline: 'PSC / Lok Sewa Application & Document Verification Partner',
      bio: 'Helping civil service candidates verify citizenship, academic equivalence, and inclusive certificates before online form deadlines.',
      expertise: 'Lok Sewa / PSC Forms, Academic Equivalence, Gazetted & Non-Gazetted Prep',
      avatarUrl: '/src/assets/images/course_loksewa_psc_1796492623619.jpg',
      clientsFound: 148,
      commissionFeeNpr: 42500,
      workDoneCount: 182,
      isPartnerFeatured: true,
      isMentor: true,
      role: 'customer',
    },
    {
      uid: 'mentor:passport-nid',
      email: 'passport.partner@nagriksewa.com',
      fullName: 'Prakriti Shrestha',
      gender: 'Female',
      address: 'Pulchowk, Lalitpur',
      officeName: 'Citizen Help Desk Network',
      officeAddress: 'Jawalakhel Road, Lalitpur-3',
      partnerPosition: 'Documentation Lead Partner',
      occupationType: 'employee',
      occupationDetailsJson: JSON.stringify({
        position: 'Documentation Lead Partner',
        officeName: 'Citizen Help Desk Network',
        officeAddress: 'Jawalakhel Road, Lalitpur-3',
        employmentSector: 'Private Sector',
      }),
      headline: 'e-Passport, National ID (NID) & Vital Registration Partner',
      bio: 'Guiding citizens through DoNIDCR pre-enrollment, BS/AD date alignment, and ward recommendation checklists.',
      expertise: 'e-Passport, National ID (NID), Citizenship & Ward Recommendations',
      avatarUrl: '/src/assets/images/category_citizen_docs_1796396249539.jpg',
      clientsFound: 215,
      commissionFeeNpr: 64000,
      workDoneCount: 249,
      isPartnerFeatured: true,
      isMentor: true,
      role: 'customer',
    },
    {
      uid: 'mentor:business-tax',
      email: 'tax.partner@nagriksewa.com',
      fullName: 'Bibek Thapa',
      gender: 'Male',
      address: 'New Road, Pokhara, Kaski',
      officeName: 'Himalayan SME Advisory Pvt. Ltd.',
      officeAddress: 'Pokhara-8, Chipledhunga, Kaski',
      partnerPosition: 'Managing Partner & Tax Advisor',
      occupationType: 'businessman',
      occupationDetailsJson: JSON.stringify({
        businessName: 'Himalayan SME Advisory Pvt. Ltd.',
        businessAddress: 'Pokhara-8, Chipledhunga, Kaski',
        businessType: 'Consultancy & Professional Services',
        businessRole: 'Managing Partner & Tax Advisor',
      }),
      headline: 'OCR Company Registration, PAN/VAT & Tax Clearance Partner',
      bio: 'Supporting Nepali entrepreneurs, startups, and small businesses with PAN/VAT filings, municipal business registration, and banking docs.',
      expertise: 'Company Registration (OCR), Personal & Business PAN, VAT & Tax Clearance',
      avatarUrl: '/src/assets/images/office_directory_nepal_1796396250525.jpg',
      clientsFound: 174,
      commissionFeeNpr: 89500,
      workDoneCount: 196,
      isPartnerFeatured: true,
      isMentor: true,
      role: 'customer',
    },
    {
      uid: 'mentor:student-counselor',
      email: 'noc.partner@nagriksewa.com',
      fullName: 'Anisha Gurung',
      gender: 'Female',
      address: 'Traffic Chowk, Biratnagar, Morang',
      officeName: 'Eastern Academic & NOC Desk',
      officeAddress: 'Main Road, Biratnagar-7, Morang',
      partnerPosition: 'Education & NOC Partner',
      occupationType: 'employee',
      occupationDetailsJson: JSON.stringify({
        position: 'Education & NOC Partner',
        officeName: 'Eastern Academic & NOC Desk',
        officeAddress: 'Main Road, Biratnagar-7, Morang',
        employmentSector: 'Education & Counseling',
      }),
      headline: 'Foreign Study NOC, TU Transcript & Scholarship Partner',
      bio: 'Helping students prepare MoEST No Objection Certificates, TU migration/transcript requests, and police clearance reports.',
      expertise: 'Foreign Study NOC, TU Transcripts, Police Clearance & Scholarships',
      avatarUrl: '/src/assets/images/booking_education_abroad_1796465988178.jpg',
      clientsFound: 132,
      commissionFeeNpr: 51200,
      workDoneCount: 160,
      isPartnerFeatured: true,
      isMentor: true,
      role: 'customer',
    },
    {
      uid: 'partner:legal-property',
      email: 'land.partner@nagriksewa.com',
      fullName: 'Ramesh Prasad Gyawali',
      gender: 'Male',
      address: 'Milanchowk, Butwal, Rupandehi',
      officeName: 'Lumbini Land & Malpot Facilitation Center',
      officeAddress: 'Hospital Line, Butwal-6, Rupandehi',
      partnerPosition: 'Senior Land & Legal Partner',
      occupationType: 'businessman',
      occupationDetailsJson: JSON.stringify({
        businessName: 'Lumbini Land & Malpot Facilitation Center',
        businessAddress: 'Hospital Line, Butwal-6, Rupandehi',
        businessType: 'Property & Legal Facilitation',
        businessRole: 'Senior Land & Legal Partner',
      }),
      headline: 'Malpot Land Transfer, Lalpurja Verification & Deed Partner',
      bio: 'Assisting citizens across Lumbini Province with Land Revenue (Malpot) file preparation, tax valuation, and municipal house-land clearance.',
      expertise: 'Malpot Transfer, Lalpurja Check, Napi Survey & Municipal Tax Clearance',
      avatarUrl: '/src/assets/images/document_assistance_center_1796396251172.jpg',
      clientsFound: 118,
      commissionFeeNpr: 76000,
      workDoneCount: 141,
      isPartnerFeatured: true,
      isMentor: true,
      role: 'customer',
    },
    {
      uid: 'partner:digital-travel',
      email: 'travel.partner@nagriksewa.com',
      fullName: 'Dipika Chaudhary',
      gender: 'Female',
      address: 'Dhamboji, Nepalgunj, Banke',
      officeName: 'Mid-West Digital Sewa & Travel Hub',
      officeAddress: 'Surkhet Road, Nepalgunj-2, Banke',
      partnerPosition: 'Regional Operations Partner',
      occupationType: 'businessman',
      occupationDetailsJson: JSON.stringify({
        businessName: 'Mid-West Digital Sewa & Travel Hub',
        businessAddress: 'Surkhet Road, Nepalgunj-2, Banke',
        businessType: 'Travel, Ticketing & E-Governance',
        businessRole: 'Regional Operations Partner',
      }),
      headline: 'Driving License, Bluebook Renewal & Domestic Travel Partner',
      bio: 'Providing verified regional support for Yatayat biometric queues, bluebook tax renewal, flight/EV bus ticketing, and utility payments.',
      expertise: 'Driving License Forms, Bluebook Renewal, Flight & EV Bus Booking',
      avatarUrl: '/src/assets/images/booking_flight_nepal_1796465988053.jpg',
      clientsFound: 95,
      commissionFeeNpr: 38400,
      workDoneCount: 127,
      isPartnerFeatured: true,
      isMentor: true,
      role: 'customer',
    },
  ];

  // Ensure all 6 starter Partners exist and have full office/progress fields populated
  for (const m of starterPartners) {
    await db
      .insert(profiles)
      .values(m)
      .onConflictDoNothing({ target: profiles.uid });
    await db
      .update(profiles)
      .set({
        officeName: m.officeName,
        officeAddress: m.officeAddress,
        partnerPosition: m.partnerPosition,
        headline: m.headline,
        avatarUrl: m.avatarUrl,
        clientsFound: m.clientsFound,
        commissionFeeNpr: m.commissionFeeNpr,
        workDoneCount: m.workDoneCount,
        isPartnerFeatured: m.isPartnerFeatured,
      })
      .where(sql`${profiles.uid} = ${m.uid} AND ${profiles.officeName} = ''`);
  }

  // Seed starter mentor profiles & community Q&A/posts if none exist yet
  const existingCommunityPosts = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityPosts);
  if ((existingCommunityPosts[0]?.count ?? 0) === 0) {

    const starterPosts = [
      {
        authorUid: 'mentor:loksewa-guide',
        postType: 'mentor_tip',
        title: '5 Common Mistakes to Avoid on Your PSC / Lok Sewa Online Form',
        content:
          'Before clicking final submit on psconline1.psc.gov.np: (1) Match your English & Devanagari spelling with your Citizenship exactly, (2) Upload clear 300 DPI scanned academic transcripts & character certificates, (3) Verify inclusive group authority stamp & issue date, (4) Check your BS-to-AD DOB conversion, and (5) Save your payment voucher screenshot immediately.',
        topic: 'Lok Sewa / PSC',
        imageUrl: '/src/assets/images/community_mentors_nepal_1796464401292.jpg',
        videoUrl: '',
        isPinned: true,
      },
      {
        authorUid: 'mentor:student-counselor',
        postType: 'question',
        title: 'Question: Can I apply for e-Passport if my National ID card is not printed yet?',
        content:
          'I completed my National ID (NID) biometric enrollment at the District Administration Office yesterday and received the slip with my NIN number, but the physical card has not arrived. Can I book my e-Passport appointment right now?',
        topic: 'Passport & NID',
        imageUrl: '',
        videoUrl: '',
        isPinned: false,
      },
      {
        authorUid: 'mentor:business-tax',
        postType: 'guide',
        title: 'Checklist for New Business PAN + Ward Registration in Nepal',
        content:
          'Starting a small enterprise or consultancy? Start with your personal PAN verification, draft your rental agreement with landlord citizenship copy, register the firm at your local Ward / Municipality, and then complete IRD Business PAN enrollment so your invoices and tax clearance stay compliant from day one.',
        topic: 'Business & Tax',
        imageUrl: '/src/assets/images/category_citizen_docs_1796396249539.jpg',
        videoUrl: '',
        isPinned: false,
      },
    ];

    for (const sp of starterPosts) {
      const [createdPost] = await db.insert(communityPosts).values(sp).returning();
      if (createdPost && sp.postType === 'question') {
        await db.insert(postComments).values({
          postId: createdPost.id,
          authorUid: 'mentor:passport-nid',
          content:
            'Yes! You do not need the physical plastic card to apply for an e-Passport. Your official 10-digit NIN number printed on your NID biometric enrollment slip is sufficient—just make sure your name spelling and BS/AD date of birth match your citizenship certificate exactly.',
          isMentorReply: true,
        });
      }
    }
  }

  // Seed Live Notice Marquee lines if empty (and backfill vacancies marquee notice if absent)
  const existingMarquee = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(marqueeNotices);
  if ((existingMarquee[0]?.count ?? 0) === 0) {
    for (const notice of SEED_MARQUEE_NOTICES) {
      await db.insert(marqueeNotices).values(notice);
    }
  } else {
    const existingVacMarquee = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(eq(marqueeNotices.serviceCategory, 'vacancies'));
    if ((existingVacMarquee[0]?.count ?? 0) === 0) {
      const vacNotice = SEED_MARQUEE_NOTICES.find((n) => n.serviceCategory === 'vacancies');
      if (vacNotice) {
        await db.insert(marqueeNotices).values(vacNotice);
      }
    }
  }

  // Seed Wecare4love Facilities if empty
  const existingWecareFacilities = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareFacilities);
  if ((existingWecareFacilities[0]?.count ?? 0) === 0) {
    for (const fac of SEED_WECARE_FACILITIES) {
      await db
        .insert(wecareFacilities)
        .values(fac)
        .onConflictDoNothing({ target: wecareFacilities.slug });
    }
  }

  // Seed Wecare4love Doctors if empty
  const existingWecareDoctors = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareDoctors);
  if ((existingWecareDoctors[0]?.count ?? 0) === 0) {
    for (const doc of SEED_WECARE_DOCTORS) {
      await db
        .insert(wecareDoctors)
        .values(doc)
        .onConflictDoNothing({ target: wecareDoctors.slug });
    }
  }

  // Seed Wecare4love Blood Donors & Blood Banks if empty
  const existingBloodDonors = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareBloodDonors);
  if ((existingBloodDonors[0]?.count ?? 0) === 0) {
    for (const bd of SEED_WECARE_BLOOD_DONORS) {
      await db.insert(wecareBloodDonors).values(bd);
    }
  }

  // Seed Wecare4love Ambulances if empty
  const existingAmbulances = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareAmbulances);
  if ((existingAmbulances[0]?.count ?? 0) === 0) {
    for (const amb of SEED_WECARE_AMBULANCES) {
      await db
        .insert(wecareAmbulances)
        .values(amb)
        .onConflictDoNothing({ target: wecareAmbulances.vehicleCode });
    }
  }

  // Seed Hero Carousel Photos (>10 fixed-shape service & promotional poster cards) if empty
  const existingHeroPhotos = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(heroCarouselPhotos);
  if ((existingHeroPhotos[0]?.count ?? 0) === 0) {
    for (const photo of SEED_HERO_CAROUSEL_PHOTOS) {
      await db.insert(heroCarouselPhotos).values(photo);
    }
  }

  // Seed Business Near Me Categories if empty
  const existingBizCats = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(businessCategories);
  if ((existingBizCats[0]?.count ?? 0) === 0) {
    for (const cat of SEED_BUSINESS_CATEGORIES) {
      await db
        .insert(businessCategories)
        .values(cat)
        .onConflictDoNothing({ target: businessCategories.slug });
    }
  }

  // Seed Business Near Me Storefronts & Offerings if empty
  const existingBiz = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(localBusinesses);
  if ((existingBiz[0]?.count ?? 0) === 0) {
    const allDist = await db.select().from(districts);
    const distByName = new Map(allDist.map((d) => [d.nameEn.toLowerCase(), d]));
    const slugDistrictHint: Record<string, string> = {
      'hamro-organic-mart-kathmandu': 'kathmandu',
      'techfix-nepal-lalitpur': 'lalitpur',
      'himalayan-harvest-cafe-pokhara': 'kaski',
      'everest-ev-auto-workshop-butwal': 'rupandehi',
      'mithila-print-cyber-sarlahi': 'sarlahi',
      'koshi-boutique-fashion-biratnagar': 'morang',
    };

    for (const biz of SEED_LOCAL_BUSINESSES) {
      const distName = slugDistrictHint[biz.slug] || '';
      const dist = distByName.get(distName);
      const { offerings, ...bizFields } = biz;
      const [insertedBiz] = await db
        .insert(localBusinesses)
        .values({
          ...bizFields,
          provinceId: dist ? dist.provinceId : null,
          districtId: dist ? dist.id : null,
        })
        .onConflictDoNothing({ target: localBusinesses.slug })
        .returning();

      if (insertedBiz && Array.isArray(offerings)) {
        for (let idx = 0; idx < offerings.length; idx++) {
          const off = offerings[idx];
          await db.insert(businessOfferings).values({
            businessId: insertedBiz.id,
            offeringType: off.offeringType,
            categorySlug: biz.categorySlug,
            titleEn: off.titleEn,
            titleNe: off.titleNe,
            descriptionEn: off.descriptionEn,
            descriptionNe: off.descriptionNe,
            priceNpr: off.priceNpr,
            originalPriceNpr: off.originalPriceNpr,
            unitLabel: off.unitLabel,
            stockOrAvailability: off.stockOrAvailability,
            imageUrl: off.imageUrl,
            isFeatured: off.isFeatured,
            isActive: true,
            sortOrder: idx + 1,
          });
        }
      }
    }
  }

  // Backfill Business Near Me marquee notice if missing
  const existingBizMarquee = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(marqueeNotices)
    .where(eq(marqueeNotices.serviceCategory, 'business_near_me'));
  if ((existingBizMarquee[0]?.count ?? 0) === 0) {
    await db.insert(marqueeNotices).values({
      titleEn: 'Business Near Me: Create Your Local Shop or Service Profile & List Products & Prices Across All 77 Districts',
      titleNe: 'नजिकैको व्यवसाय (Business Near Me): आफ्नो स्थानीय पसल वा सेवा प्रोफाइल बनाई सामान र मूल्य सूचीबद्ध गर्नुहोस्',
      serviceCategory: 'business_near_me',
      linkUrl: '/business-near-me',
      highlightColor: '#EA580C',
      sortOrder: 10,
      isActive: true,
    });
  }

  const existingProvinces = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(provinces);
  if ((existingProvinces[0]?.count ?? 0) > 0) {
    return;
  }

  for (const r of SEED_ROLES) {
    await db
      .insert(roles)
      .values(r)
      .onConflictDoNothing({ target: roles.code });
  }

  const provinceMap = new Map<string, number>();
  const districtMap = new Map<string, number>();

  for (const prov of NEPAL_PROVINCES) {
    const [insertedProv] = await db
      .insert(provinces)
      .values({
        code: prov.code,
        nameEn: prov.nameEn,
        nameNe: prov.nameNe,
        capitalEn: prov.capitalEn,
        capitalNe: prov.capitalNe,
        districtCount: prov.districts.length,
      })
      .onConflictDoNothing({ target: provinces.code })
      .returning();

    const provId =
      insertedProv?.id ??
      (
        await db
          .select()
          .from(provinces)
          .where(eq(provinces.code, prov.code))
          .limit(1)
      )[0].id;
    provinceMap.set(prov.code, provId);

    for (const dist of prov.districts) {
      const [insertedDist] = await db
        .insert(districts)
        .values({
          provinceId: provId,
          nameEn: dist.nameEn,
          nameNe: dist.nameNe,
          headquartersEn: dist.hqEn,
          headquartersNe: dist.hqNe,
        })
        .returning();
      districtMap.set(dist.nameEn, insertedDist.id);
    }
  }

  const keyMunicipalities = [
    { district: 'Kathmandu', nameEn: 'Kathmandu Metropolitan City', nameNe: 'काठमाडौँ महानगरपालिका', type: 'Metropolitan', wardCount: 32 },
    { district: 'Kathmandu', nameEn: 'Budhanilkantha Municipality', nameNe: 'बूढानीलकण्ठ नगरपालिका', type: 'Municipality', wardCount: 13 },
    { district: 'Lalitpur', nameEn: 'Lalitpur Metropolitan City', nameNe: 'ललितपुर महानगरपालिका', type: 'Metropolitan', wardCount: 29 },
    { district: 'Bhaktapur', nameEn: 'Bhaktapur Municipality', nameNe: 'भक्तपुर नगरपालिका', type: 'Municipality', wardCount: 10 },
    { district: 'Chitwan', nameEn: 'Bharatpur Metropolitan City', nameNe: 'भरतपुर महानगरपालिका', type: 'Metropolitan', wardCount: 29 },
    { district: 'Makwanpur', nameEn: 'Hetauda Sub-Metropolitan City', nameNe: 'हेटौंडा उपमहानगरपालिका', type: 'Sub-Metropolitan', wardCount: 19 },
    { district: 'Morang', nameEn: 'Biratnagar Metropolitan City', nameNe: 'विराटनगर महानगरपालिका', type: 'Metropolitan', wardCount: 19 },
    { district: 'Sunsari', nameEn: 'Itahari Sub-Metropolitan City', nameNe: 'इटहरी उपमहानगरपालिका', type: 'Sub-Metropolitan', wardCount: 20 },
    { district: 'Jhapa', nameEn: 'Damak Municipality', nameNe: 'दमक नगरपालिका', type: 'Municipality', wardCount: 10 },
    { district: 'Dhanusha', nameEn: 'Janakpurdham Sub-Metropolitan City', nameNe: 'जनकपुरधाम उपमहानगरपालिका', type: 'Sub-Metropolitan', wardCount: 25 },
    { district: 'Parsa', nameEn: 'Birgunj Metropolitan City', nameNe: 'वीरगञ्ज महानगरपालिका', type: 'Metropolitan', wardCount: 32 },
    { district: 'Kaski', nameEn: 'Pokhara Metropolitan City', nameNe: 'पोखरा महानगरपालिका', type: 'Metropolitan', wardCount: 33 },
    { district: 'Rupandehi', nameEn: 'Butwal Sub-Metropolitan City', nameNe: 'बुटवल उपमहानगरपालिका', type: 'Sub-Metropolitan', wardCount: 19 },
    { district: 'Banke', nameEn: 'Nepalgunj Sub-Metropolitan City', nameNe: 'नेपालगञ्ज उपमहानगरपालिका', type: 'Sub-Metropolitan', wardCount: 23 },
    { district: 'Surkhet', nameEn: 'Birendranagar Municipality', nameNe: 'वीरेन्द्रनगर नगरपालिका', type: 'Municipality', wardCount: 16 },
    { district: 'Kailali', nameEn: 'Dhangadhi Sub-Metropolitan City', nameNe: 'धनगढी उपमहानगरपालिका', type: 'Sub-Metropolitan', wardCount: 19 },
    { district: 'Kailali', nameEn: 'Godawari Municipality', nameNe: 'गोदावरी नगरपालिका', type: 'Municipality', wardCount: 12 },
  ];

  const municipalityMap = new Map<string, number>();
  for (const m of keyMunicipalities) {
    const distId = districtMap.get(m.district);
    if (!distId) continue;
    const [insertedMuni] = await db
      .insert(municipalities)
      .values({
        districtId: distId,
        nameEn: m.nameEn,
        nameNe: m.nameNe,
        type: m.type,
        wardCount: m.wardCount,
      })
      .returning();
    municipalityMap.set(m.nameEn, insertedMuni.id);

    for (let w = 1; w <= Math.min(3, m.wardCount); w++) {
      await db.insert(wards).values({
        municipalityId: insertedMuni.id,
        wardNumber: w,
        officeAddressEn: `Ward No. ${w} Office, ${m.nameEn}`,
        officeAddressNe: `वडा नं. ${w} कार्यालय, ${m.nameNe}`,
      });
    }
  }

  const categoryMap = new Map<string, number>();
  for (const cat of SEED_CATEGORIES) {
    const [insertedCat] = await db
      .insert(serviceCategories)
      .values(cat)
      .onConflictDoNothing({ target: serviceCategories.slug })
      .returning();
    const catId =
      insertedCat?.id ??
      (
        await db
          .select()
          .from(serviceCategories)
          .where(eq(serviceCategories.slug, cat.slug))
          .limit(1)
      )[0].id;
    categoryMap.set(cat.slug, catId);
  }

  for (const svc of SEED_SERVICES) {
    const catId = categoryMap.get(svc.categorySlug);
    if (!catId) continue;
    const [insertedSvc] = await db
      .insert(services)
      .values({
        slug: svc.slug,
        categoryId: catId,
        titleEn: svc.titleEn,
        titleNe: svc.titleNe,
        summaryEn: svc.summaryEn,
        summaryNe: svc.summaryNe,
        descriptionEn: svc.descriptionEn,
        descriptionNe: svc.descriptionNe,
        authorityEn: svc.authorityEn,
        authorityNe: svc.authorityNe,
        eligibilityEn: svc.eligibilityEn,
        eligibilityNe: svc.eligibilityNe,
        stepsJson: svc.stepsJson,
        faqJson: svc.faqJson,
        officialUrl: svc.officialUrl,
        govFeeEn: svc.govFeeEn,
        govFeeNe: svc.govFeeNe,
        assistanceFeeNpr: svc.assistanceFeeNpr,
        processingTimeEn: svc.processingTimeEn,
        processingTimeNe: svc.processingTimeNe,
        contactInfo: svc.contactInfo,
        verificationStatus: svc.verificationStatus,
        lastVerifiedDate: svc.lastVerifiedDate,
        isPopular: svc.isPopular,
        isFeatured: svc.isFeatured,
      })
      .onConflictDoNothing({ target: services.slug })
      .returning();

    if (insertedSvc) {
      for (const req of svc.requirements) {
        await db.insert(serviceRequirements).values({
          serviceId: insertedSvc.id,
          titleEn: req.titleEn,
          titleNe: req.titleNe,
          isMandatory: req.isMandatory,
          notesEn: req.notesEn,
          notesNe: req.notesNe,
        });
      }
      for (const src of svc.sources) {
        await db.insert(serviceSources).values({
          serviceId: insertedSvc.id,
          sourceName: src.sourceName,
          sourceUrl: src.sourceUrl,
          checkedAt: src.checkedAt,
        });
      }
    }
  }

  for (const off of SEED_OFFICES) {
    await db
      .insert(offices)
      .values({
        slug: off.slug,
        nameEn: off.nameEn,
        nameNe: off.nameNe,
        officeType: off.officeType,
        provinceId: provinceMap.get(off.provinceCode) ?? null,
        districtId: districtMap.get(off.districtNameEn) ?? null,
        municipalityId:
          off.slug === 'kathmandu-metropolitan-city'
            ? municipalityMap.get('Kathmandu Metropolitan City') ?? null
            : null,
        addressEn: off.addressEn,
        addressNe: off.addressNe,
        phone: off.phone,
        email: off.email,
        website: off.website,
        openingHoursEn: off.openingHoursEn,
        openingHoursNe: off.openingHoursNe,
        servicesOfferedEn: off.servicesOfferedEn,
        servicesOfferedNe: off.servicesOfferedNe,
        verificationStatus: off.verificationStatus,
        isSample: off.isSample,
      })
      .onConflictDoNothing({ target: offices.slug });
  }

  for (const inst of SEED_INSTITUTIONS) {
    await db
      .insert(institutions)
      .values({
        slug: inst.slug,
        nameEn: inst.nameEn,
        nameNe: inst.nameNe,
        sector: inst.sector,
        descriptionEn: inst.descriptionEn,
        descriptionNe: inst.descriptionNe,
        provinceId: provinceMap.get(inst.provinceCode) ?? null,
        districtId: districtMap.get(inst.districtNameEn) ?? null,
        addressEn: inst.addressEn,
        addressNe: inst.addressNe,
        website: inst.website,
        contactPhone: inst.contactPhone,
        contactEmail: inst.contactEmail,
        availableServicesEn: inst.availableServicesEn,
        availableServicesNe: inst.availableServicesNe,
        applicationUrl: inst.applicationUrl,
        openingHours: inst.openingHours,
        verificationStatus: inst.verificationStatus,
      })
      .onConflictDoNothing({ target: institutions.slug });
  }

  for (const vac of SEED_VACANCIES) {
    await db
      .insert(vacancies)
      .values({
        slug: vac.slug,
        titleEn: vac.titleEn,
        titleNe: vac.titleNe,
        organizationEn: vac.organizationEn,
        organizationNe: vac.organizationNe,
        category: vac.category,
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
        qualificationEn: vac.qualificationEn,
        qualificationNe: vac.qualificationNe,
        locationEn: vac.locationEn,
        locationNe: vac.locationNe,
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        salary: vac.salary,
        deadline: vac.deadline,
        publishedDate: vac.publishedDate,
        officialNoticeUrl: vac.officialNoticeUrl,
        applicationUrl: vac.applicationUrl,
        imageUrl: vac.imageUrl || '',
        videoUrl: vac.videoUrl || '',
        contactEmail: vac.contactEmail || '',
        contactPhone: vac.contactPhone || '',
        postedByRole: 'admin',
        postedByName: 'NagrikSewa Verified Desk',
        verificationStatus: vac.verificationStatus,
        isActive: true,
        isFeaturedOnHome: true,
      })
      .onConflictDoNothing({ target: vacancies.slug });

    // Ensure earlier seeded vacancies also receive rich image & description defaults if blank
    await db
      .update(vacancies)
      .set({
        imageUrl: vac.imageUrl || '',
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
      })
      .where(sql`${vacancies.slug} = ${vac.slug} AND (${vacancies.imageUrl} = '' OR ${vacancies.descriptionEn} = '')`);
  }

  for (const item of SEED_NEWS) {
    await db
      .insert(news)
      .values(item)
      .onConflictDoNothing({ target: news.slug });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
