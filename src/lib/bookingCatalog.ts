export type BookingDivision = 'flight' | 'transport_ev' | 'marketing' | 'education' | 'gov_billing';

export interface DivisionMeta {
  key: BookingDivision;
  route: string;
  titleEn: string;
  titleNe: string;
  shortEn: string;
  shortNe: string;
  subtitleEn: string;
  subtitleNe: string;
  accentHex: string;
  surfaceBgClass: string;
  badgeTextClass: string;
  defaultImage: string;
}

export const BOOKING_DIVISIONS: DivisionMeta[] = [
  {
    key: 'flight',
    route: '/flights',
    titleEn: 'National & International Flights',
    titleNe: 'आन्तरिक तथा अन्तर्राष्ट्रिय हवाई टिकट',
    shortEn: 'Flight Tickets',
    shortNe: 'हवाई टिकट',
    subtitleEn: 'Domestic Nepal sectors (KTM, PKR, BWA, BIR, NPG, Lukla) and global routes worldwide.',
    subtitleNe: 'नेपालभरका आन्तरिक विमानस्थल र विश्वभरका अन्तर्राष्ट्रिय हवाई उडान टिकट बुकिङ।',
    accentHex: '#0284C7',
    surfaceBgClass: 'bg-sky-50',
    badgeTextClass: 'text-sky-700',
    defaultImage: '/src/assets/images/booking_flight_nepal_1796465988053.jpg',
  },
  {
    key: 'transport_ev',
    route: '/transport-booking',
    titleEn: 'Bus, EV Gadi & Whole Vehicle Charter',
    titleNe: 'बस, ईभी गाडी र सिंगो गाडी रिजर्भेसन',
    shortEn: 'Bus / EV & Reserve',
    shortNe: 'बस / ईभी रिजर्भेसन',
    subtitleEn: 'Book individual seats on EV Micro/AC Deluxe Bus or reserve a full vehicle with driver.',
    subtitleNe: 'सिट बुकिङ वा परिवार/कार्यालय यात्राका लागि सिंगो गाडी (Whole Gadi) रिजर्भेसन।',
    accentHex: '#159447',
    surfaceBgClass: 'bg-emerald-50',
    badgeTextClass: 'text-emerald-700',
    defaultImage: '/src/assets/images/booking_ev_bus_nepal_1796465988254.jpg',
  },
  {
    key: 'marketing',
    route: '/digital-marketing',
    titleEn: 'Digital Marketing & Ad Campaigns',
    titleNe: 'डिजिटल मार्केटिङ तथा विज्ञापन बुकिङ',
    shortEn: 'Digital Marketing',
    shortNe: 'डिजिटल मार्केटिङ',
    subtitleEn: 'Book Meta/Facebook, TikTok, Google Ads, reel production, and brand growth campaigns.',
    subtitleNe: 'फेसबुक, इन्स्टाग्राम, टिकटक, गुगल विज्ञापन, रिल्स र व्यवसाय प्रवर्द्धन प्याकेज।',
    accentHex: '#7C3AED',
    surfaceBgClass: 'bg-violet-50',
    badgeTextClass: 'text-violet-700',
    defaultImage: '/src/assets/images/booking_digital_marketing_1796465987162.jpg',
  },
  {
    key: 'education',
    route: '/education-abroad',
    titleEn: 'Global Education Consultant (Any Country)',
    titleNe: 'वैदेशिक अध्ययन परामर्श (कुनै पनि देश)',
    shortEn: 'Study Abroad',
    shortNe: 'वैदेशिक अध्ययन',
    subtitleEn: 'University admission, test prep, scholarship & NOC/visa guidance for any country worldwide.',
    subtitleNe: 'अष्ट्रेलिया, अमेरिका, बेलायत, जापान, कोरिया लगायत कुनै पनि देशमा उच्च शिक्षा परामर्श।',
    accentHex: '#D97706',
    surfaceBgClass: 'bg-amber-50',
    badgeTextClass: 'text-amber-700',
    defaultImage: '/src/assets/images/booking_education_abroad_1796465988178.jpg',
  },
  {
    key: 'gov_billing',
    route: '/gov-billing',
    titleEn: 'All Government Office Billing (eSewa Included)',
    titleNe: 'सम्पूर्ण सरकारी कार्यालय बिलिङ (इसेवा सहित)',
    shortEn: 'eSewa Gov Billing',
    shortNe: 'इसेवा सरकारी बिलिङ',
    subtitleEn: 'Pay Traffic Fine, Passport Revenue, Bluebook Tax, NEA, Water, Malpot, PSC, IRD & SSF via eSewa.',
    subtitleNe: 'ट्राफिक जरिवाना, राहदानी, ब्लुबुक कर, बिजुली, खानेपानी, मालपोत, लोक सेवा र राजस्व भुक्तानी।',
    accentHex: '#059669',
    surfaceBgClass: 'bg-teal-50',
    badgeTextClass: 'text-teal-700',
    defaultImage: '/src/assets/images/booking_gov_billing_esewa_1796465988396.jpg',
  },
];

export const NEPAL_AIRPORTS = [
  'Kathmandu (KTM - Tribhuvan Intl)',
  'Pokhara (PKR - Pokhara Intl)',
  'Bhairahawa (BWA - Gautam Buddha Intl)',
  'Biratnagar (BIR)',
  'Nepalgunj (KEP)',
  'Janakpur (JKR)',
  'Dhangadhi (DHI)',
  'Bhadrapur (BDP)',
  'Bharatpur (BHR)',
  'Simara (SIF)',
  'Surkhet (SKH)',
  'Tumlingtar (TMI)',
  'Lukla (LUA)',
  'Jomsom (JMO)',
];

export const INTERNATIONAL_DESTINATIONS = [
  'Dubai (DXB - UAE)',
  'Doha (DOH - Qatar)',
  'Abu Dhabi (AUH - UAE)',
  'Riyadh / Dammam (Saudi Arabia)',
  'Kuala Lumpur (KUL - Malaysia)',
  'Tokyo Narita / Haneda (Japan)',
  'Seoul Incheon (South Korea)',
  'Sydney / Melbourne (Australia)',
  'London Heathrow (UK)',
  'New Delhi / Mumbai (India)',
  'Toronto / Vancouver (Canada)',
  'New York / Dallas (USA)',
  'Bangkok (BKK - Thailand)',
  'Singapore (SIN)',
];

export const VEHICLE_CATEGORIES = [
  { id: 'ev_micro', labelEn: 'Electric Microbus (EV Hiace · 11–14 Seats)', labelNe: 'इलेक्ट्रिक माइक्रो (EV गडी · ११-१४ सिट)', rateSeat: 850, rateCharter: 9500 },
  { id: 'ac_deluxe_bus', labelEn: 'AC Deluxe Tourist Bus (35 Seats)', labelNe: 'एसी डिलक्स टुरिस्ट बस (३५ सिट)', rateSeat: 1100, rateCharter: 22000 },
  { id: 'sofa_bus', labelEn: 'VIP Sofa Seater Night/Day Bus', labelNe: 'भीआईपी सोफा सिट बस', rateSeat: 1600, rateCharter: 28000 },
  { id: 'ev_van', labelEn: 'Electric Family Van / MPV (7 Seats)', labelNe: 'इलेक्ट्रिक फेमिली भ्यान (७ सिट)', rateSeat: 1200, rateCharter: 6500 },
  { id: 'scorpio_4wd', labelEn: 'Scorpio / 4WD Mountain Jeep (7 Seats)', labelNe: 'स्कर्पियो / ४डब्लुडी जीप (७ सिट)', rateSeat: 1350, rateCharter: 11500 },
  { id: 'sedan_car', labelEn: 'Private Sedan / EV Car (4 Seats)', labelNe: 'निजी सेडान / ईभी कार (४ सिट)', rateSeat: 1500, rateCharter: 4500 },
  { id: 'coaster', labelEn: 'Executive Coaster (22 Seats)', labelNe: 'एक्जिक्युटिभ कोस्टर (२२ सिट)', rateSeat: 1250, rateCharter: 18500 },
];

export const STUDY_COUNTRIES = [
  'Australia',
  'United States (USA)',
  'United Kingdom (UK)',
  'Canada',
  'Japan',
  'South Korea',
  'Germany',
  'Finland',
  'Denmark',
  'France',
  'New Zealand',
  'India',
  'UAE / Dubai',
  'Any Other Country (Specify Below)',
];

export const ESEWA_GOV_BILLERS = [
  {
    code: 'traffic_fine',
    nameEn: 'Nepal Traffic Police Fine (TPRS / Chit No.)',
    nameNe: 'नेपाल ट्राफिक प्रहरी जरिवाना (चिट नं.)',
    idLabelEn: 'Traffic Chit / Voucher Number',
    idLabelNe: 'ट्राफिक चिट / भौचर नम्बर',
    defaultFee: 500,
    esewaCategory: 'Traffic Fine Payment',
  },
  {
    code: 'passport_revenue',
    nameEn: 'Department of Passports e-Passport Revenue',
    nameNe: 'राहदानी विभाग (e-Passport) राजस्व',
    idLabelEn: 'EBP / Application Voucher Code',
    idLabelNe: 'EBP / आवेदन भौचर कोड',
    defaultFee: 5000,
    esewaCategory: 'Passport Revenue',
  },
  {
    code: 'bluebook_dotm',
    nameEn: 'DoTM Bluebook Renewal & Vehicle Tax',
    nameNe: 'यातायात व्यवस्था (DoTM) ब्लुबुक र सवारी कर',
    idLabelEn: 'Vehicle No. / Lot & Token ID',
    idLabelNe: 'सवारी नम्बर / टोकन आईडी',
    defaultFee: 2500,
    esewaCategory: 'Bluebook & Vehicle Tax',
  },
  {
    code: 'nea_electricity',
    nameEn: 'Nepal Electricity Authority (NEA) Bill',
    nameNe: 'नेपाल विद्युत प्राधिकरण (NEA) बिजुली बिल',
    idLabelEn: 'SC No. / Customer ID & Counter',
    idLabelNe: 'SC नं. / ग्राहक आईडी र काउन्टर',
    defaultFee: 1200,
    esewaCategory: 'NEA Utility',
  },
  {
    code: 'khanepani_water',
    nameEn: 'Khanepani / KUKL Drinking Water Bill',
    nameNe: 'खानेपानी / केयूकेएल (KUKL) पानी बिल',
    idLabelEn: 'Connection / Customer Code',
    idLabelNe: 'ग्राहक संकेत नम्बर',
    defaultFee: 450,
    esewaCategory: 'Khanepani Utility',
  },
  {
    code: 'loksewa_psc',
    nameEn: 'Lok Sewa Aayog (PSC) / TSC Exam Fee',
    nameNe: 'लोक सेवा आयोग (PSC) / शिक्षक सेवा परीक्षा शुल्क',
    idLabelEn: 'Master ID / Payment Token Number',
    idLabelNe: 'मास्टर आईडी / भुक्तानी टोकन नं.',
    defaultFee: 700,
    esewaCategory: 'PSC / Government Exam',
  },
  {
    code: 'ird_tax',
    nameEn: 'Inland Revenue (IRD) Tax / PAN / VAT Voucher',
    nameNe: 'आन्तरिक राजस्व (IRD) कर / प्यान / भ्याट भौचर',
    idLabelEn: 'E-TDS / Tax Submission Voucher No.',
    idLabelNe: 'ई-टीडीएस / कर भौचर नम्बर',
    defaultFee: 1000,
    esewaCategory: 'IRD Revenue',
  },
  {
    code: 'malpot_land',
    nameEn: 'Malpot / Land Revenue & Property Tax',
    nameNe: 'मालपोत / भूमि तथा घरजग्गा कर',
    idLabelEn: 'Kitta / Ward Tax Voucher ID',
    idLabelNe: 'कित्ता / वडा कर भौचर आईडी',
    defaultFee: 800,
    esewaCategory: 'Land & Municipal Revenue',
  },
  {
    code: 'ssf_contribution',
    nameEn: 'Social Security Fund (SSF) Contribution',
    nameNe: 'सामाजिक सुरक्षा कोष (SSF) योगदान भुक्तानी',
    idLabelEn: 'Employer / SSID Submission Code',
    idLabelNe: 'रोजगारदाता / SSID कोड',
    defaultFee: 3000,
    esewaCategory: 'Social Security Fund',
  },
  {
    code: 'municipal_ward',
    nameEn: 'Municipality / Ward Business & Citizen Tax',
    nameNe: 'नगरपालिका / वडा व्यवसाय तथा पञ्जीकरण राजस्व',
    idLabelEn: 'Municipality Tax / Ward Invoice No.',
    idLabelNe: 'नगरपालिका कर / रसिद नम्बर',
    defaultFee: 600,
    esewaCategory: 'Local Government Tax',
  },
];

export function getDivisionMeta(division: string): DivisionMeta {
  return (
    BOOKING_DIVISIONS.find((d) => d.key === division) || BOOKING_DIVISIONS[0]
  );
}
