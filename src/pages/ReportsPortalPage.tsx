import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldAlert, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SeoHead } from '../components/SeoHead';

const REPORT_CATEGORIES = [
  'Roads & Infrastructure',
  'Water Supply',
  'Electricity',
  'Education',
  'Healthcare',
  'Agriculture',
  'Environment',
  'Public Transportation',
  'Municipality Services',
  'Consumer Protection',
  'Public Service Quality',
  'Institutional Project Reporting',
];

export function ReportsPortalPage() {
  const { t } = useLanguage();
  const { authFetch } = useAuth();
  const { provinces, districts, municipalities } = useData();

  const [category, setCategory] = useState(REPORT_CATEGORIES[0]);
  const [provinceId, setProvinceId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [municipalityId, setMunicipalityId] = useState('');
  const [wardNumber, setWardNumber] = useState('');
  const [institutionOrOffice, setInstitutionOrOffice] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [contactPreference, setContactPreference] = useState('email');
  const [contactValue, setContactValue] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  const filteredDistricts = useMemo(
    () => (provinceId ? districts.filter((d) => d.provinceId === Number(provinceId)) : districts),
    [districts, provinceId]
  );
  const filteredMunis = useMemo(
    () => (districtId ? municipalities.filter((m) => m.districtId === Number(districtId)) : municipalities),
    [municipalities, districtId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!privacyConsent) {
      setError(t('Privacy consent is required.', 'गोपनीयता सहमति आवश्यक छ।'));
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category', category);
      if (provinceId) formData.append('provinceId', provinceId);
      if (districtId) formData.append('districtId', districtId);
      if (municipalityId) formData.append('municipalityId', municipalityId);
      if (wardNumber) formData.append('wardNumber', wardNumber);
      formData.append('institutionOrOffice', institutionOrOffice);
      formData.append('incidentDate', incidentDate);
      formData.append('description', description);
      formData.append('isAnonymous', String(isAnonymous));
      formData.append('contactPreference', contactPreference);
      formData.append('contactValue', contactValue);
      formData.append('privacyConsent', 'true');
      files.forEach((f) => formData.append('files', f));

      const res = await authFetch('/api/reports', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed.');
      setCreatedRef(data.referenceNo);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdRef) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#159447] mx-auto" aria-hidden="true" />
          <h1 className="font-display font-bold text-2xl text-[#102A43]">
            {t('Public Report Recorded on NagrikSewa', 'सार्वजनिक रिपोर्ट नागरिक सेवामा दर्ता भयो')}
          </h1>
          <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg py-3 px-4 font-mono-tabular font-bold text-xl text-[#102A43]">
            {createdRef}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t(
              'Important: This report is logged in NagrikSewa for review and status tracking. It is NOT an official complaint registered with a government authority.',
              'महत्त्वपूर्ण: यो रिपोर्ट नागरिक सेवामा समीक्षा र ट्र्याकिङका लागि मात्र दर्ता भएको हो; सरकारी निकायमा आधिकारिक उजुरी दर्ता होइन।'
            )}
          </p>
          <div className="pt-2">
            <Link
              to={`/track-request?ref=${createdRef}`}
              className="px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-lg"
            >
              {t('Track Report Status', 'रिपोर्ट स्थिति हेर्नुहोस्')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <SeoHead
        title={t('Public Reporting & Complaint Portal', 'सार्वजनिक रिपोर्टिङ तथा गुनासो पोर्टल')}
        description="Submit civic infrastructure, utility, healthcare, education, and consumer protection reports with geographic tagging on NagrikSewa.com."
      />

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="inline-flex items-center gap-2 text-xs text-[#159447] font-medium mb-2">
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          <span>{t('Civic Feedback & Issue Documentation', 'नागरिक गुनासो तथा समस्या अभिलेखीकरण')}</span>
        </div>
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t('Public Reporting & Complaint Portal', 'सार्वजनिक रिपोर्टिङ र गुनासो पोर्टल')}
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          {t(
            'A report submitted to NagrikSewa is never presented as an official complaint registered with a government authority unless an authorized integration confirms submission.',
            'नागरिक सेवामा पेश गरिएको रिपोर्ट आधिकारिक सरकारी एकीकरणबाट पुष्टि नभएसम्म सरकारी निकायमा दर्ता भएको उजुरी मानिने छैन।'
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Report Category *', 'रिपोर्ट वर्ग *')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Incident Date *', 'घटना मिति *')}
            </label>
            <input
              required
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value);
              setDistrictId('');
              setMunicipalityId('');
            }}
            aria-label="Province"
            className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >
            <option value="">{t('Province', 'प्रदेश')}</option>
            {provinces.map((p) => (
              <option key={p.id} value={p.id}>{t(p.nameEn, p.nameNe)}</option>
            ))}
          </select>

          <select
            value={districtId}
            onChange={(e) => {
              setDistrictId(e.target.value);
              setMunicipalityId('');
            }}
            aria-label="District"
            className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >
            <option value="">{t('District', 'जिल्ला')}</option>
            {filteredDistricts.map((d) => (
              <option key={d.id} value={d.id}>{t(d.nameEn, d.nameNe)}</option>
            ))}
          </select>

          <select
            value={municipalityId}
            onChange={(e) => setMunicipalityId(e.target.value)}
            aria-label="Municipality"
            className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >
            <option value="">{t('Municipality', 'स्थानीय तह')}</option>
            {filteredMunis.map((m) => (
              <option key={m.id} value={m.id}>{t(m.nameEn, m.nameNe)}</option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            max={35}
            value={wardNumber}
            onChange={(e) => setWardNumber(e.target.value)}
            placeholder={t('Ward No.', 'वडा नं.')}
            className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
            {t('Concerned Institution or Office (Optional)', 'सम्बन्धित कार्यालय वा संस्था (ऐच्छिक)')}
          </label>
          <input
            type="text"
            value={institutionOrOffice}
            onChange={(e) => setInstitutionOrOffice(e.target.value)}
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
            {t('Issue Description *', 'समस्याको विवरण *')}
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t(
              'Provide factual details without defamatory claims or sensitive personal IDs...',
              'व्यक्तिगत गोप्य नम्बर नराखी तथ्यगत विवरण लेख्नुहोस्...'
            )}
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="flex items-center gap-2.5 px-4 py-3 bg-[#F5F8FC] border border-dashed border-slate-300 rounded-lg cursor-pointer text-sm text-slate-600">
            <Upload className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
            <span>
              {files.length > 0
                ? `${files.length} attachment(s) selected`
                : t('Optional attachment (PDF/JPG/PNG, max 5MB)', 'ऐच्छिक प्रमाण फाइल (अधिकतम ५ एमबी)')}
            </span>
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="hidden"
            />
          </label>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <label className="flex items-center gap-2 text-sm text-[#102A43] cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
            />
            <span>{t('Submit anonymously (no personal contact stored)', 'गोप्य रूपमा पठाउनुहोस् (सम्पर्क विवरण सुरक्षित नराख्ने)')}</span>
          </label>

          {!isAnonymous && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="email">{t('Follow-up via Email', 'इमेलबाट सम्पर्क')}</option>
                <option value="phone">{t('Follow-up via Phone', 'फोनबाट सम्पर्क')}</option>
              </select>
              <input
                type="text"
                value={contactValue}
                onChange={(e) => setContactValue(e.target.value)}
                placeholder={t('Email or Phone', 'इमेल वा फोन नम्बर')}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          )}

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              {t(
                'I understand this report is logged for NagrikSewa tracking only (not an official government filing) and agree to the Privacy Policy.',
                'यो रिपोर्ट नागरिक सेवाको ट्र्याकिङका लागि मात्र दर्ता हुने (आधिकारिक सरकारी उजुरी नभएको) बुझ्दछु र गोपनीयता नीतिमा सहमत छु।'
              )}
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg disabled:opacity-50"
        >
          {submitting ? t('Submitting...', 'पठाउँदैछ...') : t('Submit Public Report', 'सार्वजनिक रिपोर्ट पठाउनुहोस्')}
        </button>
      </form>
    </div>
  );
}
