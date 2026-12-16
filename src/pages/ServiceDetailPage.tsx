import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Flag, Info, PlayCircle, Youtube } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useData, type ServiceCategory, type ServiceItem } from '../context/DataContext';
import { extractYouTubeEmbedUrl, getSafeUrl, isDirectVideoUrl } from '../lib/media';
import { apiUrl, parseJsonResponse } from '../lib/api';
import { getStaticServiceBySlug } from '../lib/staticBootstrap';
import { SeoHead } from '../components/SeoHead';

interface ServiceRequirement {
  id: number;
  titleEn: string;
  titleNe: string;
  isMandatory: boolean;
  notesEn: string;
  notesNe: string;
}

interface ServiceSource {
  id: number;
  sourceName: string;
  sourceUrl: string;
  checkedAt: string;
}

interface StepItem {
  step: number;
  titleEn: string;
  titleNe: string;
  detailEn: string;
  detailNe: string;
  imageUrl?: string;
  videoUrl?: string;
}

interface FaqItem {
  qEn: string;
  qNe: string;
  aEn: string;
  aNe: string;
}

export function ServiceDetailPage() {
  const { slug } = useParams();
  const { t } = useLanguage();
  const { siteSettings } = useData();
  const [showVideoEmbed, setShowVideoEmbed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [service, setService] = useState<ServiceItem | null>(null);
  const [category, setCategory] = useState<ServiceCategory | null>(null);
  const [requirements, setRequirements] = useState<ServiceRequirement[]>([]);
  const [sources, setSources] = useState<ServiceSource[]>([]);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ name: '', email: '', message: '' });
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    let active = true;
    const cleanSlug = slug || '';
    setLoading(true);
    fetch(apiUrl(`/api/services/${encodeURIComponent(cleanSlug)}`))
      .then(async (res) => {
        if (!res.ok) return null;
        return parseJsonResponse<{
          service?: ServiceItem;
          category?: ServiceCategory | null;
          requirements?: ServiceRequirement[];
          sources?: ServiceSource[];
        }>(res);
      })
      .then((data) => {
        if (!active) return;
        const resolved = data?.service ? data : getStaticServiceBySlug(cleanSlug);
        if (!resolved || !resolved.service) {
          throw new Error('Service guide not found.');
        }
        setService(resolved.service);
        setCategory(resolved.category ?? null);
        setRequirements(resolved.requirements || []);
        setSources(resolved.sources || []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        const fallback = getStaticServiceBySlug(cleanSlug);
        if (fallback?.service) {
          setService(fallback.service);
          setCategory(fallback.category);
          setRequirements(fallback.requirements);
          setSources(fallback.sources);
          setError(null);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load service.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleReportIncorrect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service) return;
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: reportForm.name,
        email: reportForm.email,
        subject: `Incorrect Info Report: ${service.titleEn} (${service.slug})`,
        message: reportForm.message,
        ticketType: 'incorrect_info',
      }),
    });
    if (res.ok) {
      setReportSent(true);
      setReportForm({ name: '', email: '', message: '' });
    }
  };

  if (loading) {
    return (
      <div className="bg-[#F5F8FC] min-h-[60vh]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <div className="h-64 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-sm font-semibold text-slate-600">
            {t('Loading service guide...', 'सेवा विवरण लोड हुँदैछ...')}
          </div>
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="bg-[#F5F8FC] min-h-[60vh]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h1 className="font-display font-black text-2xl text-[#0B2D6B]">
            {t('Service Not Found', 'सेवा फेला परेन')}
          </h1>
          <p className="text-slate-600 mt-2">{error}</p>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-bold text-sm"
          >
            {t('Back to Service Directory', 'सेवा निर्देशिकामा फर्कनुहोस्')}
          </Link>
        </div>
      </div>
    );
  }

  let steps: StepItem[] = [];
  let faqs: FaqItem[] = [];
  try {
    steps = JSON.parse(service.stepsJson || '[]');
  } catch {
    steps = [];
  }
  try {
    faqs = JSON.parse(service.faqJson || '[]');
  } catch {
    faqs = [];
  }

  return (
    <div className="bg-[#F5F8FC] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <SeoHead title={t(service.titleEn, service.titleNe)} description={t(service.summaryEn, service.summaryNe)} />

        {/* Breadcrumb */}
        <div className="text-xs text-slate-600 mb-4 flex flex-wrap items-center gap-1.5 font-semibold">
          <Link to="/" className="hover:text-[#0B2D6B] hover:underline">{t('Home', 'गृहपृष्ठ')}</Link>
          <span>/</span>
          <Link to="/services" className="hover:text-[#0B2D6B] hover:underline">{t('Services', 'सेवाहरू')}</Link>
          {category && (
            <>
              <span>/</span>
              <span>{t(category.nameEn, category.nameNe)}</span>
            </>
          )}
        </div>

        {/* Header Card */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 mb-8 border-t-4 border-t-[#0B2D6B]">
          <div className="text-xs text-slate-600 mb-2 flex flex-wrap items-center gap-2 font-semibold">
            <span className="text-[#159447] font-extrabold">
              {service.verificationStatus === 'verified'
                ? t('Verified Reference', 'प्रमाणित सन्दर्भ')
                : t('Pending Verification', 'प्रमाणीकरण बाँकी')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {t('Last verified:', 'पछिल्लो प्रमाणीकरण:')} {service.lastVerifiedDate}
            </span>
          </div>

          <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B]">
            {service.titleEn}
          </h1>
          <div className="text-lg font-extrabold text-[#159447] mt-1">{service.titleNe}</div>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mt-4">
            {t(service.descriptionEn, service.descriptionNe)}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {service.officialUrl && (
              <a
                href={getSafeUrl(service.officialUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-extrabold text-sm transition-colors"
              >
                <span>{t('Visit Official Portal', 'आधिकारिक पोर्टल खोल्नुहोस्')}</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
            <Link
              to={`/request-service?service=${service.slug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm transition-colors"
            >
              <span>{t('Request NagrikSewa Assistance', 'नागरिक सेवा सहायता अनुरोध')}</span>
            </Link>
            {getSafeUrl(service.youtubeUrl || siteSettings.defaultYoutubeUrl) && (
              <>
                <a
                  href={getSafeUrl(service.youtubeUrl || siteSettings.defaultYoutubeUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-sm transition-colors"
                >
                  <Youtube className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t(
                      siteSettings.youtubeButtonLabelEn || 'Watch Video Guide',
                      siteSettings.youtubeButtonLabelNe || 'भिडियो गाइड हेर्नुहोस्'
                    )}
                  </span>
                </a>
                {extractYouTubeEmbedUrl(service.youtubeUrl || siteSettings.defaultYoutubeUrl) && (
                  <button
                    type="button"
                    onClick={() => setShowVideoEmbed((v) => !v)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-[#DC2626] text-[#DC2626] font-bold text-sm transition-colors"
                  >
                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {showVideoEmbed
                        ? t('Hide Video Player', 'भिडियो लुकाउनुहोस्')
                        : t('Play Here', 'यहाँ हेर्नुहोस्')}
                    </span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => setReportOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#102A43] font-bold text-sm transition-colors"
            >
              <Flag className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              <span>{t('Report Incorrect Information', 'गलत जानकारी रिपोर्ट गर्नुहोस्')}</span>
            </button>
          </div>

        {showVideoEmbed &&
          extractYouTubeEmbedUrl(service.youtubeUrl || siteSettings.defaultYoutubeUrl) && (
            <div className="mt-6 rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video max-w-3xl">
              <iframe
                src={extractYouTubeEmbedUrl(service.youtubeUrl || siteSettings.defaultYoutubeUrl)!}
                title={t(service.titleEn, service.titleNe)}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

        {reportOpen && (
          <form
            onSubmit={handleReportIncorrect}
            className="mt-6 bg-[#F5F8FC] border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="font-display font-bold text-base text-[#0B2D6B]">
              {t('Flag Outdated or Incorrect Official Information', 'गलत वा पुरानो जानकारी सच्याउन पठाउनुहोस्')}
            </h3>
            {reportSent ? (
              <div className="text-sm text-[#159447] font-bold">
                {t(
                  'Thank you! Our verification team will review this update.',
                  'धन्यवाद! हाम्रो प्रमाणीकरण टोलीले यो विवरण जाँच गर्नेछ।'
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="text"
                    value={reportForm.name}
                    onChange={(e) => setReportForm({ ...reportForm, name: e.target.value })}
                    placeholder={t('Your Name', 'तपाईंको नाम')}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                  />
                  <input
                    required
                    type="email"
                    value={reportForm.email}
                    onChange={(e) => setReportForm({ ...reportForm, email: e.target.value })}
                    placeholder={t('Your Email', 'तपाईंको इमेल')}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={reportForm.message}
                  onChange={(e) => setReportForm({ ...reportForm, message: e.target.value })}
                  placeholder={t(
                    'Describe what fee, step, link, or office detail needs correction...',
                    'कुन शुल्क, प्रक्रिया वा लिङ्क सच्याउनुपर्ने हो उल्लेख गर्नुहोस्...'
                  )}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-bold text-sm transition-colors"
                >
                  {t('Submit Correction Report', 'सुधार रिपोर्ट पठाउनुहोस्')}
                </button>
              </>
            )}
          </form>
        )}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Eligibility & Required Documents */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-5">
            <div>
              <h2 className="font-display font-black text-xl text-[#0B2D6B]">
                {t('Eligibility Criteria', 'आवश्यक योग्यता')}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {t(service.eligibilityEn, service.eligibilityNe)}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h2 className="font-display font-black text-xl text-[#0B2D6B] mb-3">
                {t('Required Documents Checklist', 'आवश्यक कागजात सूची')}
              </h2>
              <ul className="space-y-3">
                {requirements.map((req) => (
                  <li key={req.id} className="flex items-start gap-3 text-sm">
                    <CheckCircle2
                      className="w-4 h-4 text-[#159447] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="font-semibold text-[#102A43]">
                        {t(req.titleEn, req.titleNe)}{' '}
                        <span className="text-xs text-slate-500">
                          ({req.isMandatory ? t('Mandatory', 'अनिवार्य') : t('If applicable', 'लागू भएमा')})
                        </span>
                      </div>
                      {(req.notesEn || req.notesNe) && (
                        <div className="text-xs text-slate-600 mt-0.5">
                          {t(req.notesEn, req.notesNe)}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Application Steps */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
            <h2 className="font-display font-black text-xl text-[#0B2D6B] mb-4">
              {t('Step-by-Step Guide (With Visuals & Video)', 'चरणबद्ध आवेदन प्रक्रिया (तस्बिर र भिडियो सहित)')}
            </h2>
            <div className="space-y-4">
              {steps.map((st) => {
                const safeImg = getSafeUrl(st.imageUrl);
                const safeVid = getSafeUrl(st.videoUrl);
                const ytEmbed = extractYouTubeEmbedUrl(safeVid);
                const directVid = isDirectVideoUrl(safeVid);
                return (
                  <div
                    key={st.step}
                    className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex gap-4">
                      <div className="font-mono-tabular font-black text-sm text-[#159447] shrink-0">
                        {String(st.step).padStart(2, '0')}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-display font-bold text-base text-[#0B2D6B]">
                          {t(st.titleEn, st.titleNe)}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                          {t(st.detailEn, st.detailNe)}
                        </p>
                      </div>
                    </div>

                    {(safeImg || safeVid) && (
                      <div className="pl-8 grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        {safeImg && (
                          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                            <img
                              src={safeImg}
                              alt={t(st.titleEn, st.titleNe)}
                              className="w-full max-h-64 object-cover"
                              loading="lazy"
                            />
                          </div>
                        )}
                        {safeVid && (
                          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                            {ytEmbed ? (
                              <div className="aspect-video w-full bg-black">
                                <iframe
                                  src={ytEmbed}
                                  title={`${t(st.titleEn, st.titleNe)} video`}
                                  className="w-full h-full"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              </div>
                            ) : directVid ? (
                              <video
                                controls
                                preload="metadata"
                                className="w-full max-h-64 bg-black"
                                src={safeVid}
                              />
                            ) : (
                              <div className="p-4 flex items-center justify-between gap-3">
                                <span className="text-xs text-slate-600">
                                  {t('Step Video Tutorial', 'यस चरणको भिडियो ट्युटोरियल')}
                                </span>
                                <a
                                  href={safeVid}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shrink-0"
                                >
                                  <Youtube className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t('Watch Step Video', 'भिडियो हेर्नुहोस्')}</span>
                                </a>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* FAQs */}
          {faqs.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
              <h2 className="font-display font-black text-xl text-[#0B2D6B] mb-4">
                {t('Frequently Asked Questions', 'बारम्बार सोधिने प्रश्नहरू')}
              </h2>
              <div className="space-y-4">
                {faqs.map((f, idx) => (
                  <div key={idx} className="border-b border-slate-200 last:border-0 pb-4 last:pb-0">
                    <h3 className="font-bold text-sm text-[#0B2D6B]">
                      {t(f.qEn, f.qNe)}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {t(f.aEn, f.aNe)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Metadata Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-4">
            <h2 className="font-display font-black text-base text-[#0B2D6B] border-b border-slate-200 pb-2.5">
              {t('Official & Fee Summary', 'आधिकारिक र शुल्क विवरण')}
            </h2>

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">{t('Responsible Authority', 'जिम्मेवार निकाय')}</dt>
                <dd className="font-semibold text-[#102A43] mt-0.5">
                  {t(service.authorityEn, service.authorityNe)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Official Government Fee', 'आधिकारिक सरकारी शुल्क')}</dt>
                <dd className="font-semibold text-[#102A43] mt-0.5">
                  {t(service.govFeeEn, service.govFeeNe)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {t('NagrikSewa Assistance Fee (Optional)', 'नागरिक सेवा सहायता शुल्क (ऐच्छिक)')}
                </dt>
                <dd className="font-mono-tabular font-black text-[#159447] mt-0.5">
                  NPR {service.assistanceFeeNpr}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Processing Time', 'प्रक्रिया अवधि')}</dt>
                <dd className="text-[#102A43] mt-0.5">
                  {t(service.processingTimeEn, service.processingTimeNe)}
                </dd>
              </div>
              {service.contactInfo && (
                <div>
                  <dt className="text-xs text-slate-500">{t('Authority Contact', 'निकाय सम्पर्क')}</dt>
                  <dd className="text-[#102A43] mt-0.5">{service.contactInfo}</dd>
                </div>
              )}
            </dl>
          </div>

          {sources.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5">
              <h2 className="font-display font-black text-sm text-[#0B2D6B] mb-3">
                {t('Source References', 'सन्दर्भ स्रोतहरू')}
              </h2>
              <ul className="space-y-2 text-xs">
                {sources.map((src) => (
                  <li key={src.id} className="flex items-center justify-between gap-2">
                    <a
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2385D1] font-semibold hover:underline truncate"
                    >
                      {src.sourceName}
                    </a>
                    <span className="text-slate-500 font-mono-tabular shrink-0">{src.checkedAt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#2385D1] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {t(
                'NagrikSewa is an independent private guidance platform. Official decisions, approvals, and certificates are issued exclusively by the relevant Nepal authority.',
                'नागरिक सेवा एक स्वतन्त्र निजी मार्गदर्शन प्लेटफर्म हो। आधिकारिक स्वीकृति र प्रमाणपत्र सम्बन्धित सरकारी निकायबाट मात्र जारी हुन्छ।'
              )}
            </span>
          </div>
        </aside>
      </div>
      </div>
    </div>
  );
}
