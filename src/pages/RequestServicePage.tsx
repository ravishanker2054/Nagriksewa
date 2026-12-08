import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { PscApplicantForm } from '../components/PscApplicantForm';
import { SeoHead } from '../components/SeoHead';
import {
  EMPTY_PSC_APPLICANT_DETAILS,
  parsePscApplicantDetails,
  type CustomIntakeField,
  type IntakeSectionKey,
  type PscApplicantDetails,
} from '../lib/applicantProfile';

export function RequestServicePage() {
  const { t } = useLanguage();
  const { authFetch, profile, refreshProfile } = useAuth();
  const { provinces, districts, services, assistanceTypes } = useData();
  const [searchParams] = useSearchParams();

  const presetServiceSlug = searchParams.get('service') || '';
  const presetDocType = searchParams.get('docType') || '';
  const presetAssistCode = searchParams.get('type') || '';
  const matchedSvc = services.find((s) => s.slug === presetServiceSlug);

  const defaultAssistCode =
    presetAssistCode ||
    (presetDocType ? 'document_preparation' : assistanceTypes[0]?.code || 'psc_loksewa_form');

  const [serviceId, setServiceId] = useState<string>(matchedSvc ? String(matchedSvc.id) : '');
  const [serviceType, setServiceType] = useState(defaultAssistCode);
  const [serviceTitle, setServiceTitle] = useState(
    matchedSvc
      ? matchedSvc.titleEn
      : presetDocType
      ? `Document Preparation: ${presetDocType}`
      : ''
  );
  const [applicantName, setApplicantName] = useState(profile?.fullName || '');
  const [applicantPhone, setApplicantPhone] = useState(profile?.phone || '');
  const [applicantEmail, setApplicantEmail] = useState(profile?.email || '');
  const [provinceId, setProvinceId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [description, setDescription] = useState('');
  const [pscDetails, setPscDetails] = useState<PscApplicantDetails>(EMPTY_PSC_APPLICANT_DETAILS);
  const [showPscSections, setShowPscSections] = useState(true);
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [consentGiven, setConsentGiven] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  useEffect(() => {
    if (!presetAssistCode && !presetDocType && assistanceTypes.length > 0) {
      const exists = assistanceTypes.some((a) => a.code === serviceType);
      if (!exists) setServiceType(assistanceTypes[0].code);
    }
  }, [assistanceTypes, presetAssistCode, presetDocType, serviceType]);

  useEffect(() => {
    if (profile) {
      if (!applicantName && profile.fullName) setApplicantName(profile.fullName);
      if (!applicantPhone && profile.phone) setApplicantPhone(profile.phone);
      if (!applicantEmail && profile.email) setApplicantEmail(profile.email);
      if (profile.pscProfileJson && profile.pscProfileJson !== '{}') {
        setPscDetails(parsePscApplicantDetails(profile.pscProfileJson));
      }
    }
  }, [profile]);

  const activeAssistType = useMemo(
    () => assistanceTypes.find((a) => a.code === serviceType) || null,
    [assistanceTypes, serviceType]
  );

  const enabledSections: IntakeSectionKey[] = useMemo(() => {
    if (!activeAssistType) {
      return ['personal', 'family', 'address', 'academic', 'experience', 'inclusive'];
    }
    try {
      const parsed = JSON.parse(activeAssistType.enabledSectionsJson || '[]');
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : ['personal', 'family', 'address', 'academic', 'experience', 'inclusive'];
    } catch {
      return ['personal', 'family', 'address', 'academic', 'experience', 'inclusive'];
    }
  }, [activeAssistType]);

  const customFields: CustomIntakeField[] = useMemo(() => {
    if (!activeAssistType) return [];
    try {
      const parsed = JSON.parse(activeAssistType.customFieldsJson || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [activeAssistType]);

  const filteredDistricts = useMemo(() => {
    if (!provinceId) return districts;
    return districts.filter((d) => d.provinceId === Number(provinceId));
  }, [districts, provinceId]);

  const handleSelectService = (idStr: string) => {
    setServiceId(idStr);
    const found = services.find((s) => String(s.id) === idStr);
    if (found) {
      setServiceTitle(t(found.titleEn, found.titleNe));
    }
  };

  const handleLoadSavedProfile = () => {
    if (profile?.pscProfileJson) {
      setPscDetails(parsePscApplicantDetails(profile.pscProfileJson));
    }
  };

  const estimatedFee = useMemo(() => {
    if (serviceId) {
      const found = services.find((s) => String(s.id) === serviceId);
      if (found) return found.assistanceFeeNpr;
    }
    return activeAssistType ? activeAssistType.defaultFeeNpr : 200;
  }, [serviceId, services, activeAssistType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consentGiven) {
      setError(t('Please accept the privacy and consent notice.', 'कृपया गोपनीयता र सहमति स्वीकार गर्नुहोस्।'));
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (serviceId) formData.append('serviceId', serviceId);
      formData.append('serviceType', serviceType);
      formData.append('serviceTitle', serviceTitle);
      formData.append('applicantName', applicantName);
      formData.append('applicantPhone', applicantPhone);
      formData.append('applicantEmail', applicantEmail);
      if (provinceId) formData.append('provinceId', provinceId);
      if (districtId) formData.append('districtId', districtId);
      formData.append('description', description);
      formData.append('applicantDetailsJson', JSON.stringify(pscDetails));
      formData.append('saveToProfile', String(Boolean(profile && saveToProfile)));
      formData.append('consentGiven', 'true');
      files.forEach((f) => formData.append('files', f));

      const res = await authFetch('/api/requests', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }
      if (profile && saveToProfile) {
        await refreshProfile();
      }
      setCreatedRef(data.referenceNo);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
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
            {t('Service Request Submitted', 'सेवा सहायता अनुरोध दर्ता भयो')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              'Save your unique NagrikSewa reference number to track progress at any time.',
              'तपाईंको अनुरोधको प्रगति हेर्न यो अद्वितीय सन्दर्भ नम्बर सुरक्षित राख्नुहोस्।'
            )}
          </p>
          <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg py-3 px-4 font-mono-tabular font-bold text-xl text-[#102A43]">
            {createdRef}
          </div>
          <p className="text-xs text-slate-500">
            {t(
              'Note: This tracks your NagrikSewa assistance request and is separate from any official government portal status.',
              'नोट: यो नागरिक सेवाको सहायता ट्र्याकिङ नम्बर हो, आधिकारिक सरकारी प्रणालीको स्थिति होइन।'
            )}
          </p>
          <div className="pt-3 flex flex-wrap justify-center gap-3">
            <Link
              to={`/track-request?ref=${createdRef}`}
              className="px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-lg"
            >
              {t('Track This Request', 'अनुरोध ट्र्याक गर्नुहोस्')}
            </Link>
            {profile && (
              <Link
                to="/dashboard/requests"
                className="px-5 py-2.5 border border-slate-300 text-[#102A43] text-sm font-semibold rounded-lg"
              >
                {t('Open My Dashboard', 'मेरो ड्यासबोर्ड हेर्नुहोस्')}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title={t('Request Assistance & PSC Form Data', 'सेवा सहायता अनुरोध र आवेदक विवरण')}
        description="Submit a document preparation, PSC/Loksewa profile, or citizen guidance request securely on NagrikSewa.com."
      />

      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t('Request NagrikSewa Assistance', 'नागरिक सेवा सहायता अनुरोध फारम')}
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          {t(
            'Do not upload government account passwords or OTPs. Uploaded files and personal/academic details are stored privately and never shared publicly.',
            'सरकारी खाताको पासवर्ड वा OTP कहिल्यै नपठाउनुहोस्। अपलोड गरिएका कागजात र व्यक्तिगत/शैक्षिक विवरण पूर्णतः गोप्य राखिन्छन्।'
          )}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Assistance Type', 'सहायताको प्रकार')}
            </label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            >
              {assistanceTypes.length > 0 ? (
                assistanceTypes.map((at) => (
                  <option key={at.code} value={at.code}>
                    {t(at.nameEn, at.nameNe)} (NPR {at.defaultFeeNpr})
                  </option>
                ))
              ) : (
                <>
                  <option value="psc_loksewa_form">PSC / Lok Sewa Profile & Online Form Assistance</option>
                  <option value="service_guidance">Service Guidance & Form Preparation</option>
                  <option value="document_preparation">Typing / CV / PDF / Translation</option>
                </>
              )}
            </select>
            {activeAssistType && (activeAssistType.descriptionEn || activeAssistType.descriptionNe) && (
              <p className="text-[11px] text-slate-500 mt-1">
                {t(activeAssistType.descriptionEn, activeAssistType.descriptionNe)} · Est. Fee:{' '}
                <strong className="font-mono-tabular text-[#159447]">NPR {estimatedFee}</strong>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Related Service (Optional)', 'सम्बन्धित सेवा (ऐच्छिक)')}
            </label>
            <select
              value={serviceId}
              onChange={(e) => handleSelectService(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            >
              <option value="">{t('Custom / Other Service', 'अन्य / विशेष सेवा')}</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.titleEn, s.titleNe)} (NPR {s.assistanceFeeNpr})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
            {t('Request Title *', 'अनुरोध शीर्षक *')}
          </label>
          <input
            required
            type="text"
            value={serviceTitle}
            onChange={(e) => setServiceTitle(e.target.value)}
            placeholder={t(
              'e.g. Lok Sewa Nayab Subba Online Form & Complete Profile Setup',
              'जस्तै: लोक सेवा नायब सुब्बा अनलाइन फारम र प्रोफाइल तयारी'
            )}
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Applicant Full Name *', 'आवेदकको पूरा नाम *')}
            </label>
            <input
              required
              type="text"
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Mobile / Phone Number *', 'मोबाइल / फोन नम्बर *')}
            </label>
            <input
              required
              type="tel"
              value={applicantPhone}
              onChange={(e) => setApplicantPhone(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Email Address *', 'इमेल ठेगाना *')}
            </label>
            <input
              required
              type="email"
              value={applicantEmail}
              onChange={(e) => setApplicantEmail(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('Province', 'प्रदेश')}
            </label>
            <select
              value={provinceId}
              onChange={(e) => {
                setProvinceId(e.target.value);
                setDistrictId('');
              }}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            >
              <option value="">{t('Select Province', 'प्रदेश छान्नुहोस्')}</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.nameEn, p.nameNe)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t('District', 'जिल्ला')}
            </label>
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            >
              <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
              {filteredDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(d.nameEn, d.nameNe)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
            {t('Describe Your Requirement *', 'आवश्यकता विवरण *')}
          </label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t(
              'Explain what form, advertisement, or document you need prepared...',
              'कस्तो फारम, विज्ञापन वा कागजात तयार गर्नुपर्ने हो स्पष्ट लेख्नुहोस्...'
            )}
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        {/* Toggle & PSC / Loksewa Full Applicant Data Collection Section */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={showPscSections}
                onChange={(e) => setShowPscSections(e.target.checked)}
              />
              <span>
                {t(
                  'Include Full Personal, Family, Address, Academic, Training, Experience & Inclusive Details (PSC/Loksewa Format)',
                  'व्यक्तिगत, पारिवारिक, ठेगाना, शैक्षिक योग्यता, तालिम, अनुभव र समावेशी विवरण भर्नुहोस् (लोक सेवा ढाँचा)'
                )}
              </span>
            </label>

            {profile?.pscProfileJson && profile.pscProfileJson !== '{}' && (
              <button
                type="button"
                onClick={handleLoadSavedProfile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2385D1]/10 text-[#2385D1] text-xs font-semibold hover:bg-[#2385D1]/20"
              >
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Auto-Fill Saved PSC Profile', 'सुरक्षित PSC विवरण लोड गर्नुहोस्')}</span>
              </button>
            )}
          </div>

          {showPscSections && (
            <PscApplicantForm
              value={pscDetails}
              onChange={setPscDetails}
              provinces={provinces}
              districts={districts}
              enabledSections={enabledSections}
              customFields={customFields}
            />
          )}

          {profile && showPscSections && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={saveToProfile}
                onChange={(e) => setSaveToProfile(e.target.checked)}
              />
              <span>
                {t(
                  'Save these personal, family & academic details to my NagrikSewa Citizen Profile for one-click reuse later',
                  'पछिको आवेदनमा पुनः प्रयोग गर्न यो व्यक्तिगत, पारिवारिक र शैक्षिक विवरण मेरो प्रोफाइलमा सुरक्षित राख्नुहोस्'
                )}
              </span>
            </label>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
            {t(
              'Attach Photo, Signature, Citizenship, Academic Transcripts & Certificates (up to 8 files, PDF/JPG/PNG/DOCX · max 5MB each)',
              'पासपोर्ट साइज फोटो, हस्ताक्षर, नागरिकता, शैक्षिक प्रमाणपत्र र तालिम कागजात अपलोड (अधिकतम ८ फाइल)'
            )}
          </label>
          <label className="flex items-center gap-2.5 px-4 py-3 bg-[#F5F8FC] border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-[#2385D1] text-sm text-slate-600">
            <Upload className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
            <span>
              {files.length > 0
                ? `${files.length} file(s) selected: ${files.map((f) => f.name).join(', ')}`
                : t('Choose photo, signature & documents securely...', 'फोटो, हस्ताक्षर र कागजात सुरक्षित छान्नुहोस्...')}
            </span>
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.txt"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="hidden"
            />
          </label>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            {t(
              'I confirm NagrikSewa is an independent private assistance platform (not a government portal) and I consent to private processing of my request under the Privacy Policy.',
              'म नागरिक सेवा एक स्वतन्त्र निजी सहायता प्लेटफर्म हो भन्ने बुझ्दछु र गोपनीयता नीति अनुसार मेरो विवरण प्रशोधन गर्न सहमति दिन्छु।'
            )}
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg disabled:opacity-50"
        >
          {submitting
            ? t('Submitting Request...', 'पठाउँदैछ...')
            : t('Submit Request & Get Reference No.', 'अनुरोध पेश गरी सन्दर्भ नम्बर लिनुहोस्')}
        </button>
      </form>
    </div>
  );
}
