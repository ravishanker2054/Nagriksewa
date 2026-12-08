import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Mail,
  MapPin,
  Pencil,
  Phone,
  PlayCircle,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useData, type VacancyItem } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { formatNepaliStatus } from '../i18n/translations';
import { getSafeUrl } from '../lib/media';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { RichMediaViewer } from '../components/RichMediaViewer';

const JOB_CATEGORIES = [
  'IT & Software',
  'Government Jobs',
  'Healthcare & Nursing',
  'Banking Jobs',
  'Teaching Jobs',
  'Engineering & Construction',
  'Hospitality & Tourism',
  'Private Company Jobs',
  'NGO & INGO Jobs',
  'Province Government Jobs',
  'Municipality Vacancies',
  'Police & Army Recruitment',
  'International Employment',
];

const EMPLOYMENT_TYPES = [
  'Full-Time',
  'Part-Time',
  'Contract',
  'Internship',
  'Remote / Hybrid',
  'Project-Based',
];

const EMPTY_JOB_FORM = {
  titleEn: '',
  titleNe: '',
  organizationEn: '',
  organizationNe: '',
  category: 'IT & Software',
  employmentType: 'Full-Time',
  experienceLevel: '1-3 Years / Mid Level',
  openingsCount: 1,
  qualificationEn: '',
  qualificationNe: '',
  locationEn: 'Kathmandu / Nepal',
  locationNe: 'काठमाडौं / नेपाल',
  descriptionEn: '',
  descriptionNe: '',
  salary: 'Negotiable / Competitive',
  deadline: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
  imageUrl: '',
  videoUrl: '',
  contactEmail: '',
  contactPhone: '',
  officialNoticeUrl: '',
  applicationUrl: '',
};

export function VacanciesPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const { vacancies, refreshData } = useData();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [employmentType, setEmploymentType] = useState('');

  // Composer / Edit state
  const [showComposer, setShowComposer] = useState(false);
  const [editingJobId, setEditingJobId] = useState<number | null>(null);
  const [jobForm, setJobForm] = useState({ ...EMPTY_JOB_FORM });
  const [uploadingMedia, setUploadingMedia] = useState<'image' | 'video' | null>(null);
  const [savingJob, setSavingJob] = useState(false);
  const [composerMsg, setComposerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Inline video preview toggles
  const [openMediaJobIds, setOpenMediaJobIds] = useState<Record<number, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Quick Apply modal (list view) + Inline Apply (detail view)
  const [applyModalVacancy, setApplyModalVacancy] = useState<VacancyItem | null>(null);
  const [applyForm, setApplyForm] = useState({
    applicantName: '',
    applicantEmail: '',
    applicantPhone: '',
    location: '',
    highestQualification: '',
    experienceSummary: '',
    expectedSalary: '',
    portfolioUrl: '',
    coverLetter: '',
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<{ type: 'ok' | 'err'; text: string; refNo?: string } | null>(null);

  // Detail applications count
  const [detailAppsCount, setDetailAppsCount] = useState<number | null>(null);

  const isAdminStaff = Boolean(
    profile && ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role)
  );

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('post') === '1') {
      setShowComposer(true);
    }
  }, [location.search]);

  useEffect(() => {
    if (profile) {
      setJobForm((prev) => ({
        ...prev,
        contactEmail: prev.contactEmail || profile.email || '',
        contactPhone: prev.contactPhone || profile.phone || '',
      }));
      setApplyForm((prev) => ({
        ...prev,
        applicantName: prev.applicantName || profile.fullName || '',
        applicantEmail: prev.applicantEmail || profile.email || '',
        applicantPhone: prev.applicantPhone || profile.phone || '',
        location: prev.location || profile.address || '',
      }));
    }
  }, [profile]);

  const detail = useMemo(
    () => (slug ? vacancies.find((v) => v.slug === slug) : null),
    [slug, vacancies]
  );

  useEffect(() => {
    let active = true;
    if (!slug) {
      setDetailAppsCount(null);
      return;
    }
    fetch(`/api/vacancies/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && typeof data.applicationsCount === 'number') {
          setDetailAppsCount(data.applicationsCount);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [slug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vacancies.filter((v) => {
      if (category && v.category !== category) return false;
      if (employmentType && (v.employmentType || 'Full-Time') !== employmentType) return false;
      if (!q) return true;
      return `${v.titleEn} ${v.titleNe} ${v.organizationEn} ${v.organizationNe} ${v.locationEn} ${v.category} ${v.descriptionEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [vacancies, query, category, employmentType]);

  const canManageVacancy = (vac: VacancyItem) =>
    Boolean(profile && (isAdminStaff || (vac.postedByUid && vac.postedByUid === profile.uid)));

  const handleMediaUpload = async (file: File, kind: 'image' | 'video') => {
    if (!user) return;
    setUploadingMedia(kind);
    setComposerMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Media upload failed.');
      if (kind === 'image') {
        setJobForm((prev) => ({ ...prev, imageUrl: data.url }));
      } else {
        setJobForm((prev) => ({ ...prev, videoUrl: data.url }));
      }
      setComposerMsg({
        type: 'ok',
        text: kind === 'image' ? t('Job photo uploaded!', 'फोटो अपलोड भयो!') : t('Job video uploaded!', 'भिडियो अपलोड भयो!'),
      });
    } catch (err: unknown) {
      setComposerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to upload media.',
      });
    } finally {
      setUploadingMedia(null);
    }
  };

  const handleStartEdit = (vac: VacancyItem) => {
    setEditingJobId(vac.id);
    setJobForm({
      titleEn: vac.titleEn || '',
      titleNe: vac.titleNe || '',
      organizationEn: vac.organizationEn || '',
      organizationNe: vac.organizationNe || '',
      category: vac.category || 'IT & Software',
      employmentType: vac.employmentType || 'Full-Time',
      experienceLevel: vac.experienceLevel || '1-3 Years / Mid Level',
      openingsCount: vac.openingsCount || 1,
      qualificationEn: vac.qualificationEn || '',
      qualificationNe: vac.qualificationNe || '',
      locationEn: vac.locationEn || '',
      locationNe: vac.locationNe || '',
      descriptionEn: vac.descriptionEn || '',
      descriptionNe: vac.descriptionNe || '',
      salary: vac.salary || '',
      deadline: vac.deadline || EMPTY_JOB_FORM.deadline,
      imageUrl: vac.imageUrl || '',
      videoUrl: vac.videoUrl || '',
      contactEmail: vac.contactEmail || '',
      contactPhone: vac.contactPhone || '',
      officialNoticeUrl: vac.officialNoticeUrl || '',
      applicationUrl: vac.applicationUrl || '',
    });
    setShowComposer(true);
    setComposerMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login?redirect=/vacancies?post=1');
      return;
    }
    setSavingJob(true);
    setComposerMsg(null);
    try {
      const endpoint = editingJobId ? `/api/vacancies/${editingJobId}` : '/api/vacancies';
      const method = editingJobId ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save job vacancy.');
      await refreshData();
      setComposerMsg({
        type: 'ok',
        text: editingJobId
          ? t('Job vacancy updated successfully!', 'रोजगारी विज्ञापन अद्यावधिक भयो!')
          : t('Job vacancy published live on NagrikSewa!', 'तपाईंको रोजगारी विज्ञापन प्रकाशित भयो!'),
      });
      setEditingJobId(null);
      setJobForm({
        ...EMPTY_JOB_FORM,
        contactEmail: profile?.email || '',
        contactPhone: profile?.phone || '',
      });
      setShowComposer(false);
    } catch (err: unknown) {
      setComposerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save job vacancy.',
      });
    } finally {
      setSavingJob(false);
    }
  };

  const handleDeleteJob = async (jobId: number) => {
    setDeletingId(jobId);
    try {
      const res = await authFetch(`/api/vacancies/${jobId}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Delete failed.');
      }
      setConfirmDeleteId(null);
      await refreshData();
      if (detail && detail.id === jobId) {
        navigate('/vacancies');
      }
    } catch {
      // handled silently or via UI
    } finally {
      setDeletingId(null);
    }
  };

  const submitJobApplication = async (e: React.FormEvent, targetVacancy: VacancyItem) => {
    e.preventDefault();
    setApplying(true);
    setApplyFeedback(null);
    try {
      const fd = new FormData();
      fd.append('applicantName', applyForm.applicantName.trim());
      fd.append('applicantEmail', applyForm.applicantEmail.trim());
      fd.append('applicantPhone', applyForm.applicantPhone.trim());
      fd.append('location', applyForm.location.trim());
      fd.append('highestQualification', applyForm.highestQualification.trim());
      fd.append('experienceSummary', applyForm.experienceSummary.trim());
      fd.append('expectedSalary', applyForm.expectedSalary.trim());
      fd.append('portfolioUrl', applyForm.portfolioUrl.trim());
      fd.append('coverLetter', applyForm.coverLetter.trim());
      if (resumeFile) {
        fd.append('resume', resumeFile);
      }

      const doFetch = user ? authFetch : fetch;
      const res = await doFetch(`/api/vacancies/${targetVacancy.id}/apply`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit application.');

      setApplyFeedback({
        type: 'ok',
        text: t(
          'Your job application & CV were sent successfully! Track it anytime from your Dashboard.',
          'तपाईंको रोजगारी आवेदन र सीभी सफलतापूर्वक पठाइयो! ड्यासबोर्डबाट स्थिति हेर्न सक्नुहुन्छ।'
        ),
        refNo: data.application?.applicationNo,
      });
      setResumeFile(null);
      setApplyForm((prev) => ({
        ...prev,
        highestQualification: '',
        experienceSummary: '',
        expectedSalary: '',
        portfolioUrl: '',
        coverLetter: '',
      }));
      if (typeof detailAppsCount === 'number') {
        setDetailAppsCount((c) => (c ?? 0) + 1);
      }
    } catch (err: unknown) {
      setApplyFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit job application.',
      });
    } finally {
      setApplying(false);
    }
  };

  const renderApplyFormFields = (targetVacancy: VacancyItem) => (
    <form onSubmit={(e) => submitJobApplication(e, targetVacancy)} className="space-y-4">
      {applyFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm ${
            applyFeedback.type === 'ok'
              ? 'bg-[#ECFDF5] border-[#159447]/30 text-[#065F46]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="font-semibold flex items-center gap-2">
            {applyFeedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{applyFeedback.text}</span>
          </div>
          {applyFeedback.refNo && (
            <div className="mt-1.5 font-mono-tabular text-xs font-bold">
              {t('Application Reference:', 'आवेदन सन्दर्भ नम्बर:')} {applyFeedback.refNo}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Full Name *', 'पूरा नाम *')}
          </label>
          <input
            type="text"
            required
            value={applyForm.applicantName}
            onChange={(e) => setApplyForm({ ...applyForm, applicantName: e.target.value })}
            placeholder={t('e.g. Sita Sharma', 'उदा. सीता शर्मा')}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Email Address *', 'इमेल ठेगाना *')}
          </label>
          <input
            type="email"
            required
            value={applyForm.applicantEmail}
            onChange={(e) => setApplyForm({ ...applyForm, applicantEmail: e.target.value })}
            placeholder="name@example.com"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Mobile Number *', 'मोबाइल नम्बर *')}
          </label>
          <input
            type="tel"
            required
            value={applyForm.applicantPhone}
            onChange={(e) => setApplyForm({ ...applyForm, applicantPhone: e.target.value })}
            placeholder="+977-98XXXXXXXX"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Current Address / District', 'हालको ठेगाना / जिल्ला')}
          </label>
          <input
            type="text"
            value={applyForm.location}
            onChange={(e) => setApplyForm({ ...applyForm, location: e.target.value })}
            placeholder={t('Kathmandu / Pokhara', 'काठमाडौं / पोखरा')}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Highest Qualification', 'उच्चतम शैक्षिक योग्यता')}
          </label>
          <input
            type="text"
            value={applyForm.highestQualification}
            onChange={(e) => setApplyForm({ ...applyForm, highestQualification: e.target.value })}
            placeholder={t('Bachelor / Master / +2 / Diploma', 'स्नातक / स्नातकोत्तर / +२')}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Experience & Expected Salary', 'अनुभव र अपेक्षा गरिएको तलब')}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={applyForm.experienceSummary}
              onChange={(e) => setApplyForm({ ...applyForm, experienceSummary: e.target.value })}
              placeholder={t('e.g. 2 yrs', '२ वर्ष')}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-[#159447]"
            />
            <input
              type="text"
              value={applyForm.expectedSalary}
              onChange={(e) => setApplyForm({ ...applyForm, expectedSalary: e.target.value })}
              placeholder={t('NPR 40,000', 'रु. ४०,०००')}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-[#159447]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('Upload CV / Resume (PDF, DOC, Image)', 'बायोडाटा / सीभी अपलोड (PDF, DOC, Image)')}
          </label>
          <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-[#F5F8FC] hover:border-[#159447] cursor-pointer text-xs text-slate-600">
            <span className="truncate inline-flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-[#159447] shrink-0" aria-hidden="true" />
              {resumeFile ? resumeFile.name : t('Choose CV file (max 5MB)', 'सीभी फाइल छान्नुहोस् (५MB)')}
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-1">
            {t('LinkedIn / Portfolio URL (Optional)', 'पोर्टफोलियो वा लिङ्कडइन लिङ्क (ऐच्छिक)')}
          </label>
          <input
            type="url"
            value={applyForm.portfolioUrl}
            onChange={(e) => setApplyForm({ ...applyForm, portfolioUrl: e.target.value })}
            placeholder="https://..."
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#102A43] mb-1">
          {t('Cover Note / Why You Fit This Role', 'तपाईं किन यस पदका लागि उपयुक्त हुनुहुन्छ?')}
        </label>
        <textarea
          rows={3}
          value={applyForm.coverLetter}
          onChange={(e) => setApplyForm({ ...applyForm, coverLetter: e.target.value })}
          placeholder={t(
            'Briefly introduce your key skills, certifications, and availability...',
            'आफ्नो सीप, अनुभव र उपलब्धताबारे संक्षेपमा लेख्नुहोस्...'
          )}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#159447]"
        />
      </div>

      <button
        type="submit"
        disabled={applying}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#159447] hover:bg-[#117a3a] disabled:opacity-60 text-white text-sm font-bold rounded-lg shadow-sm transition-colors"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
        <span>
          {applying ? t('Submitting Application...', 'पठाउँदैछ...') : t('Submit Job Application', 'रोजगारी आवेदन पठाउनुहोस्')}
        </span>
      </button>
    </form>
  );

  // DETAIL PAGE VIEW
  if (slug && detail) {
    const safeImg = getSafeUrl(detail.imageUrl);
    const safeVid = getSafeUrl(detail.videoUrl);
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <SeoHead
          title={t(detail.titleEn, detail.titleNe)}
          description={t(detail.organizationEn, detail.organizationNe)}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <Link to="/vacancies" className="hover:underline text-[#2385D1] font-semibold">
              ← {t('All Job Vacancies', 'सबै रोजगारी विज्ञापनहरू')}
            </Link>{' '}
            / <span>{detail.category}</span>
          </div>
          {canManageVacancy(detail) && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigate('/vacancies');
                  handleStartEdit(detail);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#102A43] font-semibold hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Edit Job', 'सम्पादन')}</span>
              </button>
              {confirmDeleteId === detail.id ? (
                <button
                  type="button"
                  disabled={deletingId === detail.id}
                  onClick={() => handleDeleteJob(detail.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D93829] text-white font-semibold"
                >
                  <span>{t('Confirm Delete?', 'मेटाउन पक्का?')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(detail.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Delete', 'मेटाउनुहोस्')}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          {(safeImg || safeVid) && (
            <div className="p-6 pb-0">
              <RichMediaViewer
                imageUrl={safeImg}
                videoUrl={safeVid}
                alt={t(detail.titleEn, detail.titleNe)}
              />
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                <span className="px-2.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] font-semibold">
                  {detail.category}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#ECFDF5] text-[#159447] font-semibold">
                  {detail.employmentType || 'Full-Time'}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                  {formatNepaliStatus(detail.verificationStatus, lang)}
                </span>
                {detail.postedByName && (
                  <span className="text-slate-500">
                    · {t('Posted by', 'पोस्ट गर्ने:')} {detail.postedByName}
                  </span>
                )}
              </div>

              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43]">
                {t(detail.titleEn, detail.titleNe)}
              </h1>
              <div className="text-base font-semibold text-[#159447] mt-1 inline-flex items-center gap-2">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>{t(detail.organizationEn, detail.organizationNe)}</span>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">{t('Location', 'स्थान')}</dt>
                <dd className="font-semibold text-[#102A43] mt-0.5">{t(detail.locationEn, detail.locationNe)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Salary / Pay Scale', 'पारिश्रमिक')}</dt>
                <dd className="font-semibold text-[#102A43] mt-0.5 font-mono-tabular">{detail.salary}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Application Deadline', 'आवेदन म्याद')}</dt>
                <dd className="font-semibold text-[#D93829] mt-0.5 font-mono-tabular">{detail.deadline}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Openings & Experience', 'संख्या र अनुभव')}</dt>
                <dd className="font-medium text-[#102A43] mt-0.5">
                  {detail.openingsCount || 1} {t('Position(s)', 'पद')} · {detail.experienceLevel || 'Mid Level'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Qualification Required', 'आवश्यक योग्यता')}</dt>
                <dd className="font-medium text-[#102A43] mt-0.5">
                  {t(detail.qualificationEn, detail.qualificationNe)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('Published & Applicants', 'प्रकाशित र आवेदक')}</dt>
                <dd className="font-medium text-[#102A43] mt-0.5 font-mono-tabular">
                  {detail.publishedDate}
                  {detailAppsCount !== null ? ` · ${detailAppsCount} ${t('applied', 'आवेदन')}` : ''}
                </dd>
              </div>
            </dl>

            {(detail.descriptionEn || detail.descriptionNe) && (
              <div className="space-y-2 border-t border-slate-100 pt-5">
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {t('Role Overview & Responsibilities', 'पदको विवरण तथा जिम्मेवारीहरू')}
                </h2>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {t(detail.descriptionEn || detail.descriptionNe, detail.descriptionNe || detail.descriptionEn)}
                </p>
              </div>
            )}

            {(detail.contactEmail || detail.contactPhone || detail.officialNoticeUrl || detail.applicationUrl) && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                {detail.contactPhone && (
                  <a
                    href={`tel:${detail.contactPhone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-[#F5F8FC] text-xs font-semibold text-[#102A43]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                    <span>{detail.contactPhone}</span>
                  </a>
                )}
                {detail.contactEmail && (
                  <a
                    href={`mailto:${detail.contactEmail}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-[#F5F8FC] text-xs font-semibold text-[#102A43]"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
                    <span>{detail.contactEmail}</span>
                  </a>
                )}
                {getSafeUrl(detail.officialNoticeUrl) && (
                  <a
                    href={getSafeUrl(detail.officialNoticeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                  >
                    <span>{t('Official Notice Link', 'आधिकारिक सूचना लिङ्क')}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                {getSafeUrl(detail.applicationUrl) && (
                  <a
                    href={getSafeUrl(detail.applicationUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2385D1] text-white text-xs font-semibold rounded-lg"
                  >
                    <span>{t('External Employer Portal', 'बाह्य आवेदन पोर्टल')}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Direct Online Job Application Card */}
        <div id="apply-now" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#159447]">
              {t('Instant Direct Application', 'प्रत्यक्ष अनलाइन आवेदन')}
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#102A43] mt-1">
              {t(`Apply for ${detail.titleEn}`, `${detail.titleNe} को लागि आवेदन दिनुहोस्`)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {t(
                'Upload your CV/resume and send your details directly to the hiring organization & NagrikSewa dashboard.',
                'आफ्नो सीभी र विवरण अपलोड गरी सिधै रोजगारदाता र ड्यासबोर्डमा पठाउनुहोस्।'
              )}
            </p>
          </div>
          {renderApplyFormFields(detail)}
        </div>
      </div>
    );
  }

  // MAIN JOB VACANCY MARKETPLACE VIEW
  return (
    <div className="min-h-screen bg-[#F5F8FC]">
      <SeoHead
        title={t('Job Vacancy & Career Marketplace', 'रोजगारी विज्ञापन तथा करियर पोर्टल')}
        description="Post jobs with photo, video, and text, search verified Nepal vacancies, and apply online with CV upload."
      />

      {/* Commercial Hero Banner */}
      <section className="bg-gradient-to-br from-[#0B1E32] via-[#102A43] to-[#124559] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/10 text-[#68D391] text-xs font-bold">
                <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {t(
                    'Nepal Job Vacancy Portal · Post Jobs (Photo, Video & Text) & Apply Online',
                    'नेपाल रोजगारी विज्ञापन पोर्टल · फोटो, भिडियो र लेख सहित विज्ञापन र प्रत्यक्ष आवेदन'
                  )}
                </span>
              </div>
              <h1 className="font-display font-bold text-3xl sm:text-4xl leading-tight">
                {t('Find Your Next Career or Hire Top Talent Across Nepal', 'नेपालभर उत्कृष्ट रोजगारी खोज्नुहोस् वा योग्य जनशक्ति छान्नुहोस्')}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {t(
                  'Both employers/members and administrators can publish rich job openings with photos, video pitches, and detailed descriptions — and job seekers can apply directly with instant CV upload.',
                  'सदस्य, रोजगारदाता र व्यवस्थापक सबैले फोटो, भिडियो र विस्तृत विवरण सहित रोजगारी विज्ञापन पोस्ट गर्न सक्नेछन् र उम्मेदवारहरूले सिधै सीभी सहित आवेदन दिन सक्नेछन्।'
                )}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-200 font-mono-tabular">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#68D391]" aria-hidden="true" />
                  {vacancies.length} {t('Active Jobs', 'सक्रिय विज्ञापन')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />
                  {t('Photo & Video Job Posts', 'फोटो र भिडियो पोस्ट')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                  {t('Instant CV Upload Apply', 'तत्काल सीभी आवेदन')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    navigate('/login?redirect=/vacancies?post=1');
                    return;
                  }
                  setEditingJobId(null);
                  setShowComposer((v) => !v);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#159447] hover:bg-[#19ad53] text-white text-sm font-bold shadow-md transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showComposer ? t('Close Job Form', 'फारम बन्द गर्नुहोस्') : t('Post a Job Vacancy', 'रोजगारी विज्ञापन पोस्ट गर्नुहोस्')}</span>
              </button>

              {user && (
                <Link
                  to="/dashboard/vacancies"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Layers className="w-4 h-4" aria-hidden="true" />
                  <span>{t('My Jobs & Applications', 'मेरो विज्ञापन र आवेदन')}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {composerMsg && (
          <div
            className={`p-4 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
              composerMsg.type === 'ok'
                ? 'bg-[#ECFDF5] border-[#159447]/30 text-[#065F46]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{composerMsg.text}</span>
            <button type="button" onClick={() => setComposerMsg(null)} className="text-xs underline">
              {t('Dismiss', 'बन्द')}
            </button>
          </div>
        )}

        {/* User & Admin Job Post Composer (Photo / Video / Text) */}
        {showComposer && (
          <form
            onSubmit={handleSaveJob}
            className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display font-bold text-xl text-[#102A43]">
                  {editingJobId
                    ? t('Edit Job Vacancy', 'रोजगारी विज्ञापन सम्पादन गर्नुहोस्')
                    : t('Publish New Job Vacancy (Image, Video & Text)', 'नयाँ रोजगारी विज्ञापन प्रकाशित गर्नुहोस् (फोटो, भिडियो र लेख)')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t(
                    'Attach a hiring flyer image, recruitment intro video (upload MP4/WEBM or paste YouTube URL), and clear requirements.',
                    'भर्ना ब्यानर फोटो, परिचय भिडियो (अपलोड वा YouTube लिङ्क) र स्पष्ट विवरण सहित पोस्ट गर्नुहोस्।'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowComposer(false);
                  setEditingJobId(null);
                }}
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#102A43]"
                aria-label="Close composer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Job Title (English) *', 'पदको नाम (अंग्रेजीमा) *')}
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.titleEn}
                  onChange={(e) => setJobForm({ ...jobForm, titleEn: e.target.value })}
                  placeholder="e.g. Digital Marketing Executive / React Developer"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Job Title (Nepali)', 'पदको नाम (नेपालीमा)')}
                </label>
                <input
                  type="text"
                  value={jobForm.titleNe}
                  onChange={(e) => setJobForm({ ...jobForm, titleNe: e.target.value })}
                  placeholder="उदा. डिजिटल मार्केटिङ अधिकृत"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Organization / Company Name *', 'संस्था / कम्पनीको नाम *')}
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.organizationEn}
                  onChange={(e) => setJobForm({ ...jobForm, organizationEn: e.target.value })}
                  placeholder="e.g. Himalayan Tech Solutions Pvt. Ltd."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">
                    {t('Category', 'क्षेत्र')}
                  </label>
                  <select
                    value={jobForm.category}
                    onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {JOB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">
                    {t('Employment Type', 'रोजगारी प्रकार')}
                  </label>
                  <select
                    value={jobForm.employmentType}
                    onChange={(e) => setJobForm({ ...jobForm, employmentType: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {EMPLOYMENT_TYPES.map((et) => (
                      <option key={et} value={et}>
                        {et}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Location', 'स्थान')}
                </label>
                <input
                  type="text"
                  value={jobForm.locationEn}
                  onChange={(e) => setJobForm({ ...jobForm, locationEn: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Salary / Pay Scale', 'तलब / पारिश्रमिक')}
                </label>
                <input
                  type="text"
                  value={jobForm.salary}
                  onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })}
                  placeholder="NPR 45,000 - 80,000 / Negotiable"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Openings', 'आवश्यक संख्या')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={jobForm.openingsCount}
                  onChange={(e) => setJobForm({ ...jobForm, openingsCount: Number(e.target.value) || 1 })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Application Deadline *', 'अन्तिम म्याद *')}
                </label>
                <input
                  type="date"
                  required
                  value={jobForm.deadline}
                  onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Qualification', 'आवश्यक योग्यता')}
                </label>
                <input
                  type="text"
                  value={jobForm.qualificationEn}
                  onChange={(e) => setJobForm({ ...jobForm, qualificationEn: e.target.value })}
                  placeholder="Bachelor Degree / 2+ Years Experience"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Hiring Contact Email', 'सम्पर्क इमेल')}
                </label>
                <input
                  type="email"
                  value={jobForm.contactEmail}
                  onChange={(e) => setJobForm({ ...jobForm, contactEmail: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">
                  {t('Hiring Contact Phone', 'सम्पर्क फोन')}
                </label>
                <input
                  type="text"
                  value={jobForm.contactPhone}
                  onChange={(e) => setJobForm({ ...jobForm, contactPhone: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Full Job Description & Requirements (Text)', 'पदको विस्तृत विवरण तथा जिम्मेवारीहरू')}
              </label>
              <textarea
                rows={4}
                value={jobForm.descriptionEn}
                onChange={(e) => setJobForm({ ...jobForm, descriptionEn: e.target.value })}
                placeholder={t(
                  'Describe key responsibilities, required skills, working hours, perks, and how to apply...',
                  'कामको जिम्मेवारी, आवश्यक सीप, सुविधा र आवेदन प्रक्रिया उल्लेख गर्नुहोस्...'
                )}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {/* Image & Video Attachment Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F5F8FC] border border-slate-200 rounded-xl p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#102A43] inline-flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                    {t('Job Banner Photo (Upload or URL)', 'विज्ञापन फोटो (अपलोड वा URL)')}
                  </span>
                  <label className="px-2.5 py-1 rounded bg-[#159447] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#117a3a]">
                    {uploadingMedia === 'image' ? t('Uploading...', 'अपलोड...') : t('Upload Image', 'फोटो अपलोड')}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleMediaUpload(f, 'image');
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={jobForm.imageUrl}
                  onChange={(e) => setJobForm({ ...jobForm, imageUrl: e.target.value })}
                  placeholder="https://... or upload image above"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#102A43] inline-flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
                    {t('Job Intro Video (MP4/WEBM or YouTube URL)', 'विज्ञापन भिडियो (MP4/YouTube)')}
                  </span>
                  <label className="px-2.5 py-1 rounded bg-[#2385D1] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#1b6fb1]">
                    {uploadingMedia === 'video' ? t('Uploading...', 'अपलोड...') : t('Upload Video', 'भिडियो अपलोड')}
                    <input
                      type="file"
                      accept=".mp4,.webm"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleMediaUpload(f, 'video');
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={jobForm.videoUrl}
                  onChange={(e) => setJobForm({ ...jobForm, videoUrl: e.target.value })}
                  placeholder="https://youtube.com/... or upload MP4/WEBM above"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowComposer(false);
                  setEditingJobId(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-[#102A43]"
              >
                {t('Cancel', 'रद्द गर्नुहोस्')}
              </button>
              <button
                type="submit"
                disabled={savingJob}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117a3a] text-white text-sm font-bold shadow-sm disabled:opacity-60"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>
                  {savingJob
                    ? t('Publishing...', 'प्रकाशित हुँदै...')
                    : editingJobId
                    ? t('Save Changes', 'परिवर्तन सुरक्षित गर्नुहोस्')
                    : t('Publish Job Vacancy', 'रोजगारी विज्ञापन प्रकाशित गर्नुहोस्')}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Search & Multi-Filter Strip */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search job title, company, skill, or district...', 'पद, कम्पनी, सीप वा जिल्ला खोज्नुहोस्...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-9 pr-3 py-2.5 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
              >
                <option value="">{t('All Job Categories', 'सबै रोजगारी क्षेत्र')}</option>
                {JOB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
              >
                <option value="">{t('All Work Types', 'सबै कार्य प्रकार')}</option>
                {EMPLOYMENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setCategory('');
                setEmploymentType('');
                setQuery('');
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 border ${
                !category ? 'bg-[#102A43] text-white border-[#102A43]' : 'bg-[#F5F8FC] text-[#102A43] border-slate-200'
              }`}
            >
              {t('All Jobs', 'सबै')} ({vacancies.length})
            </button>
            {['IT & Software', 'Healthcare & Nursing', 'Government Jobs', 'Banking Jobs', 'Teaching Jobs', 'Private Company Jobs'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(category === cat ? '' : cat)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 border ${
                  category === cat
                    ? 'bg-[#159447] text-white border-[#159447]'
                    : 'bg-white text-[#102A43] border-slate-200 hover:border-[#159447]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Vacancy Cards Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
            <div className="font-display font-bold text-lg text-[#102A43]">
              {t('No matching job vacancies found', 'तपाईंले खोजेको रोजगारी विज्ञापन भेटिएन')}
            </div>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('');
                setEmploymentType('');
              }}
              className="px-4 py-2 rounded-lg bg-[#102A43] text-white text-xs font-semibold"
            >
              {t('Reset Filters', 'फिल्टर हटाउनुहोस्')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((vac) => {
              const safeImg = getSafeUrl(vac.imageUrl);
              const safeVid = getSafeUrl(vac.videoUrl);
              const showVideo = Boolean(openMediaJobIds[vac.id]);
              return (
                <article
                  key={vac.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#159447] hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {(safeImg || safeVid) && (
                      <div className="relative bg-slate-100 border-b border-slate-100">
                        {showVideo && safeVid ? (
                          <div className="p-2">
                            <RichMediaViewer
                              videoUrl={safeVid}
                              alt={t(vac.titleEn, vac.titleNe)}
                              compact={true}
                            />
                          </div>
                        ) : safeImg ? (
                          <Link to={`/vacancies/${vac.slug}`} className="block h-44 overflow-hidden">
                            <SafeImage
                              src={safeImg}
                              alt={t(vac.titleEn, vac.titleNe)}
                              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                            />
                          </Link>
                        ) : null}

                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-[#102A43]/90 text-white text-[10px] font-bold">
                            {vac.employmentType || 'Full-Time'}
                          </span>
                          {vac.isFeaturedOnHome && (
                            <span className="px-2 py-0.5 rounded bg-[#159447] text-white text-[10px] font-bold">
                              {t('Featured', 'प्रमुख')}
                            </span>
                          )}
                        </div>

                        {safeVid && (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMediaJobIds((prev) => ({ ...prev, [vac.id]: !prev[vac.id] }))
                            }
                            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D93829] hover:bg-[#b92c20] text-white text-[11px] font-bold shadow"
                          >
                            <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{showVideo ? t('Show Photo', 'फोटो') : t('Watch Video', 'भिडियो')}</span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-[#2385D1]">{vac.category}</span>
                        <span>{formatNepaliStatus(vac.verificationStatus, lang)}</span>
                      </div>

                      <Link to={`/vacancies/${vac.slug}`} className="block group">
                        <h2 className="font-display font-bold text-lg text-[#102A43] group-hover:text-[#159447] leading-snug line-clamp-2">
                          {t(vac.titleEn, vac.titleNe)}
                        </h2>
                      </Link>

                      <div className="text-sm font-semibold text-[#159447] inline-flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t(vac.organizationEn, vac.organizationNe)}</span>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {t(
                          vac.descriptionEn || vac.qualificationEn,
                          vac.descriptionNe || vac.qualificationNe
                        )}
                      </p>

                      <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#2385D1] shrink-0" aria-hidden="true" />
                          <span className="truncate">{t(vac.locationEn, vac.locationNe)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 truncate font-mono-tabular">
                          <Calendar className="w-3.5 h-3.5 text-[#D93829] shrink-0" aria-hidden="true" />
                          <span>{vac.deadline}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-4 pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#102A43] font-mono-tabular truncate">
                        {vac.salary || t('Competitive', 'सहमतिमा')}
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {vac.openingsCount || 1} {t('Openings', 'पद')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setApplyFeedback(null);
                          setApplyModalVacancy(vac);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447] hover:bg-[#117a3a] text-white text-xs font-bold transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Apply Now', 'आवेदन दिनुहोस्')}</span>
                      </button>

                      <Link
                        to={`/vacancies/${vac.slug}`}
                        className="px-3 py-2 rounded-lg border border-slate-300 hover:border-[#2385D1] text-[#102A43] text-xs font-semibold transition-colors"
                      >
                        {t('Details', 'विवरण')}
                      </Link>
                    </div>

                    {canManageVacancy(vac) && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                        <span className="text-slate-400 truncate">
                          {vac.postedByName || 'Manage Post'}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(vac)}
                            className="inline-flex items-center gap-1 text-[#2385D1] font-semibold hover:underline"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>{t('Edit', 'सम्पादन')}</span>
                          </button>
                          {confirmDeleteId === vac.id ? (
                            <button
                              type="button"
                              disabled={deletingId === vac.id}
                              onClick={() => handleDeleteJob(vac.id)}
                              className="px-2 py-0.5 rounded bg-[#D93829] text-white font-semibold"
                            >
                              {t('Confirm?', 'पक्का?')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(vac.id)}
                              className="inline-flex items-center gap-1 text-red-600 font-semibold hover:underline"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>{t('Delete', 'मेटाउ')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Apply Modal */}
      {applyModalVacancy && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-bold text-[#159447] uppercase tracking-wider">
                  {applyModalVacancy.organizationEn}
                </div>
                <h2 className="font-display font-bold text-xl text-[#102A43] mt-0.5">
                  {t(`Apply: ${applyModalVacancy.titleEn}`, `आवेदन: ${applyModalVacancy.titleNe}`)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApplyModalVacancy(null)}
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#102A43]"
                aria-label="Close application form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderApplyFormFields(applyModalVacancy)}
          </div>
        </div>
      )}
    </div>
  );
}
