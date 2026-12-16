import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Car,
  Factory,
  FileEdit,
  FileText,
  GraduationCap,
  HeartPulse,
  Home,
  IdCard,
  Landmark,
  MapPin,
  Plane,
  ShieldCheck,
  Sprout,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useData, type ServiceItem } from '../../context/DataContext';
import { useLanguage } from '../../context/LanguageContext';
import { SafeImage } from '../SafeImage';

export interface HomeServiceGroupDef {
  key: string;
  titleNe: string;
  titleEn: string;
  descNe: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
  photoUrl: string;
  badgeText: string;
  keywords: RegExp;
  applyRoute: string;
}

const SERVICE_DIRECTORY_16: HomeServiceGroupDef[] = [
  {
    key: 'citizenship-civil',
    titleNe: 'नागरिकता तथा घटना दर्ता',
    titleEn: 'Citizenship & Civil Registration',
    descNe: 'नागरिकता प्रमाणपत्र, जन्म, विवाह, बसाइँसराइ दर्ता',
    descEn: 'Citizenship certificate, birth, marriage & migration records',
    icon: UserCheck,
    photoUrl: '/src/assets/images/doc_nagarikta_nepal_1797236951719.jpg',
    badgeText: 'DAO / NAGARIKTA',
    keywords: /citizenship|nagarikta|birth|marriage|death|vital|civil|नागरिकता|जन्म|विवाह/i,
    applyRoute: '/request-service?docCode=citizenship#apply-form',
  },
  {
    key: 'national-id',
    titleNe: 'राष्ट्रिय परिचयपत्र (NID)',
    titleEn: 'National ID (NID)',
    descNe: 'NID अनलाइन पूर्व-दर्ता, मिति बुकिङ र विवरण सुधार',
    descEn: 'DONIDCR National ID pre-enrollment & appointment support',
    icon: IdCard,
    photoUrl: '/src/assets/images/doc_nid_nepal_1797236952672.jpg',
    badgeText: 'NID CARD',
    keywords: /national id|nid|parichaya|donidcr|राष्ट्रिय परिचयपत्र/i,
    applyRoute: '/request-service?docCode=national_id#apply-form',
  },
  {
    key: 'passport',
    titleNe: 'विद्युतीय राहदानी (Passport)',
    titleEn: 'e-Passport Services',
    descNe: 'नयाँ राहदानी, नवीकरण, हराएको पासपोर्ट अनलाइन फारम',
    descEn: 'New e-Passport, renewal & lost passport pre-enrollment',
    icon: Plane,
    photoUrl: '/src/assets/images/doc_epassport_nepal_1797236953409.jpg',
    badgeText: 'e-PASSPORT',
    keywords: /passport|rahadani|emrtds|राहदानी|पासपोर्ट/i,
    applyRoute: '/request-service?docCode=passport#apply-form',
  },
  {
    key: 'driving-transport',
    titleNe: 'सवारी चालक अनुमतिपत्र र यातायात',
    titleEn: 'Driving Licence & Transport',
    descNe: 'नयाँ लाइसेन्स, वर्ग थप, नवीकरण र ब्लुबुक सवारी कर',
    descEn: 'Smart license trial form, renewal & vehicle bluebook tax',
    icon: Car,
    photoUrl: '/src/assets/images/driving_license_nepal_1797240621046.jpg',
    badgeText: 'SMART LICENSE',
    keywords: /driv|licen|transport|bluebook|vehicle|dotm|लाइसन्स|लाइसेन्स|यातायात|ब्लुबुक/i,
    applyRoute: '/request-service?docCode=driving_license#apply-form',
  },
  {
    key: 'pan-tax',
    titleNe: 'प्यान (PAN) तथा कर सेवा',
    titleEn: 'PAN & Tax Services',
    descNe: 'व्यक्तिगत प्यान, व्यावसायिक प्यान, VAT र कर चुक्ता',
    descEn: 'Personal/Business PAN registration, IRD & tax clearance',
    icon: FileText,
    photoUrl: '/src/assets/images/booking_gov_billing_esewa_1796465988396.jpg',
    badgeText: 'IRD PAN & TAX',
    keywords: /pan|tax|vat|ird|ssf|epf|cit|प्यान|कर|राजस्व/i,
    applyRoute: '/request-service?docCode=pan_card#apply-form',
  },
  {
    key: 'foreign-labour-noc',
    titleNe: 'वैदेशिक रोजगार (FEIMS) र NOC',
    titleEn: 'Foreign Employment & NOC',
    descNe: 'श्रम स्वीकृति (FEIMS) तथा वैदेशिक अध्ययन NOC अनलाइन फारम',
    descEn: 'DoFE Foreign Labour Permit (FEIMS) & MoEST Study NOC',
    icon: Award,
    photoUrl: '/src/assets/images/booking_flight_nepal_1796465988053.jpg',
    badgeText: 'FEIMS / NOC',
    keywords: /feims|labour|foreign|noc|श्रम|वैदेशिक/i,
    applyRoute: '/request-service?docCode=foreign_noc#apply-form',
  },
  {
    key: 'education-tu-neb',
    titleNe: 'शिक्षा, TU, NEB, नतिजा र समकक्षता',
    titleEn: 'Education, TU, NEB & Equivalency',
    descNe: 'त्रिवि ट्रान्सक्रिप्ट, माइग्रेसन, NEB र NOC सेवा',
    descEn: 'TU registration, transcripts, NEB, equivalency & results',
    icon: GraduationCap,
    photoUrl: '/src/assets/images/booking_education_abroad_1796465988178.jpg',
    badgeText: 'TU / NEB',
    keywords: /tu|neb|education|transcript|migration|equivalency|noc|see|शिक्षा|त्रिवि|समकक्षता/i,
    applyRoute: '/request-service?docCode=academic_plus2#apply-form',
  },
  {
    key: 'scholarships-admission',
    titleNe: 'छात्रवृत्ति तथा भर्ना आवेदन',
    titleEn: 'Scholarships & Admission',
    descNe: 'MEC CEE, CTEVT, प्रवेश परीक्षा तथा छात्रवृत्ति फारम',
    descEn: 'University entrance forms, CTEVT & government scholarships',
    icon: BadgeCheck,
    photoUrl: '/src/assets/images/document_assistance_center_1796396251172.jpg',
    badgeText: 'SCHOLARSHIPS',
    keywords: /scholar|admission|entrance|cee|ctevt|mec|छात्रवृत्ति|भर्ना/i,
    applyRoute: '/request-service?docCode=academic_higher&docType=Scholarships%20%26%20Admission%20Form#apply-form',
  },
  {
    key: 'police-clearance',
    titleNe: 'प्रहरी चारित्रिक प्रमाणपत्र',
    titleEn: 'Police Clearance Report',
    descNe: 'नेपाल प्रहरी अनलाइन चारित्रिक प्रमाणपत्र (OPCR) आवेदन',
    descEn: 'Nepal Police Online Police Clearance Certificate (OPCR)',
    icon: ShieldCheck,
    photoUrl: '/src/assets/images/civic_notice_bulletin_1796464403091.jpg',
    badgeText: 'OPCR POLICE',
    keywords: /police|clearance|opcr|character|प्रहरी|चारित्रिक|पुलिस/i,
    applyRoute: '/request-service?docCode=police_clearance#apply-form',
  },
  {
    key: 'land-property',
    titleNe: 'जग्गा, मालपोत र नापी सेवा',
    titleEn: 'Land & Property Services',
    descNe: 'लालपुर्जा, मेरो कित्ता नक्सा, रोक्का र मालपोत कर',
    descEn: 'Lalpurja records, Mero Kitta survey map & land tax',
    icon: MapPin,
    photoUrl: '/src/assets/images/doc_lalpurja_nepal_1797236954580.jpg',
    badgeText: 'LALPURJA / MALPOT',
    keywords: /land|property|lalpurja|malpot|kitta|survey|जग्गा|मालपोत|लालपुर्जा|नापी/i,
    applyRoute: '/request-service?docCode=lalpurja#apply-form',
  },
  {
    key: 'business-registration',
    titleNe: 'व्यवसाय तथा पसल दर्ता',
    titleEn: 'Business Registration',
    descNe: 'घरेलु तथा साना उद्योग, वडा र स्थानीय पसल दर्ता',
    descEn: 'Local shop permits, cottage registration & renewal',
    icon: Building2,
    photoUrl: '/src/assets/images/biz_grocery_mart_nepal_1796644320189.jpg',
    badgeText: 'BUSINESS PERMIT',
    keywords: /business|firm|shop|banijya|घरेलु|व्यवसाय|पसल/i,
    applyRoute: '/request-service?docCode=pan_card&docType=Business%20%26%20Shop%20Registration#apply-form',
  },
  {
    key: 'company-industry',
    titleNe: 'कम्पनी तथा उद्योग दर्ता',
    titleEn: 'Company & Industry',
    descNe: 'कम्पनी रजिष्ट्रार कार्यालय (OCR), EXIM र e-GP सेवा',
    descEn: 'OCR Pvt/Public company registration, EXIM & industry permits',
    icon: Factory,
    photoUrl: '/src/assets/images/office_directory_nepal_1796396250525.jpg',
    badgeText: 'OCR COMPANY',
    keywords: /company|ocr|industry|exim|egp|कम्पनी|उद्योग/i,
    applyRoute: '/request-service?docCode=other&docType=Company%20%26%20Industry%20Registration%20(OCR)#apply-form',
  },
  {
    key: 'health-public',
    titleNe: 'स्वास्थ्य तथा सार्वजनिक सेवा',
    titleEn: 'Health & Public Services',
    descNe: 'राष्ट्रिय स्वास्थ्य बीमा (HIB), अस्पताल टिकट र सामाजिक सुरक्षा',
    descEn: 'Health Insurance Board (HIB), OPD & social security cards',
    icon: HeartPulse,
    photoUrl: '/src/assets/images/category_citizen_docs_1796396249539.jpg',
    badgeText: 'HIB HEALTH',
    keywords: /health|hib|hospital|insurance|disability|senior|स्वास्थ्य|बीमा/i,
    applyRoute: '/request-service?docCode=health_welfare_id#apply-form',
  },
  {
    key: 'agriculture',
    titleNe: 'कृषि तथा पशुपालन सेवा',
    titleEn: 'Agriculture Services',
    descNe: 'किसान सूचीकरण, कृषि अनुदान, बीउ/मल र कृषि बीमा',
    descEn: 'Farmer listing, subsidies, livestock & crop insurance',
    icon: Sprout,
    photoUrl: '/src/assets/images/agriculture_service_nepal_1797240621257.jpg',
    badgeText: 'AGRICULTURE',
    keywords: /agri|farm|livestock|crop|krishi|कृषि|किसान|पशुपालन/i,
    applyRoute: '/request-service?docCode=other&docType=Agriculture%20%26%20Farmer%20Subsidy%20Service#apply-form',
  },
  {
    key: 'local-government',
    titleNe: 'स्थानीय तह तथा वडा सेवा',
    titleEn: 'Local Government & Ward Services',
    descNe: 'वडा सिफारिस, नाता प्रमाणित, बसोबास र स्थानीय कर',
    descEn: 'Ward recommendation letters, relationship & residency certificates',
    icon: Home,
    photoUrl: '/src/assets/images/community_mentors_nepal_1796464401292.jpg',
    badgeText: 'WARD / PALIKA',
    keywords: /ward|local|municipality|palika|recommendation|वडा|पालिका|सिफारिस/i,
    applyRoute: '/request-service?docCode=vital_registration#apply-form',
  },
  {
    key: 'other-online-forms',
    titleNe: 'अन्य अनलाइन फारम तथा सहायता',
    titleEn: 'Other Online Forms & Assistance',
    descNe: 'हवाई टिकट, सरकारी बिल भुक्तानी, निवेदन र कागजात तयारी',
    descEn: 'Flight booking, utility/gov bills, typing & custom document help',
    icon: FileEdit,
    photoUrl: '/src/assets/images/service_flight_ticket_nepal_1797075523069.jpg',
    badgeText: 'ONLINE FORMS',
    keywords: /flight|bill|esewa|document|cv|translation|application|टिकट|कागजात|अन्य/i,
    applyRoute: '/request-service?docCode=other#apply-form',
  },
];

export function HomeServicesDirectorySection() {
  const { services } = useData();
  const { t, lang } = useLanguage();

  const groupedServices = useMemo(() => {
    const map = new Map<string, ServiceItem[]>();
    for (const g of SERVICE_DIRECTORY_16) {
      const matched = services.filter((s) =>
        g.keywords.test(`${s.titleEn} ${s.titleNe} ${s.summaryEn} ${s.authorityEn} ${s.slug}`)
      );
      map.set(g.key, matched);
    }
    return map;
  }, [services]);

  return (
    <section
      id="all-services-directory"
      className="bg-[#F0F2F5] border-b border-[#CED0D4] py-10 sm:py-12"
      aria-label={t('All Services Directory', 'सम्पूर्ण सेवा निर्देशिका')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="bg-white border border-[#CED0D4] rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
              <Landmark className="w-5 h-5" aria-hidden="true" />
              <span>{t('16 Citizen Service Categories', '१६ प्रमुख नागरिक सेवा क्षेत्रहरू')}</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#050505]">
              {t('All Services Directory', 'सम्पूर्ण सरकारी तथा अनलाइन सेवा निर्देशिका')}
            </h2>
            <p className="text-[15.5px] sm:text-[17px] text-[#65676B] max-w-3xl leading-relaxed">
              {t(
                'Click any service picture or card below to go directly to that service page to upload your documents or apply online.',
                'कुनै पनि सेवाको फोटो वा कार्डमा थिचेर सिधै त्यस सेवाको कागजात अपलोड तथा आवेदन पृष्ठमा जानुहोस्।'
              )}
            </p>
          </div>

          <Link
            to="/services"
            className="min-h-[50px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[15px] sm:text-base font-extrabold shrink-0 shadow-sm transition-colors"
          >
            <span>{t('Open Full Catalog', 'पूर्ण सेवा सूची खोल्नुहोस्')}</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>

        {/* 16 Service Category Photo + Icon Cards — Direct Link to Upload / Apply */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICE_DIRECTORY_16.map((grp) => {
            const Icon = grp.icon;
            const count = (groupedServices.get(grp.key) || []).length;

            return (
              <Link
                key={grp.key}
                to={grp.applyRoute}
                className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-all group"
              >
                <div>
                  {/* Realistic Service Photo + Icon Badge Overlay */}
                  <div className="relative aspect-[16/10] bg-[#1877F2]/10 overflow-hidden border-b border-[#CED0D4]">
                    <SafeImage
                      src={grp.photoUrl}
                      alt={lang === 'ne' ? grp.titleNe : grp.titleEn}
                      fallbackTitle={grp.titleEn}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                    {/* Top Icon + Service Code Pill */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="w-11 h-11 rounded-xl bg-white/95 text-[#1877F2] shadow-md flex items-center justify-center border border-[#CED0D4]">
                        <Icon className="w-6 h-6" aria-hidden="true" />
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#1877F2] text-white text-[11px] font-extrabold tracking-wide shadow-md">
                        {grp.badgeText}
                      </span>
                    </div>

                    {/* Bottom Count Label on Photo */}
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                      <span className="text-xs font-extrabold tracking-wide drop-shadow-xs">
                        {count > 0
                          ? t(`${count} Verified Guides`, `${count} प्रमाणित सेवा`)
                          : t('Direct Online Apply', 'सिधै अनलाइन आवेदन')}
                      </span>
                    </div>
                  </div>

                  {/* Card Text Body */}
                  <div className="p-4 sm:p-5 space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Icon className="w-5 h-5 text-[#1877F2] shrink-0 mt-0.5" aria-hidden="true" />
                      <h3 className="font-display font-extrabold text-[17px] sm:text-lg text-[#050505] group-hover:text-[#1877F2] leading-snug">
                        {lang === 'ne' ? grp.titleNe : grp.titleEn}
                      </h3>
                    </div>
                    <p className="text-sm text-[#65676B] line-clamp-2 leading-relaxed">
                      {lang === 'ne' ? grp.descNe : grp.descEn}
                    </p>
                  </div>
                </div>

                {/* Large Colorful Apply / Upload Action Footer */}
                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1">
                  <div className="min-h-[46px] w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#1877F2] group-hover:bg-[#166FE5] text-white text-sm sm:text-[15px] font-extrabold transition-colors shadow-xs">
                    <span className="inline-flex items-center gap-2">
                      <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('Upload & Apply', 'अपलोड र आवेदन')}</span>
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
