import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, GraduationCap } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';
import { SeoHead } from '../components/SeoHead';

const EDUCATION_TABS = [
  { key: 'admissions', en: 'Admissions', ne: 'भर्ना कार्यक्रम' },
  { key: 'exams', en: 'Examination Forms', ne: 'परीक्षा फारम' },
  { key: 'results', en: 'Results & Certificates', ne: 'नतिजा तथा प्रमाणपत्र' },
  { key: 'scholarships', en: 'Scholarships', ne: 'छात्रवृत्ति' },
  { key: 'universities', en: 'Universities & Boards', ne: 'विश्वविद्यालय र बोर्ड' },
] as const;

const BOARDS_AND_UNIVERSITIES = [
  {
    nameEn: 'National Examinations Board (NEB) — SEE & Grade 11/12',
    nameNe: 'राष्ट्रिय परीक्षा बोर्ड (NEB) — एसईई तथा कक्षा ११/१२',
    url: 'https://neb.gov.np',
    servicesEn: 'SEE & Grade 11/12 registration, exam forms, results, migration, transcript & provisional certificates.',
    servicesNe: 'एसईई र कक्षा ११/१२ दर्ता, परीक्षा फारम, नतिजा, माइग्रेसन, ट्रान्सक्रिप्ट र प्रोभिजनल प्रमाणपत्र।',
  },
  {
    nameEn: 'Tribhuvan University (TU) — B.Ed., BBS, BBA, MBS, M.Ed.',
    nameNe: 'त्रिभुवन विश्वविद्यालय (TU) — B.Ed., BBS, BBA, MBS, M.Ed.',
    url: 'https://tuexam.edu.np',
    servicesEn: 'Bachelor & Master admissions, OCE Balkhu online exam forms, transcripts, migration & equivalence.',
    servicesNe: 'स्नातक र स्नातकोत्तर भर्ना, परीक्षा नियन्त्रण कार्यालय बल्खु अनलाइन फारम, ट्रान्सक्रिप्ट र समकक्षता।',
  },
  {
    nameEn: 'Kathmandu University (KU)',
    nameNe: 'काठमाडौँ विश्वविद्यालय (KU)',
    url: 'https://ku.edu.np',
    servicesEn: 'KUCAT entrance, engineering, medical & management admissions, scholarships & transcripts.',
    servicesNe: 'KUCAT प्रवेश परीक्षा, इन्जिनियरिङ, चिकित्सा र व्यवस्थापन भर्ना, छात्रवृत्ति तथा ट्रान्सक्रिप्ट।',
  },
  {
    nameEn: 'Pokhara University (PoU)',
    nameNe: 'पोखरा विश्वविद्यालय (PoU)',
    url: 'https://pu.edu.np',
    servicesEn: 'BBA, Engineering, Health Sciences admissions, semester exam portals, scholarships & transcripts.',
    servicesNe: 'BBA, इन्जिनियरिङ, स्वास्थ्य विज्ञान भर्ना, सेमेस्टर परीक्षा पोर्टल, छात्रवृत्ति तथा प्रमाणपत्र।',
  },
  {
    nameEn: 'Purbanchal University (PU)',
    nameNe: 'पूर्वाञ्चल विश्वविद्यालय (PU)',
    url: 'https://purbuniv.edu.np',
    servicesEn: 'Undergraduate & graduate admissions, exam forms, academic transcripts & certificates.',
    servicesNe: 'स्नातक र स्नातकोत्तर भर्ना, परीक्षा फारम, शैक्षिक ट्रान्सक्रिप्ट तथा प्रमाणपत्र।',
  },
  {
    nameEn: 'CTEVT — Technical & Vocational Education',
    nameNe: 'प्राविधिक शिक्षा तथा व्यावसायिक तालिम परिषद् (CTEVT)',
    url: 'https://ctevt.org.np',
    servicesEn: 'Pre-diploma, Diploma/PCL admissions, classified scholarships, exam results & certificates.',
    servicesNe: 'प्रि-डिप्लोमा, डिप्लोमा/पीसीएल भर्ना, वर्गीकृत छात्रवृत्ति, परीक्षा नतिजा तथा प्रमाणपत्र।',
  },
];

export function EducationPortalPage() {
  const { t } = useLanguage();
  const { services, news } = useData();
  const [activeTab, setActiveTab] = useState<(typeof EDUCATION_TABS)[number]['key']>('admissions');

  const educationServices = services.filter(
    (s) =>
      s.slug.includes('transcript') ||
      s.slug.includes('noc') ||
      s.slug.includes('teacher')
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <SeoHead
        title={t('Education & University Services Portal', 'शिक्षा तथा विश्वविद्यालय सेवा पोर्टल')}
        description="SEE, NEB, Tribhuvan University, Purbanchal, Pokhara, Kathmandu University, CTEVT admissions, exam forms, transcripts, equivalence, and foreign study NOC."
      />

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 text-xs text-[#159447] font-medium mb-2">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          <span>{t('Nepal Academic & Certification Guide', 'नेपाल शैक्षिक तथा प्रमाणपत्र मार्गदर्शन')}</span>
        </div>
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t('Education & Academic Portal', 'शिक्षा तथा शैक्षिक सेवा पोर्टल')}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
          {t(
            'Explore SEE, NEB (Grade 11–12), Tribhuvan, Pokhara, Purbanchal, Kathmandu University, CTEVT, transcript & equivalence steps, scholarships, and Foreign Study NOC.',
            'एसईई, एनईबी (कक्षा ११ र १२), त्रिभुवन, पोखरा, पूर्वाञ्चल, काठमाडौँ विश्वविद्यालय, CTEVT, ट्रान्सक्रिप्ट, समकक्षता, छात्रवृत्ति र वैदेशिक अध्ययन NOC सम्बन्धी जानकारी।'
          )}
        </p>

        <div className="mt-6 flex flex-wrap gap-1.5 border-t border-slate-100 pt-5">
          {EDUCATION_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-[#102A43] text-white'
                  : 'bg-[#F5F8FC] text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {t(tab.en, tab.ne)}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        {activeTab === 'admissions' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#102A43]">
              {t('Grade 11–12, Bachelor’s & Master’s Admissions', 'कक्षा ११–१२, स्नातक (B.Ed., BBS, BBA) र स्नातकोत्तर (MBS, M.Ed.) भर्ना')}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t(
                'Check official entrance schedules directly from NEB, TU Faculties (Management, Education, Humanities, IoE, IoM), KU, PoU, PU, and CTEVT before paying application fees.',
                'आवेदन शुल्क बुझाउनुअघि एनईबी, त्रिवि संकायहरू, काठमाडौँ, पोखरा, पूर्वाञ्चल विश्वविद्यालय र CTEVT का आधिकारिक प्रवेश परीक्षा तालिका यकिन गर्नुहोस्।'
              )}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {educationServices.map((svc) => (
                <Link
                  key={svc.id}
                  to={`/services/${svc.slug}`}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 hover:border-[#2385D1]"
                >
                  <div className="font-semibold text-sm text-[#102A43]">{t(svc.titleEn, svc.titleNe)}</div>
                  <div className="text-xs text-slate-600 mt-1">{t(svc.summaryEn, svc.summaryNe)}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'exams' && (
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#102A43]">
              {t('Examination Forms & Online Portals', 'परीक्षा फारम तथा अनलाइन पोर्टलहरू')}
            </h2>
            <p className="text-sm text-slate-600">
              {t(
                'Need help formatting scanned photos, symbol numbers, or filling online exam/entrance forms? Submit an assistance request.',
                'फोटो साइज मिलाउन, सिम्बोल नम्बर विवरण जाँच्न वा अनलाइन परीक्षा फारम तयारीमा सहायता चाहिन्छ? सेवा अनुरोध पठाउनुहोस्।'
              )}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/request-service?service=university-transcript-equivalence"
                className="px-4 py-2 bg-[#159447] text-white text-sm font-semibold rounded-lg"
              >
                {t('Request Form Preparation Help', 'फारम तयारी सहायता अनुरोध')}
              </Link>
              <Link
                to="/services/foreign-study-noc"
                className="px-4 py-2 border border-slate-300 text-[#102A43] text-sm font-semibold rounded-lg"
              >
                {t('Foreign Study NOC Guide →', 'वैदेशिक अध्ययन NOC मार्गदर्शन →')}
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'results' && (
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#102A43]">
              {t('Transcripts, Provisional, Migration & Equivalence', 'ट्रान्सक्रिप्ट, प्रोभिजनल, माइग्रेसन र समकक्षता')}
            </h2>
            <p className="text-sm text-slate-600">
              {t(
                'Always verify SEE/NEB results via neb.gov.np and university results/transcripts via the respective Controller of Examinations portal.',
                'एसईई/एनईबी नतिजा neb.gov.np बाट र विश्वविद्यालयको नतिजा तथा ट्रान्सक्रिप्ट सम्बन्धित परीक्षा नियन्त्रण कार्यालयको पोर्टलबाट जाँच गर्नुहोस्।'
              )}
            </p>
            <Link
              to="/services/university-transcript-equivalence"
              className="inline-block px-4 py-2 bg-[#102A43] text-white text-sm font-semibold rounded-lg"
            >
              {t('Open Transcript & Equivalence Checklist', 'ट्रान्सक्रिप्ट र समकक्षता सूची हेर्नुहोस्')}
            </Link>
          </div>
        )}

        {activeTab === 'scholarships' && (
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#102A43]">
              {t('Government & University Scholarships', 'सरकारी तथा विश्वविद्यालय छात्रवृत्ति')}
            </h2>
            <p className="text-sm text-slate-600">
              {t(
                'Check official scholarship calls published by the Ministry of Education (MoEST), UGC Nepal, Medical Education Commission (MEC), CTEVT, and local municipalities.',
                'शिक्षा मन्त्रालय (MoEST), विश्वविद्यालय अनुदान आयोग (UGC), चिकित्सा शिक्षा आयोग (MEC), CTEVT र स्थानीय तहले प्रकाशित गर्ने छात्रवृत्ति सूचना जाँच गर्नुहोस्।'
              )}
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              <a href="https://moest.gov.np" target="_blank" rel="noopener noreferrer" className="text-[#2385D1] hover:underline inline-flex items-center gap-1">
                <span>MoEST Nepal</span><ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a href="https://ugcnepal.edu.np" target="_blank" rel="noopener noreferrer" className="text-[#2385D1] hover:underline inline-flex items-center gap-1">
                <span>UGC Nepal</span><ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {activeTab === 'universities' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BOARDS_AND_UNIVERSITIES.map((uni) => (
              <div key={uni.url} className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <h3 className="font-display font-semibold text-base text-[#102A43]">
                    {t(uni.nameEn, uni.nameNe)}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {t(uni.servicesEn, uni.servicesNe)}
                  </p>
                </div>
                <a
                  href={uni.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2385D1] hover:underline"
                >
                  <span>{uni.url}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Latest Education & General Notices */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {news.slice(0, 3).map((item) => (
          <Link
            key={item.id}
            to={`/news/${item.slug}`}
            className="bg-white border border-slate-200 rounded-xl p-4 hover:border-[#2385D1]"
          >
            <div className="text-xs text-slate-500">{item.category} · {item.publishedDate}</div>
            <div className="font-semibold text-sm text-[#102A43] mt-1">{t(item.titleEn, item.titleNe)}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
