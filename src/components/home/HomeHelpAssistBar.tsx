import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Compass,
  Headphones,
  HelpCircle,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  Sparkles,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLanguage } from '../../context/LanguageContext';
import { HomeOnePageModal } from './HomeOnePageModal';

interface HomeHelpAssistBarProps {
  guidedMode: boolean;
  onToggleGuidedMode: () => void;
}

const HOW_TO_GUIDES = [
  {
    id: 'nid-passport',
    titleNe: 'राष्ट्रिय परिचयपत्र / पासपोर्ट फारम कसरी भर्ने?',
    titleEn: 'How to apply for National ID or e-Passport?',
    stepsNe: [
      '१. सक्कल नागरिकता प्रमाणपत्र र हालसालै खिचेको फोटो तयार राख्नुहोस्।',
      '२. राष्ट्रिय परिचयपत्र पोर्टल (donidcr.gov.np) वा राहदानी विभागको पोर्टलबाट अनलाइन फारम र मिति छान्नुहोस्।',
      '३. आफैं भर्न गाह्रो भए नागरिक सेवाबाट "सहायता अनुरोध" थिचेर सहयोग लिनुहोस्।',
    ],
    stepsEn: [
      '1. Keep your original Nepali Citizenship card ready.',
      '2. Fill the online pre-enrollment form and book an appointment date on the official portal.',
      '3. Need help filling forms? Click Request Assistance and our team prepares your draft accurately.',
    ],
    to: '/request-service',
  },
  {
    id: 'driving-licence',
    titleNe: 'स्मार्ट ड्राइभिङ लाइसेन्स अनलाइन फारम कसरी भर्ने?',
    titleEn: 'How to apply for Smart Driving Licence?',
    stepsNe: [
      '१. applydlnew.dotm.gov.np मा गएर मोबाइल नम्बर OTP बाट लगइन गर्नुहोस्।',
      '२. सवारी वर्ग (A/K वा B), नजिकको यातायात कार्यालय र बायोमेट्रिक मिति छान्नुहोस्।',
      '३. तोकिएको मितिमा यातायात कार्यालयमा कागजात सहित उपस्थित हुनुहोस्।',
    ],
    stepsEn: [
      '1. Sign in at applydlnew.dotm.gov.np using your mobile OTP.',
      '2. Select vehicle category (A/K/B), nearest TMO office, and biometric visit slot.',
      '3. Visit the Transport Office on the scheduled date with original documents.',
    ],
    to: '/transport',
  },
  {
    id: 'pan-card',
    titleNe: 'व्यक्तिगत प्यान (PAN) कसरी बनाउने?',
    titleEn: 'How to register Personal PAN?',
    stepsNe: [
      '१. आन्तरिक राजस्व विभाग (taxpayerportalb.ird.gov.np) बाट Submission Number लिनुहोस्।',
      '२. नागरिकता, फोटो र ठेगाना विवरण भरेर फारम सबमिट गर्नुहोस्।',
      '३. अनलाइन स्वीकृति वा कर कार्यालयबाट प्यान कार्ड प्राप्त गर्नुहोस्।',
    ],
    stepsEn: [
      '1. Generate a Submission Number on IRD Taxpayer Portal.',
      '2. Enter citizenship details, address, and upload photo.',
      '3. Submit online or verify at your nearest Inland Revenue Office.',
    ],
    to: '/business-tax',
  },
  {
    id: 'near-me',
    titleNe: 'नजिकैको पसल वा सेवा कसरी खोज्ने?',
    titleEn: 'How to find local shops & products near me?',
    stepsNe: [
      '१. माथि "मेरो स्थान प्रयोग गर्नुहोस्" वा आफ्नो प्रदेश र जिल्ला छान्नुहोस्।',
      '२. सूची वा नक्सा दृश्यमा पसल हेर्नुहोस् र सामानको मूल्य तुलना गर्नुहोस्।',
      '३. सिधै फोन वा सोधपुछ फारम मार्फत पसलेसँग सम्पर्क गर्नुहोस्।',
    ],
    stepsEn: [
      '1. Click Use My Location or choose your Province/District above.',
      '2. Switch between List or Map View to compare shop prices.',
      '3. Call or send an inquiry directly to the local business.',
    ],
    to: '/business-near-me',
  },
];

export function HomeHelpAssistBar({ guidedMode, onToggleGuidedMode }: HomeHelpAssistBarProps) {
  const { siteSettings } = useData();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [openGuideId, setOpenGuideId] = useState<string>(HOW_TO_GUIDES[0].id);

  // Voice Search state (Web Speech API with safe fallback)
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceNotice, setVoiceNotice] = useState('');

  const cleanPhone = (siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, '');

  const handleVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice(
        t(
          'Voice search is not supported in this browser. Please use the Search Service bar at the top.',
          'यस ब्राउजरमा आवाज खोजी उपलब्ध छैन। कृपया माथिको सेवा खोज बार प्रयोग गर्नुहोस्।'
        )
      );
      return;
    }

    if (listening) return;
    setVoiceNotice('');
    setListening(true);

    try {
      const recognition = new SpeechRec();
      recognition.lang = lang === 'ne' ? 'ne-NP' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: any) => {
        const spoken = String(event?.results?.[0]?.[0]?.transcript || '').trim();
        setListening(false);
        if (spoken) {
          setVoiceTranscript(spoken);
          navigate(`/services?q=${encodeURIComponent(spoken)}`);
        }
      };

      recognition.onerror = () => {
        setListening(false);
        setVoiceNotice(
          t(
            'Could not capture voice clearly. Please try again or type your search.',
            'आवाज स्पष्ट सुनिएन। कृपया पुनः प्रयास गर्नुहोस् वा टाइप गरेर खोज्नुहोस्।'
          )
        );
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognition.start();
    } catch {
      setListening(false);
      setVoiceNotice(t('Microphone access unavailable.', 'माइक्रोफोन अनुमति उपलब्ध छैन।'));
    }
  };

  const faqs = [
    {
      qNe: 'के नागरिक सेवा (NagrikSewa) नेपाल सरकारको आधिकारिक वेबसाइट हो?',
      qEn: 'Is NagrikSewa an official Government of Nepal website?',
      aNe: 'होइन। नागरिक सेवा एक स्वतन्त्र निजी डिजिटल सहायता प्लेटफर्म हो। हामी आधिकारिक सरकारी पोर्टलको जानकारी, फारम तयारी र मार्गदर्शन दिन्छौं।',
      aEn: 'No. NagrikSewa is an independent private digital citizen assistance platform that helps you prepare documents and navigate official portals.',
    },
    {
      qNe: 'यदि मलाई अनलाइन फारम भर्न आउँदैन भने के गर्ने?',
      qEn: 'What if I am a first-time internet user and cannot fill online forms?',
      aNe: 'तपाईं "सरल निर्देशित मोड" अन गर्न सक्नुहुन्छ वा "मलाई सहयोग चाहियो" मा थिचेर फोन वा सन्देश मार्फत हाम्रो सहयोग लिन सक्नुहुन्छ।',
      aEn: 'Turn on Guided Mode for simple Nepali instructions or click "I Need Help" to call or message our citizen support team.',
    },
    {
      qNe: 'सरकारी शुल्क र नागरिक सेवा सहायता शुल्क कसरी फरक हुन्छ?',
      qEn: 'How are official government fees different from assistance fees?',
      aNe: 'सरकारी दस्तुर सिधै सरकारी राजस्व खातामा बुझाइन्छ। नागरिक सेवा सहायता शुल्क केवल ऐच्छिक फारम तयारी वा परामर्शको लागि लिइन्छ।',
      aEn: 'Government revenue fees go directly to official channels. NagrikSewa charges a separate transparent fee only when you request optional assistance.',
    },
  ];

  const activeGuide = HOW_TO_GUIDES.find((g) => g.id === openGuideId) || HOW_TO_GUIDES[0];

  return (
    <section
      id="help-and-support"
      className="bg-[#F0F2F5] py-10 sm:py-12"
      aria-label={t('Help and Citizen Support', 'नागरिक सहयोग तथा सहायता केन्द्र')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* High-Visibility Help Banner + Voice Search + Guided Mode */}
        <div className="rounded-3xl bg-gradient-to-br from-[#1877F2] via-[#1565C0] to-[#0D47A1] text-white p-6 sm:p-10 border border-[#1877F2] shadow-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
                <Headphones className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                <span>{t('Simple & Inclusive Citizen Support', 'सरल र सबैको लागि नागरिक सहयोग')}</span>
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl leading-tight">
                {t('Need Help With Any Form or Service?', 'कुनै पनि फारम वा सेवाबारे अलमलमा हुनुहुन्छ?')}
              </h2>
              <p className="text-base sm:text-lg text-blue-50 max-w-2xl leading-relaxed">
                {t(
                  'Speak to search, enable Guided Mode for simple step-by-step Nepali help, or click below to reach a live citizen assistant.',
                  'बोलेर सेवा खोज्नुहोस्, सरल निर्देशित मोड खोल्नुहोस् वा सिधै फोन र सन्देशबाट सहयोग माग्नुहोस्।'
                )}
              </p>

              {(voiceTranscript || voiceNotice) && (
                <div className="p-3.5 rounded-xl bg-white/15 border border-white/25 text-sm sm:text-base font-bold text-white">
                  {voiceTranscript
                    ? t(`Heard: "${voiceTranscript}"`, `सुनिएको शब्द: "${voiceTranscript}"`)
                    : voiceNotice}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3.5">
              <button
                type="button"
                onClick={() => setHelpModalOpen(true)}
                className="min-h-[56px] w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-2xl bg-[#42B72A] hover:bg-[#36A420] text-white font-extrabold text-base sm:text-lg shadow-lg transition-colors"
              >
                <HelpCircle className="w-6 h-6" aria-hidden="true" />
                <span>{t('मलाई सहयोग चाहियो (I Need Help)', 'मलाई सहयोग चाहियो')}</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  className={`min-h-[52px] inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl text-sm sm:text-base font-extrabold shadow-sm transition-colors ${
                    listening
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-white text-[#1877F2] hover:bg-[#F0F2F5]'
                  }`}
                >
                  {listening ? (
                    <MicOff className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Mic className="w-5 h-5 text-[#1877F2]" aria-hidden="true" />
                  )}
                  <span>
                    {listening
                      ? t('Listening...', 'सुन्दैछु...')
                      : t('Voice Search', 'आवाज खोज')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleGuidedMode}
                  aria-pressed={guidedMode}
                  className={`min-h-[52px] inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl text-sm sm:text-base font-extrabold shadow-sm transition-colors ${
                    guidedMode
                      ? 'bg-[#42B72A] text-white hover:bg-[#36A420]'
                      : 'bg-[#FACC15] hover:bg-[#EAB308] text-[#050505]'
                  }`}
                >
                  <Compass className="w-5 h-5" aria-hidden="true" />
                  <span>
                    {guidedMode
                      ? t('Guided: ON', 'निर्देशित: चालु')
                      : t('Guided Mode', 'सरल मोड')}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* “यो कसरी गर्ने?” Interactive Quick Guides + FAQs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-[#CED0D4] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
              <span>{t('यो कसरी गर्ने? (Quick Step Guides)', 'यो कसरी गर्ने?')}</span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {HOW_TO_GUIDES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setOpenGuideId(g.id)}
                  className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-extrabold border text-left transition-colors ${
                    openGuideId === g.id
                      ? 'bg-[#1877F2] text-white border-[#1877F2]'
                      : 'bg-[#F0F2F5] text-[#050505] border-[#CED0D4] hover:bg-[#E4E6EB]'
                  }`}
                >
                  {lang === 'ne' ? g.titleNe : g.titleEn}
                </button>
              ))}
            </div>

            <div className="bg-[#F0F2F5] border border-[#CED0D4] rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-extrabold text-lg text-[#050505]">
                {lang === 'ne' ? activeGuide.titleNe : activeGuide.titleEn}
              </h3>
              <ul className="space-y-2.5 text-[15px] sm:text-base text-[#050505]">
                {(lang === 'ne' ? activeGuide.stepsNe : activeGuide.stepsEn).map((st, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {st}
                  </li>
                ))}
              </ul>
              <Link
                to={activeGuide.to}
                className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm sm:text-base font-extrabold mt-2 transition-colors"
              >
                <span>{t('Open Related Service', 'सम्बन्धित सेवा खोल्नुहोस्')} →</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3.5">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
              {t('Frequently Asked Questions', 'धेरै सोधिने प्रश्नहरू')}
            </div>

            <div className="space-y-3">
              {faqs.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={idx} className="bg-white border border-[#CED0D4] rounded-2xl overflow-hidden shadow-sm">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full min-h-[54px] px-5 py-3.5 text-left flex items-center justify-between gap-3 font-display font-extrabold text-base text-[#050505] hover:bg-[#F0F2F5]/60 transition-colors"
                    >
                      <span>{lang === 'ne' ? faq.qNe : faq.qEn}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#1877F2] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-5 text-[15px] sm:text-base text-[#65676B] leading-relaxed border-t border-[#E4E6EB] pt-3">
                        {lang === 'ne' ? faq.aNe : faq.aEn}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* I Need Help Quick Modal */}
      <HomeOnePageModal
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title={t('मलाई सहयोग चाहियो · NagrikSewa Citizen Help', 'मलाई सहयोग चाहियो · नागरिक सहायता')}
        subtitle={t('Choose the easiest way for you to get help', 'तपाईंलाई सजिलो हुने माध्यम छान्नुहोस्')}
        size="md"
      >
        <div className="space-y-3.5">
          <a
            href={`tel:${cleanPhone}`}
            className="min-h-[60px] w-full p-4 rounded-2xl bg-[#42B72A] hover:bg-[#36A420] text-white flex items-center justify-between gap-3 shadow-sm transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <Phone className="w-6 h-6 shrink-0" aria-hidden="true" />
              <div>
                <div className="font-display font-extrabold text-base sm:text-lg">
                  {t('Call Citizen Help Desk', 'सिधा फोन गर्नुहोस्')}
                </div>
                <div className="text-sm text-white/95 font-semibold">{siteSettings.phone}</div>
              </div>
            </div>
            <span className="text-base font-extrabold">→</span>
          </a>

          <Link
            to="/request-service"
            onClick={() => setHelpModalOpen(false)}
            className="min-h-[60px] w-full p-4 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white flex items-center justify-between gap-3 shadow-sm transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <Headphones className="w-6 h-6 text-[#FACC15] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-display font-extrabold text-base sm:text-lg">
                  {t('Submit Online Assistance Request', 'अनलाइन फारम/कागजात सहयोग माग्नुहोस्')}
                </div>
                <div className="text-sm text-blue-100">
                  {t('Our specialists will prepare your form & checklist', 'हाम्रो टोलीले तपाईंको फारम र कागजात तयार पार्नेछ')}
                </div>
              </div>
            </div>
            <span className="text-base font-extrabold">→</span>
          </Link>

          <Link
            to="/contact"
            onClick={() => setHelpModalOpen(false)}
            className="min-h-[60px] w-full p-4 rounded-2xl bg-[#E4E6EB] hover:bg-[#D8DADF] border border-[#CED0D4] text-[#050505] flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <MessageSquare className="w-6 h-6 text-[#1877F2] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-display font-extrabold text-base sm:text-lg">
                  {t('Send Message / Support Ticket', 'सन्देश पठाउनुहोस्')}
                </div>
                <div className="text-sm text-[#65676B]">
                  {t('Write to support or track an existing request', 'सहयोग सन्देश पठाउनुहोस् वा अनुरोध ट्र्याक गर्नुहोस्')}
                </div>
              </div>
            </div>
            <span className="text-base font-extrabold">→</span>
          </Link>
        </div>
      </HomeOnePageModal>
    </section>
  );
}
