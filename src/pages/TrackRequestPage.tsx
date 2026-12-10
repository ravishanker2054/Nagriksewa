import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { apiUrl, parseJsonResponse } from '../lib/api';
import { SeoHead } from '../components/SeoHead';

interface TrackedResult {
  kind: 'service_request' | 'public_report' | 'booking_order' | 'shop_order' | 'course_enrollment' | 'wecare_booking';
  record: {
    referenceNo?: string;
    orderNo?: string;
    enrollmentNo?: string;
    orderStatus?: string;
    enrollmentStatus?: string;
    serviceTitle?: string;
    courseTitle?: string;
    courseSlug?: string;
    title?: string;
    patientName?: string;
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <SeoHead
        title={t('Track NagrikSewa Request or Report', 'अनुरोध वा रिपोर्ट ट्र्याक गर्नुहोस्')}
        description="Track the status of your NagrikSewa document assistance request or public issue report using your reference number."
      />

      <div>
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t('Track NagrikSewa Reference', 'नागरिक सेवा सन्दर्भ ट्र्याक गर्नुहोस्')}
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          {t(
            'Enter your NS-WCL-..., NS-EDU-..., NS-ORD-..., NS-REQ-..., NS-BKG-..., or NS-REP-... reference number.',
            'तपाईंको NS-WCL-..., NS-EDU-..., NS-ORD-..., NS-REQ-..., NS-BKG-... वा NS-REP-... सन्दर्भ नम्बर प्रविष्ट गर्नुहोस्।'
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            required
            type="text"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            placeholder="NS-WCL-2026-XXXXXX / NS-EDU-2026-XXXXXX / NS-ORD-2026-XXXXXX"
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-9 pr-3 py-2.5 text-sm font-mono-tabular uppercase"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-lg whitespace-nowrap"
        >
          {loading ? t('Checking...', 'खोज्दैछ...') : t('Check Status', 'स्थिति हेर्नुहोस्')}
        </button>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <div className="text-xs text-slate-500">
                {result.kind === 'service_request'
                  ? t('NagrikSewa Assistance Request', 'नागरिक सेवा सहायता अनुरोध')
                  : result.kind === 'booking_order'
                    ? t('NagrikSewa Service Booking / eSewa Gov Bill', 'नागरिक सेवा बुकिङ / eSewa बिल')
                    : result.kind === 'shop_order'
                      ? t('NagrikSewa E-Commerce Shop Order', 'नागरिक सेवा अनलाइन सपिङ अर्डर')
                      : result.kind === 'course_enrollment'
                        ? t('NagrikSewa Education Course Enrollment', 'नागरिक सेवा शिक्षा कोर्स भर्ना')
                        : result.kind === 'wecare_booking'
                          ? t('Wecare4love Healthcare / Hospital Booking', 'Wecare4love स्वास्थ्य तथा अस्पताल बुकिङ')
                          : t('NagrikSewa Public Report', 'नागरिक सेवा सार्वजनिक रिपोर्ट')}
              </div>
              <div className="font-mono-tabular font-bold text-xl text-[#102A43]">
                {result.record.referenceNo || result.record.orderNo || result.record.enrollmentNo}
              </div>
            </div>
            <div className="text-sm font-semibold text-[#159447]">
              {formatNepaliStatus(
                result.record.status || result.record.orderStatus || result.record.enrollmentStatus || 'placed',
                lang
              )}
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {(result.record.serviceTitle || result.record.courseTitle || result.record.title) && (
              <div>
                <dt className="text-xs text-slate-500">
                  {result.kind === 'course_enrollment' ? t('Course', 'कोर्स') : t('Service', 'सेवा')}
                </dt>
                <dd className="font-medium text-[#102A43]">
                  {result.record.serviceTitle || result.record.courseTitle || result.record.title}
                </dd>
              </div>
            )}
            {result.record.district && (
              <div>
                <dt className="text-xs text-slate-500">{t('Delivery Destination', 'डेलिभरी स्थान')}</dt>
                <dd className="font-medium text-[#102A43]">
                  {result.record.district}{result.record.province ? `, ${result.record.province}` : ''}
                </dd>
              </div>
            )}
            {result.record.category && (
              <div>
                <dt className="text-xs text-slate-500">{t('Category', 'वर्ग')}</dt>
                <dd className="font-medium text-[#102A43]">{result.record.category}</dd>
              </div>
            )}
            {result.record.paymentStatus && (
              <div>
                <dt className="text-xs text-slate-500">{t('Payment & Fee Status', 'शुल्क र भुक्तानी स्थिति')}</dt>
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
              <dt className="text-xs text-slate-500">{t('Last Updated', 'अन्तिम अद्यावधिक')}</dt>
              <dd className="font-mono-tabular text-[#102A43]">
                {new Date(result.record.updatedAt).toLocaleString()}
              </dd>
            </div>
          </dl>

          {(result.record.adminNotes || result.record.adminResponse) && (
            <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-4 text-sm text-[#102A43]">
              <div className="text-xs text-slate-500 mb-1">
                {t('Review Notes / Response', 'समीक्षा टिप्पणी / जवाफ')}
              </div>
              <div>{result.record.adminNotes || result.record.adminResponse}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
