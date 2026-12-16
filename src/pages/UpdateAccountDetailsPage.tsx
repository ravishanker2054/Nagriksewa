import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  GraduationCap,
  LogIn,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
  User,
  UserCheck,
} from 'lucide-react';
import heroNepalImg from '../assets/images/hero_nepal_digital_1796396250320.jpg';
import citizenDocsImg from '../assets/images/category_citizen_docs_1796396249539.jpg';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SeoHead } from '../components/SeoHead';
import { BsDatePicker } from '../components/BsDatePicker';
import { SafeImage } from '../components/SafeImage';
import { getSafeUrl } from '../lib/media';
import { syncCurrentUserToFirestore } from '../lib/firestoreUsers';
import {
  BUSINESS_ROLES,
  BUSINESS_TYPES,
  EMPTY_OCCUPATION_DETAILS,
  EMPLOYMENT_SECTORS,
  STUDENT_LEVELS,
  parseOccupationDetails,
  sanitizeOccupationType,
  type OccupationDetails,
  type OccupationType,
} from '../lib/profileExtras';

export function UpdateAccountDetailsPage() {
  const { t } = useLanguage();
  const { user, profile, loading, authFetch, refreshProfile } = useAuth();
  const { provinces } = useData();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('Male');
  const [provinceId, setProvinceId] = useState('');
  const [address, setAddress] = useState('');
  const [dobBs, setDobBs] = useState('');
  const [occupationType, setOccupationType] = useState<OccupationType>('');
  const [occDetails, setOccDetails] = useState<OccupationDetails>(EMPTY_OCCUPATION_DETAILS);
  const [avatarUrl, setAvatarUrl] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    const parsedOcc = parseOccupationDetails(profile.occupationDetailsJson);
    setFullName(profile.fullName || '');
    setPhone(profile.phone || '');
    setGender(profile.gender || 'Male');
    setProvinceId(profile.provinceId ? String(profile.provinceId) : '');
    setAddress(profile.address || '');
    setDobBs(profile.dobBs || parsedOcc.dobBs || '');
    setOccupationType(sanitizeOccupationType(profile.occupationType));
    setOccDetails(parsedOcc);
    setAvatarUrl(profile.avatarUrl || '');
  }, [profile]);

  const updateOccDetail = (key: keyof OccupationDetails, val: string) => {
    setOccDetails((prev) => ({ ...prev, [key]: val }));
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/community/media', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t('Unable to upload photo.', 'फोटो अपलोड गर्न सकिएन।'));
      }
      setAvatarUrl(data.url || '');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('Unable to upload photo.', 'फोटो अपलोड गर्न सकिएन।'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!fullName.trim()) {
      setError(t('Please enter your Full Name.', 'कृपया आफ्नो पूरा नाम राख्नुहोस्।'));
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 7) {
      setError(t('Please enter a valid Phone Number.', 'कृपया सही मोबाइल / फोन नम्बर राख्नुहोस्।'));
      return;
    }
    if (!gender) {
      setError(t('Please choose your Gender.', 'कृपया लिङ्ग छान्नुहोस्।'));
      return;
    }
    if (!provinceId) {
      setError(t('Please select your Province.', 'कृपया आफ्नो प्रदेश छान्नुहोस्।'));
      return;
    }
    if (!address.trim()) {
      setError(t('Please enter your Full Address.', 'कृपया आफ्नो पूरा ठेगाना राख्नुहोस्।'));
      return;
    }
    if (!dobBs.trim()) {
      setError(
        t(
          'Please select your Date of Birth in B.S. (Year, Month, and Day).',
          'कृपया आफ्नो जन्म मिति वि.सं. (BS) मा छान्नुहोस्।'
        )
      );
      return;
    }

    setSaving(true);
    try {
      const nextOccPayload: OccupationDetails = {
        ...occDetails,
        dobBs: dobBs.trim(),
      };
      const numericProvinceId = Number(provinceId) || null;

      const res = await authFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          gender,
          provinceId: numericProvinceId,
          address: address.trim(),
          dobBs: dobBs.trim(),
          occupationType,
          occupationDetailsJson: JSON.stringify(nextOccPayload),
          avatarUrl,
          accountDetailsCompleted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t('Unable to save account details.', 'विवरण सुरक्षित गर्न सकिएन।'));
      }

      try {
        await syncCurrentUserToFirestore({
          uid: data.profile?.uid || profile?.uid || '',
          email: data.profile?.email || profile?.email || '',
          fullName: fullName.trim(),
          phone: phone.trim(),
          gender,
          address: address.trim(),
          dateOfBirth: data.profile?.dateOfBirth || profile?.dateOfBirth || '',
          dobBs: dobBs.trim(),
          provinceId: numericProvinceId || 0,
          accountDetailsCompleted: true,
          occupationType,
          preferredLanguage: profile?.preferredLanguage || 'en',
          role: profile?.role,
          authProvider: profile?.authProvider || 'google',
          photoUrl: avatarUrl,
          loginCount: profile?.loginCount ?? 1,
        });
      } catch {
        // Non-blocking Firestore mirror
      }

      await refreshProfile();
      setSuccessMsg(
        t(
          'Account details updated successfully! Moving to Home Page...',
          'तपाईंको खाता विवरण सफलतापूर्वक सुरक्षित भयो! गृहपृष्ठमा जाँदैछ...'
        )
      );
      window.setTimeout(() => {
        navigate('/', { replace: true });
      }, 350);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('Unable to save account details.', 'विवरण सुरक्षित गर्न सकिएन।')
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#EEF2F7] min-h-[60vh]">
        <div className="max-w-5xl mx-auto px-4 py-12">
          <div className="h-72 bg-white rounded-3xl border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-600">
            {t('Loading account details...', 'खाता विवरण लोड हुँदैछ...')}
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] bg-[#EEF2F7] py-12 px-4 flex items-center justify-center">
        <SeoHead title="Update Your Account Details" />
        <div className="max-w-xl w-full bg-white border-2 border-slate-200 rounded-3xl shadow-2xl overflow-hidden">
          <div className="relative h-44 overflow-hidden">
            <img
              src={heroNepalImg}
              alt={t('NagrikSewa Citizen Account', 'नागरिक सेवा खाता')}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D6B]/95 via-[#102A43]/65 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 text-white">
              <div className="text-xs font-extrabold text-[#FACC15] uppercase tracking-wider">
                {t('Citizen Profile Setup', 'नागरिक खाता विवरण')}
              </div>
              <h1 className="font-display font-black text-2xl sm:text-3xl mt-0.5">
                {t('Update Your Account Details', 'तपाईंको खाता विवरण अद्यावधिक गर्नुहोस्')}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 text-center space-y-5">
            <p className="text-[15.5px] font-medium text-slate-600 leading-relaxed">
              {t(
                'Please sign in or create an account first so we can securely link your Name, Phone, Gender, Province, Address, B.S. Date of Birth, and Photo to your NagrikSewa citizen profile.',
                'कृपया पहिले लगइन वा दर्ता गर्नुहोस् ताकि तपाईंको नाम, फोन, लिङ्ग, प्रदेश, ठेगाना, वि.सं. जन्म मिति र फोटो सुरक्षित रूपमा खातामा जोड्न सकियोस्।'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login?next=/update-account"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-black text-base shadow-md transition-colors"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>{t('Sign In to Update Account Details', 'लगइन गरी विवरण अद्यावधिक गर्नुहोस्')}</span>
              </Link>
              <Link
                to="/register?next=/update-account"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-display font-black text-base shadow-md transition-colors"
              >
                <span>{t('Create New Account', 'नयाँ खाता खोल्नुहोस्')}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const completedStepsCount = [
    Boolean(fullName.trim()),
    Boolean(phone.trim()),
    Boolean(gender),
    Boolean(provinceId),
    Boolean(address.trim()),
    Boolean(dobBs.trim()),
  ].filter(Boolean).length;

  const safeAvatarPreview = getSafeUrl(avatarUrl);

  return (
    <div className="min-h-screen bg-[#EEF2F7] py-7 sm:py-10 px-3 sm:px-6">
      <SeoHead
        title={t('Update Your Account Details — NagrikSewa', 'खाता विवरण अद्यावधिक — नागरिक सेवा')}
        description="Complete or update your NagrikSewa citizen account details with Name, Phone, Gender, Province, Full Address, B.S. Date of Birth, Optional Occupation, and Photo."
      />

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Vibrant Classic Graphic Header Banner */}
        <section className="relative rounded-3xl overflow-hidden shadow-xl border-2 border-[#2385D1]/30 bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white">
          <div className="h-2 w-full bg-gradient-to-r from-[#FACC15] via-[#EA580C] to-[#159447]" />
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FACC15] text-[#111827] text-xs font-black shadow-sm">
                  <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {profile?.accountDetailsCompleted
                      ? t('Account Profile Active · Edit Anytime', 'खाता विवरण सक्रिय · अद्यावधिक गर्नुहोस्')
                      : t('Step 1 After Sign-In · Complete Your Citizen Profile', 'लगइनपछिको पहिलो चरण · विवरण पूरा गर्नुहोस्')}
                  </span>
                </div>

                <h1 className="font-display font-black text-3xl sm:text-4xl lg:text-[2.6rem] leading-tight tracking-tight text-white">
                  {t('Update Your Account Details', 'तपाईंको खाता विवरण अद्यावधिक गर्नुहोस्')}
                </h1>

                <p className="text-[15.5px] sm:text-base text-white/90 font-medium leading-relaxed max-w-xl">
                  {t(
                    'Quick, easy 1-page citizen registration — fill in your essential details below (Date of Birth in Bikram Sambat B.S., Occupation optional) and upload your photo.',
                    'सजिलो १-पाने नागरिक विवरण फारम — नाम, फोन, लिङ्ग, प्रदेश, ठेगाना, वि.सं. (BS) जन्म मिति, ऐच्छिक पेशा र फोटो राखी सबमिट गर्नुहोस्।'
                  )}
                </p>
              </div>

              {/* Clean Progress Indicator */}
              <div className="bg-white/10 border border-white/25 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                  <span className="text-[#FACC15]">
                    {t('Essential Details Progress', 'मुख्य विवरण प्रगति')}
                  </span>
                  <span className="font-mono-tabular text-white">
                    {completedStepsCount} / 6 {t('Ready', 'पूरा')}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-black/25 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FACC15] via-[#EA580C] to-[#4ADE80] transition-all duration-300"
                    style={{ width: `${Math.round((completedStepsCount / 6) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Graphic Visual Collage */}
            <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-full bg-[#0B2D6B] overflow-hidden">
              <img
                src={heroNepalImg}
                alt={t('Nepal Digital Citizen Profile', 'नेपाल डिजिटल नागरिक सेवा')}
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B2D6B]/85 via-[#0B2D6B]/30 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 sm:left-auto sm:w-64 bg-white text-[#102A43] rounded-2xl p-3 shadow-xl border-2 border-[#FACC15] flex items-center gap-3">
                <img
                  src={citizenDocsImg}
                  alt={t('Citizen Service Visual', 'नागरिक सेवा')}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200"
                />
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#EA580C]">
                    {t('One-Time Setup', 'एकपटकको सहज दर्ता')}
                  </div>
                  <div className="text-[12px] font-bold text-[#0B2D6B] leading-snug">
                    {t(
                      'Next sign-ins go straight to Home Page!',
                      'अर्को लगइन सिधै गृहपृष्ठमा खुल्छ!'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Classical-Modern Registration Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border-2 border-slate-200 rounded-3xl shadow-xl overflow-hidden"
        >
          <div className="p-5 sm:p-8 space-y-7">
            {error && (
              <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-200 text-sm font-bold text-red-700">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-sm font-bold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#159447] shrink-0" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* 1. Photo Upload Studio */}
            <div className="rounded-2xl bg-[#F5F8FC] border-2 border-[#2385D1]/30 p-5 flex flex-col sm:flex-row items-center gap-5">
              <div className="relative shrink-0">
                {safeAvatarPreview ? (
                  <SafeImage
                    src={safeAvatarPreview}
                    alt={fullName || t('Citizen Photo', 'नागरिक फोटो')}
                    className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover border-4 border-white shadow-lg bg-white"
                  />
                ) : (
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-4 border-white shadow-lg flex flex-col items-center justify-center gap-1">
                    <Camera className="w-9 h-9 text-[#FACC15]" aria-hidden="true" />
                    <span className="text-[11px] font-extrabold tracking-wide text-[#FACC15]">
                      {t('PHOTO', 'फोटो')}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2.5">
                <div>
                  <h2 className="font-display font-black text-lg sm:text-xl text-[#0B2D6B]">
                    {t('Your Profile Photo', 'तपाईंको प्रोफाइल फोटो')}
                  </h2>
                  <p className="text-sm font-medium text-slate-600">
                    {t(
                      'Upload a clear face photo for your NagrikSewa citizen account and service forms.',
                      'नागरिक सेवा खाता तथा आवेदन फारमका लागि आफ्नो स्पष्ट फोटो अपलोड गर्नुहोस्।'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-sm font-extrabold cursor-pointer shadow-sm transition-colors">
                    <Upload className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                    <span>
                      {uploadingPhoto
                        ? t('Uploading Photo...', 'फोटो अपलोड हुँदैछ...')
                        : avatarUrl
                        ? t('Change Photo', 'फोटो परिवर्तन गर्नुहोस्')
                        : t('Upload Photo', 'फोटो अपलोड गर्नुहोस्')}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={(e) => {
                        handlePhotoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border-2 border-rose-200 hover:bg-rose-50 text-rose-700 text-sm font-extrabold transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>{t('Remove', 'हटाउनुहोस्')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Core Citizen Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Name */}
              <div className="rounded-2xl bg-[#F5F8FC] border-2 border-slate-200 p-4 space-y-2">
                <label className="flex items-center gap-2 text-sm font-extrabold text-[#0B2D6B]">
                  <User className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
                  <span>{t('Full Name', 'पूरा नाम')} *</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('e.g. Ram Bahadur Thapa', 'जस्तै: राम बहादुर थापा')}
                  className="w-full bg-white border-2 border-slate-200 focus:border-[#2385D1] rounded-xl px-4 py-3 text-[15.5px] font-bold text-[#102A43] focus:outline-none"
                />
              </div>

              {/* Phone Number */}
              <div className="rounded-2xl bg-[#F5F8FC] border-2 border-slate-200 p-4 space-y-2">
                <label className="flex items-center gap-2 text-sm font-extrabold text-[#0B2D6B]">
                  <Phone className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                  <span>{t('Phone Number', 'फोन / मोबाइल नम्बर')} *</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full bg-white border-2 border-slate-200 focus:border-[#159447] rounded-xl px-4 py-3 text-[15.5px] font-bold font-mono-tabular text-[#102A43] focus:outline-none"
                />
              </div>

              {/* Gender Option */}
              <div className="md:col-span-2 rounded-2xl bg-[#F5F8FC] border-2 border-slate-200 p-4 space-y-2.5">
                <label className="block text-sm font-extrabold text-[#0B2D6B]">
                  {t('Gender Option', 'लिङ्ग छान्नुहोस्')} *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup">
                  {[
                    { value: 'Male', en: 'Male', ne: 'पुरुष', tone: 'bg-[#0B2D6B] text-white border-[#0B2D6B]' },
                    { value: 'Female', en: 'Female', ne: 'महिला', tone: 'bg-[#EA580C] text-white border-[#C2410C]' },
                    { value: 'Other', en: 'Other', ne: 'अन्य', tone: 'bg-[#159447] text-white border-[#117A3B]' },
                  ].map((opt) => {
                    const active = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setGender(opt.value)}
                        className={`px-4 py-3.5 rounded-xl font-display font-black text-base flex items-center justify-center gap-2 transition-all border-2 ${
                          active
                            ? `${opt.tone} shadow-md`
                            : 'bg-white text-[#102A43] border-slate-200 hover:border-[#2385D1]'
                        }`}
                      >
                        <span>{active ? '✓ ' : ''}{t(opt.en, opt.ne)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Province Option */}
              <div className="rounded-2xl bg-[#F5F8FC] border-2 border-slate-200 p-4 space-y-2">
                <label className="flex items-center gap-2 text-sm font-extrabold text-[#0B2D6B]">
                  <MapPin className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  <span>{t('Province Option', 'प्रदेश छान्नुहोस्')} *</span>
                </label>
                <select
                  required
                  value={provinceId}
                  onChange={(e) => setProvinceId(e.target.value)}
                  className="w-full bg-white border-2 border-slate-200 focus:border-[#2385D1] rounded-xl px-4 py-3 text-[15.5px] font-bold text-[#102A43] focus:outline-none"
                >
                  <option value="">{t('Select Your Province', 'आफ्नो प्रदेश छान्नुहोस्')}</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t(p.nameEn, p.nameNe)} ({t(p.capitalEn, p.capitalNe)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Full Address Option */}
              <div className="rounded-2xl bg-[#F5F8FC] border-2 border-slate-200 p-4 space-y-2">
                <label className="flex items-center gap-2 text-sm font-extrabold text-[#0B2D6B]">
                  <MapPin className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                  <span>{t('Full Address Option', 'पूरा ठेगाना')} *</span>
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t(
                    'e.g. Malangwa-10, Sarlahi / Kathmandu-10',
                    'जस्तै: मलंगवा-१०, सर्लाही / काठमाडौं-१०'
                  )}
                  className="w-full bg-white border-2 border-slate-200 focus:border-[#2385D1] rounded-xl px-4 py-3 text-[15.5px] font-bold text-[#102A43] focus:outline-none"
                />
              </div>

              {/* Date of Birth in BS ONLY (NOT AD) */}
              <div className="md:col-span-2 rounded-2xl bg-[#F5F8FC] border-2 border-[#FACC15] p-5">
                <BsDatePicker
                  value={dobBs}
                  onChange={setDobBs}
                  required={true}
                  labelEn="Date of Birth in B.S. (Bikram Sambat Only — Not A.D.)"
                  labelNe="जन्म मिति वि.सं. (B.S. मात्र — ई.सं. होइन)"
                />
              </div>
            </div>

            {/* 3. Occupation / Current Status — Completely Optional (No part compulsory) */}
            <div className="rounded-2xl bg-[#F5F8FC] border-2 border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-black text-lg text-[#0B2D6B]">
                    {t('Occupation / Current Status', 'पेशा / हालको अवस्था')}{' '}
                    <span className="text-sm font-extrabold text-[#159447]">
                      {t('(Optional — No Part Compulsory)', '(ऐच्छिक — कुनै पनि भाग अनिवार्य छैन)')}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
                    {t(
                      'Choose if you want to share your status, or leave blank and submit right away.',
                      'चाहनुहुन्छ भने छान्नुहोस्, नत्र खाली छोडेर सिधै सबमिट गर्न सक्नुहुन्छ।'
                    )}
                  </p>
                </div>

                {occupationType && (
                  <button
                    type="button"
                    onClick={() => setOccupationType('')}
                    className="px-3.5 py-1.5 rounded-xl bg-white border-2 border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-extrabold"
                  >
                    {t('Skip / Clear Occupation', 'पेशा हटाउनुहोस्')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup">
                {[
                  {
                    value: 'employee' as const,
                    en: 'Employee',
                    ne: 'कर्मचारी / जागिरे',
                    descEn: 'Gov / Private / NGO (Optional)',
                    descNe: 'सरकारी / निजी / संस्था (ऐच्छिक)',
                    icon: Briefcase,
                  },
                  {
                    value: 'businessman' as const,
                    en: 'Businessman',
                    ne: 'व्यवसायी / उद्यमी',
                    descEn: 'Shop / Enterprise (Optional)',
                    descNe: 'व्यापार / उद्योग (ऐच्छिक)',
                    icon: Store,
                  },
                  {
                    value: 'student' as const,
                    en: 'Student',
                    ne: 'विद्यार्थी',
                    descEn: 'School / College (Optional)',
                    descNe: 'विद्यालय / कलेज (ऐच्छिक)',
                    icon: GraduationCap,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = occupationType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setOccupationType(active ? '' : opt.value)}
                      className={`text-left rounded-2xl border-2 p-4 flex items-start gap-3 transition-all ${
                        active
                          ? 'bg-emerald-50 border-[#159447] ring-2 ring-[#159447]/20 shadow-sm'
                          : 'bg-white border-slate-200 hover:border-[#2385D1]'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#159447] text-white' : 'bg-[#EEF2F7] text-[#0B2D6B]'
                        }`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="text-sm font-black text-[#0B2D6B]">
                          {active ? '✓ ' : ''}
                          {t(opt.en, opt.ne)}
                        </div>
                        <div className="text-xs font-medium text-slate-600 mt-0.5">
                          {t(opt.descEn, opt.descNe)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {occupationType === 'employee' && (
                <div className="p-4 rounded-2xl bg-white border border-emerald-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Position / Designation (Optional)', 'पद / दर्जा (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.position}
                      onChange={(e) => updateOccDetail('position', e.target.value)}
                      placeholder={t('e.g. Accountant / Officer', 'जस्तै: लेखापाल / अधिकृत')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Employment Sector (Optional)', 'सेवा क्षेत्र (ऐच्छिक)')}
                    </label>
                    <select
                      value={occDetails.employmentSector}
                      onChange={(e) => updateOccDetail('employmentSector', e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    >
                      {EMPLOYMENT_SECTORS.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Office / Organization Name (Optional)', 'कार्यालयको नाम (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.officeName}
                      onChange={(e) => updateOccDetail('officeName', e.target.value)}
                      placeholder={t('e.g. Nepal Telecom', 'जस्तै: नेपाल टेलिकम')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Office Address (Optional)', 'कार्यालयको ठेगाना (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.officeAddress}
                      onChange={(e) => updateOccDetail('officeAddress', e.target.value)}
                      placeholder={t('e.g. Malangwa / Kathmandu', 'जस्तै: मलंगवा / काठमाडौं')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                </div>
              )}

              {occupationType === 'businessman' && (
                <div className="p-4 rounded-2xl bg-white border border-blue-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2 flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8]">
                    <Building2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Business Details (All Optional)', 'व्यवसाय विवरण (सबै ऐच्छिक)')}</span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Business Name (Optional)', 'व्यवसायको नाम (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.businessName}
                      onChange={(e) => updateOccDetail('businessName', e.target.value)}
                      placeholder={t('e.g. Krishna Dairy Udhyog', 'जस्तै: कृष्ण डेरी उद्योग')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Business Category (Optional)', 'व्यवसाय वर्ग (ऐच्छिक)')}
                    </label>
                    <select
                      value={occDetails.businessType}
                      onChange={(e) => updateOccDetail('businessType', e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    >
                      {BUSINESS_TYPES.map((bt) => (
                        <option key={bt} value={bt}>
                          {bt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Business Address (Optional)', 'व्यवसायको ठेगाना (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.businessAddress}
                      onChange={(e) => updateOccDetail('businessAddress', e.target.value)}
                      placeholder={t('e.g. Malangwa-10, Sarlahi', 'जस्तै: मलंगवा-१०')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Role in Business (Optional)', 'भूमिका (ऐच्छिक)')}
                    </label>
                    <select
                      value={occDetails.businessRole}
                      onChange={(e) => updateOccDetail('businessRole', e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    >
                      {BUSINESS_ROLES.map((br) => (
                        <option key={br} value={br}>
                          {br}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {occupationType === 'student' && (
                <div className="p-4 rounded-2xl bg-white border border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Education Level (Optional)', 'अध्ययन तह (ऐच्छिक)')}
                    </label>
                    <select
                      value={occDetails.studentLevel}
                      onChange={(e) => updateOccDetail('studentLevel', e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    >
                      {STUDENT_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('Faculty / Major (Optional)', 'संकाय / विषय (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.studentFaculty}
                      onChange={(e) => updateOccDetail('studentFaculty', e.target.value)}
                      placeholder={t('e.g. Management / Science', 'जस्तै: व्यवस्थापन / विज्ञान')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('School / College Name (Optional)', 'विद्यालय / कलेज (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.schoolOrCollegeName}
                      onChange={(e) => updateOccDetail('schoolOrCollegeName', e.target.value)}
                      placeholder={t('e.g. Tribhuvan University', 'जस्तै: त्रिभुवन विश्वविद्यालय')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102A43] mb-1">
                      {t('School / College Address (Optional)', 'ठेगाना (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={occDetails.schoolOrCollegeAddress}
                      onChange={(e) => updateOccDetail('schoolOrCollegeAddress', e.target.value)}
                      placeholder={t('e.g. Kirtipur, Kathmandu', 'जस्तै: कीर्तिपुर, काठमाडौं')}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#102A43]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 4. Prominent Colorful Submit Footer */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t-2 border-slate-200">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600">
                <ShieldCheck className="w-5 h-5 text-[#159447] shrink-0" aria-hidden="true" />
                <span>
                  {t(
                    'Your citizen account details are safely stored & synced with NagrikSewa Admin Directory.',
                    'तपाईंको खाता विवरण सुरक्षित रूपमा सुरक्षित भई गृहपृष्ठमा लैजान्छ।'
                  )}
                </span>
              </div>

              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#159447] hover:brightness-105 text-white font-display font-black text-lg inline-flex items-center justify-center gap-2.5 shadow-lg transition-all disabled:opacity-50"
              >
                <span>
                  {saving
                    ? t('Submitting Details...', 'सुरक्षित हुँदैछ...')
                    : t('Submit & Go to Home Page', 'सबमिट गरी गृहपृष्ठमा जानुहोस्')}
                </span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
