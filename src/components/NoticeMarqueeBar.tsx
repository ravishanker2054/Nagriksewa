import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Megaphone,
  Pause,
  Play,
  Share2,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeSocialUrl, parseSocialLinks } from '../lib/socialLinks';
import { SocialAppLinks } from './SocialAppLinks';

const CATEGORY_LABELS: Record<string, { en: string; ne: string }> = {
  nagrik_slogan: { en: 'NagrikSewa', ne: 'नागरिकसेवा' },
  emergency: { en: '24/7 Emergency', ne: '२४/७ आकस्मिक' },
  shop: { en: 'Shop Now', ne: 'अनलाइन पसल' },
  bookings: { en: 'Our Services', ne: 'हाम्रा सेवाहरू' },
  gov_services: { en: 'Citizen Services', ne: 'नागरिक सेवा' },
  business_near_me: { en: 'Business Near Me', ne: 'नजिकैको व्यवसाय' },
  general: { en: 'Notice', ne: 'सूचना' },
};

const SIGNATURE_NEPALI_NOTICES = [
  {
    id: -101,
    titleEn: 'Why stand in office queues? NagrikSewa is right here for you!',
    titleNe: 'कार्यालयको लाइनमा किन बस्ने? नागरिकसेवा छँदैछ नि!',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/request-service',
    highlightColor: '#C9A45C',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: -102,
    titleEn: 'No need to run around carrying heavy files — remember NagrikSewa!',
    titleNe: 'कागज बोकेर दौडिनु पर्दैन, नागरिकसेवालाई सम्झिनुहोस्!',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/request-service',
    highlightColor: '#F8F6F0',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: -103,
    titleEn: 'Enjoy your tea in peace — leave all office work hassle to us!',
    titleNe: 'तपाईं आरामले चिया पिउनुहोस्, फाइल र लाइनको टन्टा हामीलाई छोड्नुहोस्!',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/request-service',
    highlightColor: '#C9A45C',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: -104,
    titleEn: 'Tired of visiting government offices again and again? NagrikSewa stands with you!',
    titleNe: 'सरकारी कार्यालय धाउँदा धाउँदा चप्पल खिइयो? अब नागरिकसेवा तपाईंको साथमा!',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/services',
    highlightColor: '#F8F6F0',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: -105,
    titleEn: 'Cut the running around, save your time & bus fare — connect with NagrikSewa!',
    titleNe: 'दौडधुप कम गरौँ, समय र भाडा बचाऔँ — नागरिकसेवासँग जोडिऔँ!',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/services',
    highlightColor: '#C9A45C',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: -106,
    titleEn: 'Your problem is our responsibility; your trust and smile are our real wealth.',
    titleNe: 'तपाईंको समस्या हाम्रो जिम्मेवारी, तपाईंको विश्वास र मुस्कान हाम्रो सम्पत्ति।',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/request-service',
    highlightColor: '#F8F6F0',
    sortOrder: 6,
    isActive: true,
  },
  {
    id: -107,
    titleEn: 'In the service of every Nepali, holding your hand at every step.',
    titleNe: 'हरेक नेपालीको सेवामा, सुख–दुःखको हरेक पाइलामा साथ।',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/about',
    highlightColor: '#C9A45C',
    sortOrder: 7,
    isActive: true,
  },
  {
    id: -108,
    titleEn: 'Even if your children live abroad, you are never alone — NagrikSewa is always with you.',
    titleNe: 'छोराछोरी विदेश भए नि पीर नलिनुहोस् — तपाईं एक्लो हुनुहुन्न, नागरिकसेवा साथमा छ।',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/contact',
    highlightColor: '#F8F6F0',
    sortOrder: 8,
    isActive: true,
  },
  {
    id: -109,
    titleEn: 'Respecting your sweat, time and hard work — dedicated service is our contribution.',
    titleNe: 'तपाईंको समय, पसिना र मेहनतको सम्मान, सेवामा हाम्रो इमानदार योगदान।',
    serviceCategory: 'nagrik_slogan',
    linkUrl: '/request-service',
    highlightColor: '#C9A45C',
    sortOrder: 9,
    isActive: true,
  },
  {
    id: -110,
    titleEn: 'Citizen Services: Citizenship (Nagarikta), National ID (NID), e-Passport & Online Police Report',
    titleNe: 'नागरिक सेवा: नागरिकता प्रमाणपत्र, राष्ट्रिय परिचयपत्र (NID), ई-राहदानी र अनलाइन पुलिस रिपोर्ट',
    serviceCategory: 'gov_services',
    linkUrl: '/services',
    highlightColor: '#F8F6F0',
    sortOrder: 10,
    isActive: true,
  },
  {
    id: -111,
    titleEn: 'Tax, Business & Transport: Personal/Business PAN, Tax Clearance, OCR Company, Driving Licence & Bluebook',
    titleNe: 'कर र यातायात: प्यान (PAN), कर चुक्ता, कम्पनी दर्ता (OCR), ड्राइभिङ लाइसेन्स र ब्लुबुक नवीकरण',
    serviceCategory: 'gov_services',
    linkUrl: '/services',
    highlightColor: '#C9A45C',
    sortOrder: 11,
    isActive: true,
  },
  {
    id: -112,
    titleEn: 'Land & Permits: Labour Permit (FEIMS), Lalpurja, Malpot Tax & Mero Kitta',
    titleNe: 'भूमि र अनुमति: श्रम स्वीकृति (FEIMS), लालपुर्जा, मालपोत र मेरो कित्ता',
    serviceCategory: 'gov_services',
    linkUrl: '/services',
    highlightColor: '#F8F6F0',
    sortOrder: 12,
    isActive: true,
  },
  {
    id: -113,
    titleEn: 'Ward, Study & Welfare: Birth/Marriage/Migration Registration, NOC, TU/NEB Equivalence, HIB & Unicode Typing',
    titleNe: 'वडा, अध्ययन र कल्याण: जन्म/विवाह दर्ता, NOC, त्रिवि/NEB समकक्षता, स्वास्थ्य बीमा र नेपाली टाइपिङ/CV',
    serviceCategory: 'gov_services',
    linkUrl: '/services',
    highlightColor: '#C9A45C',
    sortOrder: 13,
    isActive: true,
  },
];

function playSoftNoticeChime(audioCtxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.001, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.3);
    });
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export function NoticeMarqueeBar() {
  const { marqueeNotices, siteSettings } = useData();
  const { t } = useLanguage();

  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const [isAudioActive, setIsAudioActive] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number>(0);

  const audioActiveRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const activeNotices = useMemo(() => {
    const dbActive = (marqueeNotices || []).filter(
      (item) =>
        item.isActive !== false &&
        item.serviceCategory !== 'shop' &&
        !String(item.linkUrl || '').trim().startsWith('/shop')
    );
    const existingNeSet = new Set(dbActive.map((item) => item.titleNe.trim()));
    const missingSignature = SIGNATURE_NEPALI_NOTICES.filter(
      (sig) => !existingNeSet.has(sig.titleNe.trim())
    );
    const combined = [...missingSignature, ...dbActive];
    return combined.sort((a, b) => {
      const aSig = a.serviceCategory === 'nagrik_slogan' ? 0 : 1;
      const bSig = b.serviceCategory === 'nagrik_slogan' ? 0 : 1;
      if (aSig !== bSig) return aSig - bSig;
      return (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
    });
  }, [marqueeNotices]);

  const hasSocialLinks = useMemo(() => {
    const parsed = parseSocialLinks(siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl);
    return parsed.some((item) => item.isActive && normalizeSocialUrl(item.platform, item.url));
  }, [siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl]);

  const clearAudioTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopNoticeSound = useCallback(() => {
    audioActiveRef.current = false;
    setIsAudioActive(false);
    clearAudioTimer();
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speech synthesis errors
    }
  }, [clearAudioTimer]);

  const getDisplayText = useCallback(
    (notice: (typeof activeNotices)[number]) => {
      if (notice.serviceCategory === 'nagrik_slogan') {
        return notice.titleNe;
      }
      return t(notice.titleEn, notice.titleNe);
    },
    [t]
  );

  const speakNoticeAt = useCallback(
    (idx: number) => {
      if (activeNotices.length === 0) return;
      const normalizedIdx = ((idx % activeNotices.length) + activeNotices.length) % activeNotices.length;
      setSpeakingIndex(normalizedIdx);
      clearAudioTimer();

      const item = activeNotices[normalizedIdx];
      const textToSpeak = item.titleNe || getDisplayText(item);
      playSoftNoticeChime(audioCtxRef);

      const scheduleNext = (delayMs: number) => {
        clearAudioTimer();
        timerRef.current = window.setTimeout(() => {
          if (audioActiveRef.current) {
            speakNoticeAt(normalizedIdx + 1);
          }
        }, delayMs);
      };

      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window && textToSpeak) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(textToSpeak);
          const voices = window.speechSynthesis.getVoices();
          const matchedVoice =
            voices.find((v) => v.lang.toLowerCase().startsWith('ne')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
            voices.find((v) => v.lang.toLowerCase().includes('in')) ||
            voices[0];

          if (matchedVoice) {
            utterance.voice = matchedVoice;
            utterance.lang = matchedVoice.lang;
          } else {
            utterance.lang = 'ne-NP';
          }
          utterance.rate = 0.88;
          utterance.pitch = 1.0;

          let advanced = false;
          const advance = () => {
            if (advanced) return;
            advanced = true;
            if (audioActiveRef.current) {
              scheduleNext(650);
            }
          };

          utterance.onend = advance;
          utterance.onerror = () => {
            if (!advanced && audioActiveRef.current) {
              scheduleNext(3600);
            }
          };

          window.speechSynthesis.speak(utterance);
          timerRef.current = window.setTimeout(() => {
            if (!advanced && audioActiveRef.current && !window.speechSynthesis.speaking) {
              advance();
            }
          }, 5200);
          return;
        }
      } catch {
        // Fallback to timer advance with soft chime only
      }

      scheduleNext(4200);
    },
    [activeNotices, clearAudioTimer, getDisplayText]
  );

  const toggleAllSound = () => {
    if (isAudioActive) {
      stopNoticeSound();
    } else {
      audioActiveRef.current = true;
      setIsAudioActive(true);
      speakNoticeAt(speakingIndex);
    }
  };

  const handlePlaySingleNotice = (idx: number) => {
    audioActiveRef.current = true;
    setIsAudioActive(true);
    speakNoticeAt(idx);
  };

  useEffect(() => {
    return () => {
      audioActiveRef.current = false;
      clearAudioTimer();
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore cleanup errors
      }
      if (audioCtxRef.current && typeof audioCtxRef.current.close === 'function') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearAudioTimer]);

  if (activeNotices.length === 0 && !hasSocialLinks) return null;

  const getValidLink = (url: string) => {
    const trimmed = (url || '/').trim();
    if (trimmed.startsWith('/')) return trimmed;
    return '/';
  };

  const activeSpokenNotice =
    activeNotices.length > 0 ? activeNotices[speakingIndex % activeNotices.length] : null;

  return (
    <div className="w-full">
      {activeNotices.length > 0 && (
        <div
          className="w-full bg-[#0A2558] text-white border-b border-[#1877F2]/40 overflow-hidden"
          role="region"
          aria-label={t('Important Citizen Service Notices', 'महत्त्वपूर्ण नागरिक सेवा सूचनाहरू')}
        >
          <div className="w-full flex items-stretch">
            {/* Refined Vibrant Gold & Royal Navy Notice Label */}
            <div className="shrink-0 px-3 sm:px-5 py-2.5 bg-[#FFD000] text-[#0A2558] flex items-center gap-2 text-[12px] sm:text-[13px] font-black tracking-wider uppercase border-r border-[#0A2558]/20 z-20">
              <Megaphone className="w-4 h-4 shrink-0 text-[#0A2558]" aria-hidden="true" />
              <span className="whitespace-nowrap">{t('NOTICE · सूचना', 'ताजा सूचना')}</span>
            </div>

            {/* Royal Navy Marquee Track */}
            <div
              className={`flex-1 overflow-hidden ns-marquee-wrap relative py-2 bg-[#0A2558] ${
                isMarqueePaused ? 'ns-marquee-paused' : ''
              }`}
            >
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-10 bg-gradient-to-r from-[#0A2558] to-transparent z-10"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-10 bg-gradient-to-l from-[#0A2558] to-transparent z-10"
                aria-hidden="true"
              />

              <div className="ns-marquee-track-slow items-center">
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1 ? 'true' : undefined}
                    className={`flex items-center gap-4 sm:gap-5 shrink-0 pr-4 sm:pr-5 ${
                      dupIdx === 1 ? 'ns-marquee-dup' : ''
                    }`}
                  >
                    {activeNotices.map((notice, idx) => {
                      const isCurrentlySpoken = isAudioActive && speakingIndex === idx;
                      const catLabel = CATEGORY_LABELS[notice.serviceCategory];
                      const showCategoryPrefix =
                        notice.serviceCategory !== 'nagrik_slogan' && catLabel;
                      const isGoldAccent = idx % 2 === 0;

                      return (
                        <div
                          key={`${dupIdx}-${notice.id}`}
                          className={`inline-flex items-center gap-2.5 rounded-xl px-3 sm:px-4 py-1.5 transition-all duration-200 whitespace-nowrap border ${
                            isCurrentlySpoken
                              ? 'bg-[#173B5E] border-[#C9A45C] ring-1 ring-[#C9A45C]'
                              : isGoldAccent
                                ? 'bg-[#173B5E]/70 border-[#C9A45C]/45 hover:border-[#C9A45C]'
                                : 'bg-[#0C1C2E] border-white/15 hover:border-[#C9A45C]/70'
                          }`}
                        >
                          <button
                            type="button"
                            tabIndex={dupIdx === 1 ? -1 : 0}
                            onClick={() => handlePlaySingleNotice(idx)}
                            title={t('Listen to this notice', 'यो सूचना सुन्नुहोस्')}
                            aria-label={t('Listen to notice', 'सूचना सुन्नुहोस्')}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              isCurrentlySpoken
                                ? 'bg-[#F8F6F0] text-[#10243A]'
                                : 'bg-[#C9A45C] hover:bg-[#D6B46E] text-[#10243A]'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <Link
                            to={getValidLink(notice.linkUrl)}
                            tabIndex={dupIdx === 1 ? -1 : undefined}
                            className="inline-flex items-center gap-2 group"
                          >
                            <span className="font-mono-tabular text-[11.5px] font-bold px-1.5 py-0.5 rounded bg-[#C9A45C]/20 text-[#EAD6A4] border border-[#C9A45C]/40 shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {showCategoryPrefix && (
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C9A45C] shrink-0">
                                {t(catLabel.en, catLabel.ne)} ·
                              </span>
                            )}
                            <span
                              className={`text-[14px] sm:text-[15px] font-bold tracking-normal leading-snug group-hover:underline underline-offset-4 ${
                                isGoldAccent ? 'text-[#EAD6A4]' : 'text-[#F8F6F0]'
                              }`}
                            >
                              {getDisplayText(notice)}
                            </span>
                            <ChevronRight
                              className="w-4 h-4 text-[#C9A45C] group-hover:translate-x-0.5 transition-transform shrink-0"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Right Sound & Pause Controls */}
            <div className="shrink-0 flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 bg-[#0C1C2E] border-l border-[#C9A45C]/40 z-20">
              <button
                type="button"
                onClick={toggleAllSound}
                aria-pressed={isAudioActive}
                title={
                  isAudioActive
                    ? t('Stop notice voice', 'सूचना आवाज बन्द गर्नुहोस्')
                    : t('Listen to all notices', 'सबै सूचना सुन्नुहोस्')
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] sm:text-[13px] font-bold transition-all whitespace-nowrap shrink-0 ${
                  isAudioActive
                    ? 'bg-[#F8F6F0] hover:bg-white text-[#10243A]'
                    : 'bg-[#C9A45C] hover:bg-[#D6B46E] text-[#10243A]'
                }`}
              >
                {isAudioActive ? (
                  <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isAudioActive ? t('Stop Sound', 'आवाज बन्द') : t('Play Sound', 'सूचना सुन्नुहोस्')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsMarqueePaused((p) => !p)}
                aria-pressed={isMarqueePaused}
                aria-label={
                  isMarqueePaused
                    ? t('Resume marquee scroll', 'स्लाइड सुरु गर्नुहोस्')
                    : t('Pause marquee scroll', 'स्लाइड रोक्नुहोस्')
                }
                title={
                  isMarqueePaused
                    ? t('Resume notice scroll', 'सूचना चलाउनुहोस्')
                    : t('Pause notice scroll', 'सूचना रोक्नुहोस्')
                }
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-[#C9A45C]/50 bg-[#173B5E] hover:bg-[#C9A45C] text-[#C9A45C] hover:text-[#10243A] flex items-center justify-center transition-colors shrink-0"
              >
                {isMarqueePaused ? (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Live Read-Along Audio Bar */}
          {isAudioActive && activeSpokenNotice && (
            <div className="bg-[#0C1C2E] border-t border-[#C9A45C]/40 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="font-mono-tabular text-[12px] font-bold px-2.5 py-0.5 rounded bg-[#C9A45C] text-[#10243A] shrink-0">
                  {String((speakingIndex % activeNotices.length) + 1).padStart(2, '0')} /{' '}
                  {String(activeNotices.length).padStart(2, '0')}
                </span>
                <p className="text-[14px] sm:text-[15px] font-semibold text-[#EAD6A4] truncate">
                  {getDisplayText(activeSpokenNotice)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => speakNoticeAt(speakingIndex - 1)}
                  className="w-8 h-8 rounded-lg bg-[#173B5E] hover:bg-[#C9A45C] border border-[#C9A45C]/50 text-[#C9A45C] hover:text-[#10243A] flex items-center justify-center"
                  aria-label={t('Previous notice', 'अघिल्लो सूचना')}
                >
                  <SkipBack className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => speakNoticeAt(speakingIndex + 1)}
                  className="w-8 h-8 rounded-lg bg-[#173B5E] hover:bg-[#C9A45C] border border-[#C9A45C]/50 text-[#C9A45C] hover:text-[#10243A] flex items-center justify-center"
                  aria-label={t('Next notice', 'अर्को सूचना')}
                >
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Official Social Channels & Mobile App Bar */}
      {hasSocialLinks && (
        <div
          className="w-full bg-white border-b border-[#D8E7F8]"
          role="region"
          aria-label={t(
            'Official NagrikSewa Social Channels & Mobile App',
            'नागरिक सेवाका आधिकारिक सामाजिक सञ्जाल र मोबाइल एप'
          )}
        >
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-1.5 flex flex-nowrap md:flex-wrap items-center justify-between gap-2.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-6 h-6 rounded-full bg-[#0A2558] text-[#FFD000] flex items-center justify-center shrink-0">
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-xs font-extrabold text-[#0A2558]">
                  {t('Follow NagrikSewa', 'नागरिक सेवा फलो गर्नुहोस्')}
                </span>
                <span className="hidden xl:inline text-xs text-[#526273]">
                  {t(
                    '· Official Channels, WhatsApp Support & Android App',
                    '· आधिकारिक च्यानल, ह्वाट्सएप सहायता र मोबाइल एप'
                  )}
                </span>
              </div>
            </div>

            <SocialAppLinks variant="noticebar" className="shrink-0" />
          </div>
        </div>
      )}
    </div>
  );
}
