import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { apiUrl, parseJsonResponse } from '../lib/api';
import { SeoHead } from '../components/SeoHead';

interface TrackedResult {
  kind: 'service_request' | 'public_report' | 'booking_order' | 'shop_order';
  record: {
    referenceNo?: string;
    orderNo?: string;
    orderStatus?: string;
    serviceTitle?: string;
    title?: string;
    preferredDate?: string;
    preferredSlot?: string;
    serviceType?: string;
    division?: string;
    category?: string;
    institutionOrOffice?: string;
    incidentDate?: string;
    status?: string;
    paymentStatus?: string;
    paymentProvider?: string;
    paymentMethod?: string;
    paymentRef?: string;
    esewaRef?: string;
    assistanceFeeNpr?: number;
    amountNpr?: number;
    totalNpr?: number;
    province?: string;
    district?: string;
    adminNotes?: string;
    adminResponse?: string;
    createdAt: string;
    updatedAt: string;
  };
}

export function TrackRequestPage() {
  const { lang, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialRef = searchParams.get('ref') || '';

  const [refInput, setRefInput] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedResult | null>(null);

  const performLookup = async (ref: string) => {
    const clean = ref.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(apiUrl(`/api/track?ref=${encodeURIComponent(clean)}`));
      const data = await parseJsonResponse<TrackedResult & { error?: string }>(res);
      if (!data) {
        throw new Error(
          t('Live tracking server is unavailable in static preview mode.', 'स्ट्याटिक प्रिभ्युमा लाइभ ट्र्याकिङ सर्भर उपलब्ध छैन।')
        );
      }
      if (!res.ok) throw new Error(data.error || 'Reference not found.');
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRef) {
      performLookup(initialRef);
    }
  }, [initialRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(refInput);
  };

  return (
    <div className="bg-[#EEF2F7] min-h-screen">
      <SeoHead
        title={t('Track NagrikSewa Request or Report', 'अनुरोध वा रिपोर्ट ट्र्याक गर्नुहोस्')}
        description="Track the status of your NagrikSewa document assistance request or public issue report using your reference number."
      />

      <section className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15] mb-1.5">
            {t('Real-Time Reference Lookup', 'तुरुन्त सन्दर्भ स्थिति जाँच')}
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
            {t('Track NagrikSewa Reference', 'नागरिक सेवा सन्दर्भ ट्र्याक गर्नुहोस्')}
          </h1>
          <p className="text-sm text-white/90 mt-2">
            {t(
              'Enter your NS-ORD-..., NS-REQ-..., NS-BKG-..., or NS-REP-... reference number.',
              'तपाईंको NS-ORD-..., NS-REQ-..., NS-BKG-... वा NS-REP-... सन्दर्भ नम्बर प्रविष्ट गर्नुहोस्।'
            )}
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <form onSubmit={handleSubmit} className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              required
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="NS-ORD-2026-XXXXXX / NS-REQ-2026-XXXXXX / NS-BKG-2026-XXXXXX"
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg pl-9 pr-3 py-2.5 text-sm font-mono-tabular uppercase text-[#102A43]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-lg bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-sm font-extrabold whitespace-nowrap transition-colors disabled:opacity-50"
          >
            {loading ? t('Checking...', 'खोज्दैछ...') : t('Check Status', 'स्थिति हेर्नुहोस्')}
          </button>
        </form>

        {error && (
          <div className="p-4 bg-red-50 border-2 border-red-200 rounded-xl text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-extrabold text-[#EA580C]">
                  {result.kind === 'service_request'
                    ? t('NagrikSewa Assistance Request', 'नागरिक सेवा सहायता अनुरोध')
                    : result.kind === 'booking_order'
                      ? t('NagrikSewa Service Booking / eSewa Gov Bill', 'नागरिक सेवा बुकिङ / eSewa बिल')
                      : result.kind === 'shop_order'
                        ? t('NagrikSewa E-Commerce Shop Order', 'नागरिक सेवा अनलाइन सपिङ अर्डर')
                        : t('NagrikSewa Public Report', 'नागरिक सेवा सार्वजनिक रिपोर्ट')}
                </div>
                <div className="font-mono-tabular font-black text-xl text-[#0B2D6B]">
                  {result.record.referenceNo || result.record.orderNo}
                </div>
              </div>
              <div className="text-sm font-extrabold text-[#159447]">
                {formatNepaliStatus(
                  result.record.status || result.record.orderStatus || 'placed',
                  lang
                )}
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {(result.record.serviceTitle || result.record.title) && (
                <div>
                  <dt className="text-xs font-bold text-slate-500">
                    {t('Service', 'सेवा')}
                  </dt>
                  <dd className="font-semibold text-[#102A43]">
                    {result.record.serviceTitle || result.record.title}
                  </dd>
                </div>
              )}
              {result.record.district && (
                <div>
                  <dt className="text-xs font-bold text-slate-500">{t('Delivery Destination', 'डेलिभरी स्थान')}</dt>
                  <dd className="font-semibold text-[#102A43]">
                    {result.record.district}{result.record.province ? `, ${result.record.province}` : ''}
                  </dd>
                </div>
              )}
              {result.record.category && (
                <div>
                  <dt className="text-xs font-bold text-slate-500">{t('Category', 'वर्ग')}</dt>
                  <dd className="font-semibold text-[#102A43]">{result.record.category}</dd>
                </div>
              )}
              {result.record.paymentStatus && (
                <div>
                  <dt className="text-xs font-bold text-slate-500">{t('Payment & Fee Status', 'शुल्क र भुक्तानी स्थिति')}</dt>
                  <dd className="text-[#102A43] font-mono-tabular">
                    NPR {result.record.totalNpr ?? result.record.amountNpr ?? result.record.assistanceFeeNpr ?? 0} ·{' '}
                    {formatNepaliStatus(result.record.paymentStatus, lang)}
                    {result.record.esewaRef || result.record.paymentRef
                      ? ` (${result.record.esewaRef || result.record.paymentRef})`
                      : ''}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Last Updated', 'अन्तिम अद्यावधिक')}</dt>
                <dd className="font-mono-tabular text-[#102A43]">
                  {new Date(result.record.updatedAt).toLocaleString()}
                </dd>
              </div>
            </dl>

            {(result.record.adminNotes || result.record.adminResponse) && (
              <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-4 text-sm text-[#102A43]">
                <div className="text-xs font-bold text-slate-500 mb-1">
                  {t('Review Notes / Response', 'समीक्षा टिप्पणी / जवाफ')}
                </div>
                <div>{result.record.adminNotes || result.record.adminResponse}</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
