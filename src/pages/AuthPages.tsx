import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth, type UserProfile } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SeoHead } from '../components/SeoHead';
import { OccupationAndDobFields } from '../components/OccupationAndDobFields';
import {
  EMPTY_OCCUPATION_DETAILS,
  type OccupationDetails,
  type OccupationType,
} from '../lib/profileExtras';

export function AuthPage({ mode }: { mode: 'login' | 'register' | 'forgot' }) {
  const { t } = useLanguage();
  const { user, profile, loading, signInWithGoogle, signInWithEmail, registerWithDetails } = useAuth();
  const { provinces } = useData();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next') || '';

  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register state (BS Date of Birth, Province, Optional Occupation)
  const [regForm, setRegForm] = useState({
    fullName: '',
    gender: 'Male',
    provinceId: '',
    dobBs: '',
    address: '',
    email: '',
    phone: '',
    occupationType: '' as OccupationType,
    password: '',
    confirmPassword: '',
  });
  const [regOccDetails, setRegOccDetails] = useState<OccupationDetails>(EMPTY_OCCUPATION_DETAILS);
  const [showRegPw, setShowRegPw] = useState(false);
  const [showRegConfirmPw, setShowRegConfirmPw] = useState(false);

  // Forgot password state
  const [forgotForm, setForgotForm] = useState({
    email: '',
    phone: '',
    note: '',
  });

  const resolvePostAuthRoute = useCallback(
    (signedProfile: UserProfile | null | undefined) => {
      if (!signedProfile?.accountDetailsCompleted) {
        return '/update-account';
      }
      if (nextParam && nextParam.startsWith('/')) {
        return nextParam;
      }
      return '/';
    },
    [nextParam]
  );

  useEffect(() => {
    if (!loading && user && profile) {
      navigate(resolvePostAuthRoute(profile), { replace: true });
    }
  }, [loading, user, profile, navigate, resolvePostAuthRoute]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const signedProfile = await signInWithGoogle();
      navigate(resolvePostAuthRoute(signedProfile), { replace: true });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('Google Sign-in was cancelled or failed.', 'Google लगइन रद्द भयो वा असफल भयो।')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const signedProfile = await signInWithEmail(identifier.trim(), loginPassword);
      navigate(resolvePostAuthRoute(signedProfile), { replace: true });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('Invalid email/mobile or password.', 'इमेल/मोबाइल वा पासवर्ड मिलेन।')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!regForm.dobBs.trim()) {
      setError(t('Please select your Date of Birth in B.S.', 'कृपया जन्म मिति (वि.सं.) छान्नुहोस्।'));
      return;
    }
    if (regForm.password.length < 8) {
      setError(t('Password must be at least 8 characters long.', 'पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ।'));
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setError(t('Password and Confirm Password do not match.', 'पासवर्ड र पुष्टि पासवर्ड मेल खाएन।'));
      return;
    }

    setBusy(true);
    try {
      const mergedOccDetails: OccupationDetails = {
        ...regOccDetails,
        dobBs: regForm.dobBs.trim(),
      };
      const signedProfile = await registerWithDetails({
        fullName: regForm.fullName.trim(),
        gender: regForm.gender,
        provinceId: regForm.provinceId ? Number(regForm.provinceId) : null,
        dobBs: regForm.dobBs.trim(),
        address: regForm.address.trim(),
        email: regForm.email.trim(),
        phone: regForm.phone.trim(),
        occupationType: regForm.occupationType,
        occupationDetailsJson: JSON.stringify(mergedOccDetails),
        accountDetailsCompleted: false,
        password: regForm.password,
        confirmPassword: regForm.confirmPassword,
      });
      navigate(resolvePostAuthRoute(signedProfile), { replace: true });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('Unable to register account.', 'खाता दर्ता गर्न सकिएन।')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(forgotForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('Unable to submit request.', 'अनुरोध पठाउन सकिएन।'));
      } else {
        setInfoMessage(
          data.message ||
            t(
              'Your password recovery request has been submitted.',
              'तपाईंको पासवर्ड पुनःप्राप्ति अनुरोध दर्ता भएको छ।'
            )
        );
      }
    } catch {
      setError(t('Network error. Please try again.', 'नेटवर्क त्रुटि। पुनः प्रयास गर्नुहोस्।'));
    } finally {
      setBusy(false);
    }
  };

  const passwordsMatch =
    regForm.confirmPassword.length === 0 || regForm.password === regForm.confirmPassword;

  return (
    <div className="bg-[#EEF2F7] py-10 px-4 min-h-[calc(100vh-4rem)]">
      <SeoHead
        title={
          mode === 'register'
            ? t('Citizen Registration Portal', 'नागरिक खाता दर्ता पोर्टल')
            : mode === 'forgot'
            ? t('Forgot Password & Account Recovery', 'पासवर्ड पुनःप्राप्ति')
            : t('Citizen Portal Sign In', 'नागरिक पोर्टल लगइन')
        }
      />

      <div className="max-w-2xl mx-auto">
        {/* Classic-Modern Colorful Header */}
        <div className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white rounded-t-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-4 border-[#FACC15] shadow-md">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#FACC15] font-black">
              <ShieldCheck className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
              <span>{t('NagrikSewa Citizen Portal', 'नागरिक सेवा पोर्टल')}</span>
            </div>
            <h1 className="font-display font-black text-xl sm:text-2xl mt-1">
              {mode === 'register'
                ? t('Create Your Citizen Account', 'नयाँ नागरिक खाता दर्ता गर्नुहोस्')
                : mode === 'forgot'
                ? t('Forgot Password / Account Recovery', 'पासवर्ड बिर्सनुभयो? खाता पुनःप्राप्ति')
                : t('Sign In to NagrikSewa', 'नागरिक सेवामा लगइन गर्नुहोस्')}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 border border-white/25 p-1 rounded-xl text-xs font-extrabold shrink-0">
            <Link
              to="/login"
              className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                mode === 'login' ? 'bg-[#FACC15] text-[#111827] shadow-xs' : 'text-white hover:bg-white/10'
              }`}
            >
              {t('Sign In', 'लगइन')}
            </Link>
            <Link
              to="/register"
              className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                mode === 'register' ? 'bg-[#FACC15] text-[#111827] shadow-xs' : 'text-white hover:bg-white/10'
              }`}
            >
              {t('Register', 'दर्ता')}
            </Link>
            <Link
              to="/forgot-password"
              className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                mode === 'forgot' ? 'bg-[#FACC15] text-[#111827] shadow-xs' : 'text-white hover:bg-white/10'
              }`}
            >
              {t('Forgot', 'बिर्सिएमा')}
            </Link>
          </div>
        </div>

        <div className="bg-white border-2 border-t-0 border-slate-200 rounded-b-2xl shadow-lg">
          {/* Form Area */}
          <div className="p-6 sm:p-8 space-y-5">
            {/* Easy Way: Continue with Google */}
            {mode !== 'forgot' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleSignIn}
                  className="w-full py-3.5 px-4 bg-[#F5F8FC] border-2 border-[#2385D1] hover:bg-white text-[#0B2D6B] text-base font-black rounded-xl flex items-center justify-center gap-3 transition-all shadow-sm disabled:opacity-50"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>
                    {busy
                      ? t('Connecting to Google...', 'Google सँग जोडिँदैछ...')
                      : t('Continue with Google Account', 'Google खाताबाट सजिलै लगइन / दर्ता गर्नुहोस्')}
                  </span>
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink mx-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {mode === 'register'
                      ? t('Or Register With Your Citizen Details', 'वा नागरिक विवरण सहित दर्ता गर्नुहोस्')
                      : t('Or Sign In With Email / Mobile & Password', 'वा इमेल / मोबाइल र पासवर्डबाट लगइन')}
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
              </>
            )}

            {error && (
              <div className="p-3.5 bg-red-50 border-2 border-red-200 rounded-xl text-sm text-red-700 font-bold">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="p-3.5 bg-emerald-50 border-2 border-emerald-200 rounded-xl text-sm text-emerald-800 font-bold">
                {infoMessage}
              </div>
            )}

            {/* LOGIN FORM */}
            {mode === 'login' && (
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1.5">
                    {t('Email Address or Mobile Number *', 'इमेल ठेगाना वा मोबाइल नम्बर *')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#2385D1] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={t('e.g. citizen@example.com or 98XXXXXXXX', 'उदा: name@example.com वा 98XXXXXXXX')}
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-extrabold text-[#0B2D6B]">
                      {t('Password *', 'पासवर्ड *')}
                    </label>
                    <Link to="/forgot-password" className="text-xs font-extrabold text-[#2385D1] hover:underline">
                      {t('Forgot Password?', 'पासवर्ड बिर्सनुभयो?')}
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#2385D1] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type={showLoginPw ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0B2D6B]"
                      aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-display font-black text-base shadow-md transition-colors disabled:opacity-50"
                >
                  {busy ? t('Signing in...', 'लगइन हुँदैछ...') : t('Sign In to NagrikSewa', 'लगइन गर्नुहोस्')}
                </button>

                <div className="pt-2 text-center text-sm text-slate-600">
                  {t("Don't have a NagrikSewa account yet?", 'अहिलेसम्म खाता छैन?')}{' '}
                  <Link to="/register" className="font-extrabold text-[#159447] hover:underline">
                    {t('Create Citizen Account →', 'नयाँ नागरिक खाता दर्ता गर्नुहोस् →')}
                  </Link>
                </div>
              </form>
            )}

            {/* REGISTRATION FORM (BS ONLY DOB + Province + Optional Occupation) */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Full Name *', 'पूरा नाम *')}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#2385D1] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="text"
                        required
                        value={regForm.fullName}
                        onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                        placeholder={t('e.g. Ram Bahadur Thapa', 'जस्तै: राम बहादुर थापा')}
                        className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Gender *', 'लिङ्ग *')}
                    </label>
                    <select
                      required
                      value={regForm.gender}
                      onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                    >
                      <option value="Male">{t('Male', 'पुरुष')}</option>
                      <option value="Female">{t('Female', 'महिला')}</option>
                      <option value="Other">{t('Other', 'अन्य')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Phone Number *', 'फोन / मोबाइल नम्बर *')}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#159447] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="tel"
                        required
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        placeholder="98XXXXXXXX"
                        className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm font-mono-tabular font-semibold text-[#102A43] focus:outline-none focus:border-[#159447] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Province *', 'प्रदेश *')}
                    </label>
                    <select
                      required
                      value={regForm.provinceId}
                      onChange={(e) => setRegForm({ ...regForm, provinceId: e.target.value })}
                      className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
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
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Email Address *', 'इमेल ठेगाना *')}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#2385D1] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        placeholder="citizen@example.com"
                        className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Full Address (District / Municipality / Ward / Tole) *', 'पूरा ठेगाना (जिल्ला / पालिका / वडा / टोल) *')}
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#EA580C] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="text"
                        required
                        value={regForm.address}
                        onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                        placeholder={t('e.g. Malangwa-10, Sarlahi / Kathmandu-10', 'जस्तै: मलंगवा-१०, सर्लाही / काठमाडौं-१०')}
                        className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2 pt-1">
                    <OccupationAndDobFields
                      dateOfBirth=""
                      onDateOfBirthChange={() => {}}
                      occupationType={regForm.occupationType}
                      onOccupationTypeChange={(val) => setRegForm({ ...regForm, occupationType: val })}
                      details={{ ...regOccDetails, dobBs: regForm.dobBs }}
                      onDetailsChange={(next) => {
                        setRegOccDetails(next);
                        if (next.dobBs !== regForm.dobBs) {
                          setRegForm((prev) => ({ ...prev, dobBs: next.dobBs }));
                        }
                      }}
                      requireDob={true}
                      requireOccupation={false}
                      showAdDob={false}
                      useBsPicker={true}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Password (Min 8 characters) *', 'पासवर्ड (कम्तीमा ८ अक्षर) *')}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#2385D1] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type={showRegPw ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        placeholder="••••••••"
                        className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl pl-9 pr-9 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1] focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPw((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0B2D6B]"
                        aria-label={showRegPw ? 'Hide password' : 'Show password'}
                      >
                        {showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Confirm Password *', 'पासवर्ड पुष्टि गर्नुहोस् *')}
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#2385D1] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type={showRegConfirmPw ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={regForm.confirmPassword}
                        onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                        placeholder="••••••••"
                        className={`w-full bg-[#F5F8FC] border-2 rounded-xl pl-9 pr-9 py-2.5 text-sm font-semibold text-[#102A43] focus:outline-none focus:bg-white ${
                          passwordsMatch ? 'border-slate-200 focus:border-[#2385D1]' : 'border-red-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirmPw((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0B2D6B]"
                        aria-label={showRegConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showRegConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {!passwordsMatch && (
                      <div className="text-[11px] text-red-600 mt-1 font-bold">
                        {t('Passwords do not match yet.', 'पासवर्ड मेल खाएन।')}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-display font-black text-base inline-flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-50"
                >
                  <UserPlus className="w-5 h-5" aria-hidden="true" />
                  <span>
                    {busy
                      ? t('Creating Account...', 'खाता बन्दैछ...')
                      : t('Submit & Continue to Account Details', 'पेश गरी खाता विवरण चरणमा जानुहोस्')}
                  </span>
                </button>

                <div className="pt-2 text-center text-sm text-slate-600">
                  {t('Already registered on NagrikSewa?', 'पहिले नै खाता बनाइसक्नुभएको छ?')}{' '}
                  <Link to="/login" className="font-extrabold text-[#0B2D6B] hover:underline">
                    {t('Sign In Here →', 'यहाँ लगइन गर्नुहोस् →')}
                  </Link>
                </div>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#F5F8FC] border-2 border-[#2385D1]/25 text-xs text-slate-700 flex items-start gap-2.5">
                  <HelpCircle className="w-4 h-4 text-[#2385D1] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {t(
                      'Enter your registered email address and mobile number. A password recovery request will be logged for our Administrator team so they can verify and update your login credentials safely.',
                      'तपाईंको दर्ता गरिएको इमेल र मोबाइल नम्बर राख्नुहोस्। हाम्रो एडमिन टोलीले प्रमाणिकरण गरी तपाईंको इमेल वा पासवर्ड अद्यावधिक गरिदिनेछ।'
                    )}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Registered Email Address *', 'दर्ता गरिएको इमेल ठेगाना *')}
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotForm.email}
                    onChange={(e) => setForgotForm({ ...forgotForm, email: e.target.value })}
                    placeholder="citizen@example.com"
                    className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#102A43]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Registered Mobile Number (For Verification)', 'दर्ता गरिएको मोबाइल नम्बर')}
                  </label>
                  <input
                    type="tel"
                    value={forgotForm.phone}
                    onChange={(e) => setForgotForm({ ...forgotForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-[#102A43]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Additional Note (Optional)', 'थप विवरण (ऐच्छिक)')}
                  </label>
                  <textarea
                    rows={3}
                    value={forgotForm.note}
                    onChange={(e) => setForgotForm({ ...forgotForm, note: e.target.value })}
                    placeholder={t('e.g. Forgot password or need to update my registered email address.', 'जस्तै: पासवर्ड बिर्सिएँ वा इमेल परिवर्तन गर्न चाहन्छु।')}
                    className="w-full bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#102A43]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 px-5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-display font-black text-sm shadow-md transition-colors disabled:opacity-50"
                >
                  {busy
                    ? t('Submitting Recovery Request...', 'अनुरोध पठाउँदैछ...')
                    : t('Submit Password Recovery Request', 'पासवर्ड पुनःप्राप्ति अनुरोध पठाउनुहोस्')}
                </button>

                <div className="pt-2 flex items-center justify-between text-xs text-slate-600">
                  <Link to="/login" className="font-bold text-[#0B2D6B] hover:underline">
                    ← {t('Back to Sign In', 'लगइनमा फर्कनुहोस्')}
                  </Link>
                  <Link to="/register" className="font-bold text-[#159447] hover:underline">
                    {t('Register New Account →', 'नयाँ खाता खोल्नुहोस् →')}
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
