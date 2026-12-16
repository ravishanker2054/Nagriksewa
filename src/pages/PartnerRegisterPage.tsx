import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  MapPin,
  Phone,
  Sparkles,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl, withBasePath } from '../lib/media';
import { BsDatePicker } from '../components/BsDatePicker';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

const NAGRIKSEWA_COVER_POSTER = withBasePath(
  '/assets/aistudio/file_0000000064888211ac42f22e49620fb6_1262bf4f.png'
);
const NAGRIKSEWA_LOGO = withBasePath(
  '/assets/aistudio/file_000000005c588211b0239491058506d1_d0d688ee.jpg'
);

export function PartnerRegisterPage() {
  const { t } = useLanguage();
  const { user, profile, authFetch, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    gender: '',
    dobBs: '',
    officeName: '',
    officeAddress: '',
    partnerPosition: '',
    headline: '',
    expertise: '',
    bio: '',
    avatarUrl: '',
    isMentor: true,
  });

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setForm({
        fullName: profile.fullName || '',
        phone: profile.phone || '',
        address: profile.address || '',
        gender: profile.gender || '',
        dobBs: profile.dobBs || '',
        officeName: profile.officeName || '',
        officeAddress: profile.officeAddress || '',
        partnerPosition: profile.partnerPosition || '',
        headline: profile.headline || '',
        expertise: profile.expertise || '',
        bio: profile.bio || '',
        avatarUrl: profile.avatarUrl || '',
        isMentor: true,
      });
    }
  }, [profile]);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setForm((prev) => ({ ...prev, avatarUrl: data.url }));
      setStatusMsg(t('Profile photo uploaded! Complete the form and submit below.', 'प्रोफाइल फोटो अपलोड भयो! विवरण भरेर बुझाउनुहोस्।'));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      setErrorMsg(t('Please sign in first to publish your partner profile.', 'प्रोफाइल प्रकाशित गर्न पहिले लगइन गर्नुहोस्।'));
      return;
    }
    if (!form.fullName.trim() || !form.phone.trim() || !form.officeName.trim()) {
      setErrorMsg(t('Please enter your Full Name, Mobile Number, and Office Name.', 'कृपया पूरा नाम, मोबाइल नम्बर र कार्यालयको नाम लेख्नुहोस्।'));
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          gender: form.gender.trim(),
          dobBs: form.dobBs.trim(),
          officeName: form.officeName.trim(),
          officeAddress: form.officeAddress.trim(),
          partnerPosition: form.partnerPosition.trim(),
          headline:
            form.headline.trim() ||
            [form.partnerPosition.trim(), form.officeName.trim()].filter(Boolean).join(' · '),
          expertise: form.expertise.trim(),
          bio: form.bio.trim(),
          avatarUrl: form.avatarUrl.trim(),
          isMentor: form.isMentor,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save partner profile.');
      await refreshProfile();
      navigate(`/partners/${encodeURIComponent(profile.uid)}`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save partner profile.');
    } finally {
      setSaving(false);
    }
  };

  const safePreviewAvatar = getSafeUrl(form.avatarUrl);
  const initials = (form.fullName || 'NP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="bg-[#EEF2F7] min-h-screen pb-14">
      <SeoHead
        title={t('Upload Your Partner Profile — Our Society', 'आफ्नो साझेदार प्रोफाइल अपलोड गर्नुहोस्')}
        description="Register and publish your verified Our Partner profile on NagrikSewa Society with circular photo, office details, direct call number, and services."
      />

      {/* Colorful Modern-Classic Registration Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B2D6B] via-[#134E9B] to-[#159447] text-white border-b-4 border-[#FACC15] shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <Link
              to="/partners"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('Back to Our Partners', 'साझेदार सूचीमा फर्कनुहोस्')}</span>
            </Link>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#FACC15] bg-white shrink-0 shadow">
                <SafeImage src={NAGRIKSEWA_LOGO} alt="NagrikSewa" className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#FACC15]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('NagrikSewa Society Registration', 'नागरिक सेवा समाज दर्ता')}</span>
                </div>
                <h1 className="font-display font-black text-2xl sm:text-4xl text-white tracking-tight">
                  {t('Upload Your Partner Profile', 'आफ्नो साझेदार प्रोफाइल अपलोड गर्नुहोस्')}
                </h1>
              </div>
            </div>

            <p className="text-sm text-white/90 max-w-2xl leading-relaxed">
              {t(
                'Fill in your profile photo, name, mobile number, office details, and services. Every profile welcomes citizens with the official NagrikSewa Society banner.',
                'आफ्नो फोटो, नाम, मोबाइल नम्बर, कार्यालय विवरण र सेवाहरू भर्नुहोस्। तपाईंको प्रोफाइल आधिकारिक नागरिक सेवा समाज ब्यानरसहित प्रकाशित हुनेछ।'
              )}
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-3 bg-white/10 backdrop-blur-sm border border-[#FACC15]/50 rounded-2xl p-3 shadow-lg shrink-0">
            <SafeImage
              src={NAGRIKSEWA_COVER_POSTER}
              alt="NagrikSewa Official Poster"
              className="w-20 h-28 rounded-xl object-cover border border-[#FACC15]"
            />
            <div className="max-w-[180px] space-y-1">
              <div className="text-xs font-black text-[#FACC15]">
                {t('Official Society Cover', 'आधिकारिक समाज कभर')}
              </div>
              <p className="text-[11px] text-white/90 leading-snug">
                {t(
                  'Your public profile automatically features the NagrikSewa "Welcome to Our Society" banner.',
                  'हरेक प्रोफाइलमा नागरिक सेवाको "हाम्रो समाजमा स्वागत छ" ब्यानर स्वतः देखिनेछ।'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {!user || !profile ? (
          <div className="bg-white border-2 border-[#2385D1] rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-md max-w-2xl mx-auto">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#0B2D6B] to-[#159447] text-[#FACC15] mx-auto flex items-center justify-center border-4 border-[#FACC15] shadow">
              <Users className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display font-black text-2xl text-[#0B2D6B]">
                {t('Sign In First to Upload Your Partner Profile', 'साझेदार प्रोफाइल अपलोड गर्न पहिले लगइन गर्नुहोस्')}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {t(
                  'Once you sign in or create an account, you can immediately upload your photo, office details, direct call number, and share posts, reels, and videos.',
                  'लगइन वा नयाँ खाता बनाएपछि तपाईंले तुरुन्तै फोटो, कार्यालय विवरण, फोन नम्बर र पोस्ट/रिल्स प्रकाशित गर्न सक्नुहुन्छ।'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-sm shadow transition-colors"
              >
                <UserCheck className="w-4 h-4" />
                <span>{t('Sign In Now', 'लगइन गर्नुहोस्')}</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#159447] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-sm shadow transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>{t('Create Free Account', 'नयाँ खाता खोल्नुहोस्')}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left: Colorful Multi-Section Registration Form */}
            <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5">
              {statusMsg && (
                <div className="p-3.5 bg-emerald-50 border-2 border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800">
                  {statusMsg}
                </div>
              )}
              {errorMsg && (
                <div className="p-3.5 bg-red-50 border-2 border-red-200 rounded-2xl text-xs font-bold text-red-700">
                  {errorMsg}
                </div>
              )}

              {/* Section 1: Circular Photo Upload */}
              <div className="bg-white border-2 border-[#2385D1]/30 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0B2D6B] flex items-center justify-center">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-black text-base sm:text-lg text-[#0B2D6B]">
                      {t('1. Your Profile Photo', '१. तपाईंको प्रोफाइल फोटो')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {t('Shown in circular Facebook-style cards across Our Partners', 'हाम्रा साझेदार सूची र प्रोफाइलमा गोलो फ्रेममा देखिनेछ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#FACC15] bg-[#0B2D6B] flex items-center justify-center shrink-0 shadow-md">
                    {safePreviewAvatar ? (
                      <SafeImage src={safePreviewAvatar} alt={form.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-display font-black text-2xl text-[#FACC15]">
                        {initials || 'NP'}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B2D6B] to-[#2385D1] hover:from-[#134E9B] hover:to-[#1D4ED8] text-white font-black text-xs sm:text-sm cursor-pointer shadow transition-all">
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingPhoto
                            ? t('Uploading Photo...', 'फोटो अपलोड हुँदै...')
                            : t('Upload Photo from Device', 'डिभाइसबाट फोटो अपलोड गर्नुहोस्')}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={form.avatarUrl}
                      onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                      placeholder={t('Or paste photo link (https://...)', 'वा फोटोको लिङ्क राख्नुहोस्...')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl px-3 py-2 text-xs text-[#102A43] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Personal & Direct Call Details */}
              <div className="bg-white border-2 border-[#159447]/30 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E8F5EE] text-[#159447] flex items-center justify-center">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-black text-base sm:text-lg text-[#0B2D6B]">
                      {t('2. Personal & Direct Call Details', '२. व्यक्तिगत तथा फोन सम्पर्क विवरण')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {t('Citizens can call you directly using your mobile number', 'नागरिकहरूले Call बटनबाट सिधै फोन गर्न सक्नेछन्')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Full Name *', 'पूरा नाम *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="e.g. Hari Shankar Sah"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#159447] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#102A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Mobile / Call Number *', 'मोबाइल / फोन नम्बर *')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+977-98XXXXXXXX"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#159447] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular font-semibold text-[#102A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Personal / Home Address *', 'व्यक्तिगत ठेगाना *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="e.g. Malangwa, Sarlahi"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#159447] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Gender', 'लिङ्ग')}
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#159447] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                    >
                      <option value="">{t('Select Gender', 'लिङ्ग छान्नुहोस्')}</option>
                      <option value="Male">{t('Male', 'पुरुष')}</option>
                      <option value="Female">{t('Female', 'महिला')}</option>
                      <option value="Other">{t('Other', 'अन्य')}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <BsDatePicker
                      value={form.dobBs}
                      onChange={(val) => setForm({ ...form, dobBs: val })}
                      labelEn="Date of Birth (B.S. — Optional)"
                      labelNe="जन्म मिति (वि.सं. — ऐच्छिक)"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Office & Partner Role */}
              <div className="bg-white border-2 border-[#EA580C]/30 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FFF3EC] text-[#EA580C] flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-black text-base sm:text-lg text-[#0B2D6B]">
                      {t('3. Office & Role Information', '३. कार्यालय तथा पद विवरण')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {t('Office Name is shown directly below your name on the Partners list', 'कार्यालयको नाम साझेदार सूचीमा तपाईंको नाममुनि देखिनेछ')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Office / Business / Organization Name *', 'कार्यालय / संस्थाको नाम *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.officeName}
                      onChange={(e) => setForm({ ...form, officeName: e.target.value })}
                      placeholder="e.g. Nepal Sewa Desk Pvt. Ltd."
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#EA580C] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#102A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Office Location / Address', 'कार्यालयको ठेगाना')}
                    </label>
                    <input
                      type="text"
                      value={form.officeAddress}
                      onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
                      placeholder="e.g. Putalisadak-31, Kathmandu"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#EA580C] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Position / Title', 'पद / भूमिका')}
                    </label>
                    <input
                      type="text"
                      value={form.partnerPosition}
                      onChange={(e) => setForm({ ...form, partnerPosition: e.target.value })}
                      placeholder="e.g. Regional Service Partner"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#EA580C] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Headline', 'संक्षिप्त शीर्षक')}
                    </label>
                    <input
                      type="text"
                      value={form.headline}
                      onChange={(e) => setForm({ ...form, headline: e.target.value })}
                      placeholder="e.g. Passport, PAN & Lok Sewa Guide"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#EA580C] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Services, Bio & Publish Toggle */}
              <div className="bg-white border-2 border-[#FACC15]/80 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FEF9C3] text-[#B45309] flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-black text-base sm:text-lg text-[#0B2D6B]">
                      {t('4. Services You Offer & About You', '४. सेवा क्षेत्र तथा परिचय')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {t('Helps citizens find you when searching by service', 'सेवा अनुसार खोज्दा तपाईंको प्रोफाइल सजिलै भेटिनेछ')}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Services / Expertise (comma separated)', 'सेवा तथा दक्षता')}
                  </label>
                  <input
                    type="text"
                    value={form.expertise}
                    onChange={(e) => setForm({ ...form, expertise: e.target.value })}
                    placeholder="e.g. Passport, Driving Licence, PAN/VAT, Company Registration"
                    className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#0B2D6B] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Short Bio / Welcome Message', 'संक्षिप्त परिचय / सन्देश')}
                  </label>
                  <textarea
                    rows={3}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder={t(
                      'Tell citizens about your office, experience, and how you assist them...',
                      'आफ्नो कार्यालय, अनुभव र नागरिकलाई प्रदान गर्ने सेवाबारे लेख्नुहोस्...'
                    )}
                    className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#0B2D6B] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F5F8FC] border border-slate-200 text-xs font-bold text-[#0B2D6B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isMentor}
                    onChange={(e) => setForm({ ...form, isMentor: e.target.checked })}
                    className="w-4 h-4 accent-[#159447]"
                  />
                  <span>
                    {t(
                      'Show my profile publicly in Our Partners Directory',
                      'मेरो प्रोफाइल हाम्रो साझेदार निर्देशिकामा सार्वजनिक रूपमा देखाउनुहोस्'
                    )}
                  </span>
                </label>

                <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                  <Link
                    to="/partners"
                    className="px-5 py-3 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700"
                  >
                    {t('Cancel', 'रद्द गर्नुहोस्')}
                  </Link>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-[#159447] via-[#0D9488] to-[#0B2D6B] hover:opacity-95 text-white font-black text-sm shadow-lg transition-all disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {saving
                        ? t('Publishing Profile...', 'प्रोफाइल प्रकाशित हुँदैछ...')
                        : t('Upload & Publish Partner Profile', 'प्रोफाइल अपलोड र प्रकाशित गर्नुहोस्')}
                    </span>
                  </button>
                </div>
              </div>
            </form>

            {/* Right: Live Facebook-Style Partner Card Preview */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-md">
                <div className="px-5 py-3 bg-[#0B2D6B] text-[#FACC15] text-xs font-black uppercase tracking-wider flex items-center justify-between">
                  <span>{t('Live Society Profile Preview', 'प्रोफाइलको प्रत्यक्ष पूर्वावलोकन')}</span>
                  <span>NAGRIKSEWA</span>
                </div>

                {/* Official NagrikSewa "Welcome to Our Society" Banner */}
                <div className="relative h-36 bg-[#0B2D6B] border-b-4 border-[#FACC15] overflow-hidden">
                  <SafeImage
                    src={NAGRIKSEWA_COVER_POSTER}
                    alt="NagrikSewa Cover"
                    className="w-full h-full object-cover opacity-40"
                  />
                  <div className="absolute inset-0 bg-gradient-to-br from-[#0B2D6B]/90 via-[#102A43]/80 to-[#159447]/85 flex flex-col items-center justify-center text-center px-3 pb-5">
                    <div className="text-[10px] font-black text-[#FACC15] tracking-wider">
                      NAGRIKSEWA · नागरिक सेवा
                    </div>
                    <div className="font-display font-black text-base text-white">
                      {t('Welcome to Our Society!', 'हाम्रो समाजमा स्वागत छ!')}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-6 text-center">
                  <div className="-mt-12 relative z-10 inline-flex w-24 h-24 rounded-full overflow-hidden border-4 border-white ring-4 ring-[#FACC15] bg-[#0B2D6B] items-center justify-center shadow-lg">
                    {safePreviewAvatar ? (
                      <SafeImage src={safePreviewAvatar} alt={form.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-display font-black text-2xl text-[#FACC15]">
                        {initials || 'NP'}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-black text-xl text-[#0B2D6B] mt-2">
                    {form.fullName.trim() || t('Your Full Name', 'तपाईंको पूरा नाम')}
                  </h3>
                  <p className="text-xs font-bold text-[#EA580C] mt-0.5">
                    {form.officeName.trim() || t('Your Office / Organization Name', 'तपाईंको कार्यालयको नाम')}
                  </p>
                  {form.partnerPosition && (
                    <p className="text-xs text-slate-500 mt-0.5">{form.partnerPosition}</p>
                  )}

                  {form.bio && (
                    <p className="text-xs text-slate-600 mt-2.5 line-clamp-3">{form.bio}</p>
                  )}

                  {/* Preview of Follow + Call Buttons */}
                  <div className="grid grid-cols-2 gap-2.5 mt-4">
                    <div className="py-2.5 px-3 rounded-xl bg-[#0B2D6B] text-white font-black text-xs inline-flex items-center justify-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{t('Follow', 'फलो')}</span>
                    </div>
                    <div className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#159447] to-[#0D9488] text-white font-black text-xs inline-flex items-center justify-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t('Call', 'फोन')}</span>
                    </div>
                  </div>

                  {/* Quick Details Preview */}
                  <div className="mt-4 pt-3 border-t border-slate-100 text-left space-y-1.5 text-xs text-slate-600">
                    {form.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#159447] shrink-0" />
                        <span>{form.address}</span>
                      </div>
                    )}
                    {form.officeAddress && (
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-[#0B2D6B] shrink-0" />
                        <span>{form.officeAddress}</span>
                      </div>
                    )}
                    {form.expertise && (
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                        <span className="line-clamp-2">{form.expertise}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
