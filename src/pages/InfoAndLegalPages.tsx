import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';
import { apiUrl, parseJsonResponse } from '../lib/api';
import { SeoHead } from '../components/SeoHead';
import { SocialAppLinks } from '../components/SocialAppLinks';

export function AboutPage() {
  const { t } = useLanguage();
  const { siteSettings } = useData();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <SeoHead
        title={t('About NagrikSewa', 'नागरिक सेवाको बारेमा')}
        description="Learn about NagrikSewa.com — Nepal’s independent digital citizen assistance, service directory, and public information platform."
      />
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <div className="text-xs font-semibold text-[#159447]">
          {t('Independent Private Platform', 'स्वतन्त्र निजी प्लेटफर्म')}
        </div>
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t(
            `About ${siteSettings.brandNameEn} – ${siteSettings.brandNameNe}`,
            `${siteSettings.brandNameNe} (${siteSettings.domainName}) को बारेमा`
          )}
        </h1>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          {t(siteSettings.aboutSummaryEn, siteSettings.aboutSummaryNe)}
        </p>
        <p className="text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
          {t(siteSettings.disclaimerBannerEn, siteSettings.disclaimerBannerNe)}
        </p>
      </div>
    </div>
  );
}

export function FaqHelpPage({ mode = 'faq' }: { mode?: 'faq' | 'help' }) {
  const { t } = useLanguage();
  const items = [
    {
      qEn: 'How do I verify an official government fee or deadline?',
      qNe: 'आधिकारिक सरकारी शुल्क वा म्याद कसरी यकिन गर्ने?',
      aEn: 'Every verified service page on NagrikSewa links directly to the responsible authority’s official portal (.gov.np / .edu.np). Where an official figure is not yet verified, we explicitly display "Pending verification".',
      aNe: 'प्रत्येक सेवा पृष्ठमा सम्बन्धित निकायको आधिकारिक पोर्टल लिङ्क राखिएको छ। प्रमाणीकरण नभएको विवरण स्पष्ट रूपमा "प्रमाणीकरण बाँकी" भनी देखाइन्छ।',
    },
    {
      qEn: 'What does my NagrikSewa Reference Number (NS-REQ / NS-REP) track?',
      qNe: 'मेरो नागरिक सेवा सन्दर्भ नम्बर (NS-REQ / NS-REP) ले के देखाउँछ?',
      aEn: 'It tracks your assistance request or civic report inside NagrikSewa.com. It is never a government application tracking number.',
      aNe: 'यसले नागरिक सेवा भित्रको सहायता अनुरोध वा रिपोर्टको प्रगति मात्र देखाउँछ, सरकारी आवेदनको स्थिति होइन।',
    },
    {
      qEn: 'How are uploaded documents protected?',
      qNe: 'अपलोड गरिएका कागजातहरू कसरी सुरक्षित राखिन्छन्?',
      aEn: 'Documents are stored privately outside public web folders and can only be downloaded by the authenticated owner or authorized review staff.',
      aNe: 'कागजातहरू निजी भण्डारणमा सुरक्षित राखिन्छन् र सम्बन्धित प्रयोगकर्ता वा अधिकृत कर्मचारीबाहेक अरूले हेर्न मिल्दैन।',
    },
    {
      qEn: 'How do I request account and data deletion?',
      qNe: 'खाता र व्यक्तिगत डेटा मेटाउन कसरी अनुरोध गर्ने?',
      aEn: 'Sign in to your Customer Dashboard → Profile and submit an Account & Data Deletion Request, or contact support@nagriksewa.com.',
      aNe: 'आफ्नो ड्यासबोर्ड → प्रोफाइलमा गएर खाता मेटाउने अनुरोध पठाउनुहोस् वा support@nagriksewa.com मा सम्पर्क गर्नुहोस्।',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <SeoHead
        title={mode === 'help' ? t('Help Center', 'सहायता केन्द्र') : t('Frequently Asked Questions', 'बारम्बार सोधिने प्रश्नहरू')}
      />
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {mode === 'help'
            ? t('NagrikSewa Help Center', 'नागरिक सेवा सहायता केन्द्र')
            : t('Frequently Asked Questions', 'बारम्बार सोधिने प्रश्नहरू')}
        </h1>
        <div className="divide-y divide-slate-100">
          {items.map((it, idx) => (
            <div key={idx} className="py-4">
              <h2 className="font-semibold text-base text-[#102A43]">{t(it.qEn, it.qNe)}</h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{t(it.aEn, it.aNe)}</p>
            </div>
          ))}
        </div>
        <div className="pt-2 flex flex-wrap gap-3">
          <Link to="/contact" className="px-4 py-2 bg-[#102A43] text-white text-sm font-semibold rounded-lg">
            {t('Contact Support', 'सहायता सम्पर्क')}
          </Link>
          <Link to="/track-request" className="px-4 py-2 border border-slate-300 text-sm font-semibold rounded-lg">
            {t('Track Request', 'अनुरोध ट्र्याक')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { t } = useLanguage();
  const { siteSettings } = useData();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    ticketType: 'contact',
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/support'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await parseJsonResponse<{ error?: string }>(res);
      if (!data) {
        setError(t('Support submission server is unavailable in static preview mode.', 'स्ट्याटिक प्रिभ्युमा सपोर्ट फारम उपलब्ध छैन।'));
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Failed to send message.');
        return;
      }
      setSent(true);
    } catch {
      setError(t('Unable to send message right now.', 'अहिले सन्देश पठाउन सकिएन।'));
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={t('Contact & Support', 'सम्पर्क तथा सहायता')} />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <h1 className="font-display font-bold text-3xl text-[#102A43]">
            {t('Contact NagrikSewa', 'नागरिक सेवासँग सम्पर्क')}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t(
              'Reach out for citizen assistance inquiries, reporting incorrect service data, or reporting platform abuse.',
              'सेवा सहायता, गलत जानकारी सुधार वा दुरुपयोग रिपोर्ट गर्न हामीलाई सन्देश पठाउनुहोस्।'
            )}
          </p>
          <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm space-y-2">
            <div><span className="text-slate-500">Email:</span> {siteSettings.email}</div>
            <div><span className="text-slate-500">Phone:</span> <span className="font-mono-tabular">{siteSettings.phone}</span></div>
            <div><span className="text-slate-500">Hours:</span> {t(siteSettings.workingHoursEn, siteSettings.workingHoursNe)}</div>
            <div><span className="text-slate-500">Office:</span> {t(siteSettings.officeAddressEn, siteSettings.officeAddressNe)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#102A43]">
              {t('Official Channels, WhatsApp & App Links', 'आधिकारिक च्यानल, ह्वाट्सएप र एप लिङ्कहरू')}
            </div>
            <SocialAppLinks variant="section" showLabels />
          </div>
        </div>

        <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          {sent ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#159447] mx-auto" aria-hidden="true" />
              <h2 className="font-display font-bold text-xl text-[#102A43]">
                {t('Message Received', 'सन्देश प्राप्त भयो')}
              </h2>
              <p className="text-sm text-slate-600">
                {t('Our support desk will respond shortly.', 'हाम्रो सहायता टोलीले छिट्टै जवाफ दिनेछ।')}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t('Your Name *', 'तपाईंको नाम *')}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                />
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={t('Email *', 'इमेल *')}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={t('Phone (Optional)', 'फोन (ऐच्छिक)')}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                />
                <select
                  value={form.ticketType}
                  onChange={(e) => setForm({ ...form, ticketType: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                >
                  <option value="contact">{t('General Inquiry', 'सामान्य जिज्ञासा')}</option>
                  <option value="support">{t('Request Support', 'सहायता अनुरोध')}</option>
                  <option value="incorrect_info">{t('Report Incorrect Info', 'गलत विवरण रिपोर्ट')}</option>
                  <option value="abuse">{t('Report Abuse', 'दुरुपयोग रिपोर्ट')}</option>
                </select>
              </div>
              <input
                required
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder={t('Subject *', 'विषय *')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
              />
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder={t('Write your message...', 'आफ्नो सन्देश लेख्नुहोस्...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg"
              >
                {t('Send Message', 'सन्देश पठाउनुहोस्')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function LegalPolicyPage({
  policy,
}: {
  policy: 'privacy' | 'terms' | 'disclaimer' | 'refund' | 'security';
}) {
  const { t } = useLanguage();

  const contentMap = {
    privacy: {
      titleEn: 'Privacy Policy & Data Protection',
      titleNe: 'गोपनीयता नीति तथा डेटा संरक्षण',
      bodyEn:
        'NagrikSewa.com collects only the contact details, request descriptions, and user-uploaded reference documents explicitly provided with your consent to deliver requested assistance. Uploaded files are stored privately and never exposed through public URLs. We never request or store government account passwords or OTPs. Users may request account and data deletion at any time from their Customer Dashboard.',
      bodyNe:
        'NagrikSewa.com ले तपाईंको स्पष्ट सहमतिमा प्रदान गरिएको सम्पर्क विवरण र कागजात मात्र सेवा सहायताका लागि सुरक्षित राख्दछ। अपलोड गरिएका फाइलहरू सार्वजनिक लिङ्कमा राखिँदैन। हामी कहिल्यै सरकारी पासवर्ड वा OTP माग्दैनौं।',
    },
    terms: {
      titleEn: 'Terms & Conditions',
      titleNe: 'नियम तथा सर्तहरू',
      bodyEn:
        'NagrikSewa.com is a private digital assistance and information platform. Using our service guides or requesting document preparation does not create any government-agency relationship. Users remain responsible for verifying official deadlines, fees, and final submissions on authorized government portals.',
      bodyNe:
        'NagrikSewa.com एक निजी डिजिटल सहायता प्लेटफर्म हो। आधिकारिक म्याद, शुल्क र अन्तिम पेशीका लागि प्रयोगकर्ताले सम्बन्धित आधिकारिक पोर्टलमा यकिन गर्नुपर्दछ।',
    },
    disclaimer: {
      titleEn: 'Non-Government Affiliation Disclaimer',
      titleNe: 'गैर-सरकारी अस्वीकरण',
      bodyEn:
        'NagrikSewa.com is NOT an official Government of Nepal website. We are not affiliated with any Ministry, Department, Province, Municipality, or Public Commission. Official government fees are separate from optional NagrikSewa document preparation fees, and NagrikSewa tracking IDs (NS-REQ / NS-REP) do not represent official government case filings.',
      bodyNe:
        'NagrikSewa.com नेपाल सरकारको आधिकारिक वेबसाइट होइन। यो कुनै मन्त्रालय, विभाग वा स्थानीय तहसँग आबद्ध छैन।',
    },
    refund: {
      titleEn: 'Refund & Cancellation Policy',
      titleNe: 'रकम फिर्ता तथा रद्द नीति',
      bodyEn:
        'Service assistance requests may be cancelled prior to document drafting start for a full refund of any collected NagrikSewa assistance fee once live merchant payment gateways (eSewa / Khalti / Fonepay / Bank) are configured. Official government revenue payments made directly to government portals are governed by respective government refund rules.',
      bodyNe:
        'कागजात तयारी सुरु हुनुअघि अनुरोध रद्द गरिएमा नियम अनुसार नागरिक सेवा शुल्क फिर्ता प्रक्रिया गरिन्छ। सरकारी राजस्व रकम सम्बन्धित सरकारी नियम अनुसार हुन्छ।',
    },
    security: {
      titleEn: 'Security, Access Control & Retention',
      titleNe: 'सुरक्षा, पहुँच नियन्त्रण तथा डेटा भण्डारण',
      bodyEn:
        'NagrikSewa enforces server-side authentication verification, strict role-based access control (Super Admin, Admin, Content Editor, Service Operator, Customer), parameterized SQL queries, file type and size validation, private document downloads, and administrative audit logging.',
      bodyNe:
        'नागरिक सेवाले सर्भर-साइड प्रमाणीकरण, कडा भूमिका-आधारित पहुँच नियन्त्रण, फाइल सुरक्षा जाँच र प्रशासनिक अडिट लग प्रयोग गर्दछ।',
    },
  };

  const doc = contentMap[policy];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={t(doc.titleEn, doc.titleNe)} />
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 text-xs text-[#159447] font-medium">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>NagrikSewa Governance & Compliance</span>
        </div>
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t(doc.titleEn, doc.titleNe)}
        </h1>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          {t(doc.bodyEn, doc.bodyNe)}
        </p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
      <SeoHead title="Page Not Found" />
      <div className="font-mono-tabular text-sm font-semibold text-[#2385D1]">404</div>
      <h1 className="font-display font-bold text-3xl text-[#102A43]">
        {t('Page Not Found', 'पृष्ठ फेला परेन')}
      </h1>
      <p className="text-sm text-slate-600">
        {t(
          'The page you requested may have moved or does not exist on NagrikSewa.com.',
          'तपाईंले खोज्नुभएको पृष्ठ सरेको वा उपलब्ध नहुन सक्छ।'
        )}
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link to="/" className="px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-lg">
          {t('Go to Homepage', 'गृहपृष्ठमा जानुहोस्')}
        </Link>
        <Link to="/services" className="px-5 py-2.5 border border-slate-300 text-sm font-semibold rounded-lg">
          {t('Browse Services', 'सेवाहरू हेर्नुहोस्')}
        </Link>
      </div>
    </div>
  );
}
