import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  LocateFixed,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { getSafeUrl } from '../lib/media';
import type {
  LocalServiceCategoryItem,
  LocalServiceListingItem,
} from './ServiceBookingsPortalPage';

const UNIT_PICKS = ['Per Visit', 'Per Hour', 'Per Day', 'Per Trip', 'Per Event', 'Per Service'];
const AVAILABILITY_PICKS = ['Available Today', 'Ready 24/7', 'Same Day Service', 'Available Now'];

const EMPTY_FORM = {
  categorySlug: 'cameraman-photography',
  providerName: '',
  titleEn: '',
  taglineEn: '',
  descriptionEn: '',
  priceNpr: '',
  unitLabel: 'Per Visit',
  availabilityLabel: 'Available Today',
  provinceId: '',
  districtId: '',
  municipalityName: '',
  streetAddress: '',
  phone: '',
  whatsapp: '',
  imageUrl: '',
  latitude: '',
  longitude: '',
};

export function ServiceRegistrationPage() {
  const { user, profile, loading: authLoading, authFetch } = useAuth();
  const { provinces, districts } = useData();
  const { t, lang } = useLanguage();

  const [categories, setCategories] = useState<LocalServiceCategoryItem[]>([]);
  const [myServices, setMyServices] = useState<LocalServiceListingItem[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [uploading, setUploading] = useState(false);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetch('/api/local-services')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.categories?.length) {
          setCategories(d.categories);
          setForm((prev) => ({
            ...prev,
            categorySlug: prev.categorySlug || d.categories[0].slug,
          }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        ...prev,
        providerName: prev.providerName || profile.fullName || '',
        provinceId: prev.provinceId || (profile.provinceId ? String(profile.provinceId) : ''),
        districtId: prev.districtId || (profile.districtId ? String(profile.districtId) : ''),
        streetAddress: prev.streetAddress || profile.address || '',
        phone: prev.phone || profile.phone || '',
        whatsapp: prev.whatsapp || profile.phone || '',
      }));
    }
  }, [profile]);

  const loadMyServices = useCallback(async () => {
    if (!user) return;
    setLoadingMine(true);
    try {
      const res = await authFetch('/api/me/local-services');
      if (res.ok) {
        const data = await res.json();
        setMyServices(data.services || []);
      }
    } catch {
      // ignore initial fetch error
    } finally {
      setLoadingMine(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    loadMyServices();
  }, [loadMyServices]);

  const filteredDistricts = useMemo(() => {
    if (!form.provinceId) return districts;
    const pid = Number(form.provinceId);
    return districts.filter((d) => d.provinceId === pid);
  }, [districts, form.provinceId]);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/local-services/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Photo upload failed.');
      setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('Unable to upload photo.', 'फोटो अपलोड गर्न सकिएन।'));
    } finally {
      setUploading(false);
    }
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg(t('GPS geolocation is unavailable in this browser.', 'यो ब्राउजरमा GPS उपलब्ध छैन।'));
      return;
    }
    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setDetectingGeo(false);
      },
      () => {
        setDetectingGeo(false);
        setErrorMsg(t('Location access denied. Type your street address instead.', 'GPS अनुमति मिलेन। ठेगाना टाइप गर्नुहोस्।'));
      },
      { timeout: 10000 }
    );
  };

  const startEdit = (svc: LocalServiceListingItem) => {
    setEditingId(svc.id);
    setErrorMsg('');
    setSuccessMsg('');
    setForm({
      categorySlug: svc.categorySlug,
      providerName: svc.providerName,
      titleEn: svc.titleEn,
      taglineEn: svc.taglineEn,
      descriptionEn: svc.descriptionEn,
      priceNpr: svc.priceNpr > 0 ? String(svc.priceNpr) : '',
      unitLabel: svc.unitLabel || 'Per Visit',
      availabilityLabel: svc.availabilityLabel || 'Available Today',
      provinceId: svc.provinceId ? String(svc.provinceId) : '',
      districtId: svc.districtId ? String(svc.districtId) : '',
      municipalityName: svc.municipalityName || '',
      streetAddress: svc.streetAddress,
      phone: svc.phone,
      whatsapp: svc.whatsapp || svc.phone,
      imageUrl: svc.imageUrl || '',
      latitude: svc.latitude || '',
      longitude: svc.longitude || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!form.titleEn.trim() || !form.phone.trim() || !form.streetAddress.trim()) {
      setErrorMsg(
        t(
          'Please enter Service Title, Phone Number, and Service Address.',
          'कृपया सेवाको नाम, फोन नम्बर र ठेगाना भर्नुहोस्।'
        )
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        categorySlug: form.categorySlug || 'cameraman-photography',
        providerName: form.providerName.trim() || profile?.fullName || 'Verified Service Provider',
        titleEn: form.titleEn.trim(),
        titleNe: form.titleEn.trim(),
        taglineEn: form.taglineEn.trim(),
        taglineNe: form.taglineEn.trim(),
        descriptionEn: (form.descriptionEn || form.taglineEn).trim(),
        descriptionNe: (form.descriptionEn || form.taglineEn).trim(),
        priceNpr: form.priceNpr ? Math.max(0, Math.round(Number(form.priceNpr))) : 0,
        unitLabel: form.unitLabel.trim() || 'Per Visit',
        availabilityLabel: form.availabilityLabel.trim() || 'Available Today',
        provinceId: form.provinceId ? Number(form.provinceId) : null,
        districtId: form.districtId ? Number(form.districtId) : null,
        municipalityName: form.municipalityName.trim(),
        streetAddress: form.streetAddress.trim(),
        phone: form.phone.trim(),
        whatsapp: (form.whatsapp || form.phone).trim(),
        imageUrl: form.imageUrl,
        latitude: form.latitude.trim(),
        longitude: form.longitude.trim(),
        isActive: true,
      };

      const url =
        editingId !== null ? `/api/me/local-services/${editingId}` : '/api/local-services/register';
      const method = editingId !== null ? 'PATCH' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save service.');

      setSuccessMsg(
        editingId !== null
          ? t('Your service listing has been updated!', 'तपाईंको सेवा विवरण अद्यावधिक भयो!')
          : t(
              'Your service is now live! Citizens can find your service and Call Now directly.',
              'तपाईंको सेवा प्रकाशित भयो! नागरिकहरूले अब सिधै फोन गर्न सक्नेछन्।'
            )
      );
      setEditingId(null);
      setForm({
        ...EMPTY_FORM,
        categorySlug: categories[0]?.slug || 'cameraman-photography',
        providerName: profile?.fullName || '',
        provinceId: profile?.provinceId ? String(profile.provinceId) : '',
        districtId: profile?.districtId ? String(profile.districtId) : '',
        streetAddress: profile?.address || '',
        phone: profile?.phone || '',
        whatsapp: profile?.phone || '',
      });
      await loadMyServices();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setErrorMsg('');
    try {
      const res = await authFetch(`/api/me/local-services/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete service.');
      setConfirmDeleteId(null);
      if (editingId === id) setEditingId(null);
      setSuccessMsg(t('Service listing deleted.', 'सेवा सूचीबाट हटाइयो।'));
      await loadMyServices();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete service.');
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF2F7] pb-16 text-[#0B224B]">
      <SeoHead
        title={t('Register Your Service · NagrikSewa', 'तपाईंको सेवा दर्ता · नागरिक सेवा')}
        description="Register your local Nepal service — Cameraman, Scorpio, EV Gadi, Electrician, Plumber, AC Repair, Carpenter & more with Call Now contact."
      />

      {/* Top Banner matching Register Your Business */}
      <section className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm mb-5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t('Back to Local Services', 'स्थानीय सेवाहरूमा फर्कनुहोस्')}</span>
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-2.5">
              <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#FACC15]">
                {t('Service Provider Registration · Quick & Free', 'सेवा प्रदायक दर्ता केन्द्र · सरल र छिटो')}
              </div>
              <h1 className="font-display font-black text-2xl sm:text-4xl leading-tight">
                {t(
                  'Register Your Service & Get Direct Calls',
                  'तपाईंको सेवा दर्ता गर्नुहोस् र सिधै फोन प्राप्त गर्नुहोस्'
                )}
              </h1>
              <p className="text-sm sm:text-base font-medium text-slate-200 leading-relaxed">
                {t(
                  'Publish Cameraman, Scorpio, EV Gadi, Electrician, Plumber, AC Repair, Carpenter, Cargo or any skilled service with photo, rate & Call Now number.',
                  'क्यामेराम्यान, स्कॉर्पियो, EV गाडी, इलेक्ट्रिसियन, प्लम्बर, एसी मर्मत वा अन्य कुनै पनि सेवा फोटो, शुल्क र फोन नम्बरसहित दर्ता गर्नुहोस्।'
                )}
              </p>
            </div>

            <div className="md:col-span-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border-2 border-[#FACC15]/80 shadow-2xl bg-[#0B2D6B]">
                <SafeImage
                  src="/src/assets/images/service_booking_showcase_1797075521094.jpg"
                  alt={t('Register Your Service Showcase', 'सेवा दर्ता प्रदर्शनी')}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-5 relative z-10 space-y-6">
        {authLoading ? (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-10 text-center text-sm font-bold text-slate-600 shadow-md">
            {t('Checking your session...', 'प्रयोगकर्ता विवरण जाँच हुँदैछ...')}
          </div>
        ) : !user ? (
          <div className="bg-white border-2 border-[#2385D1]/40 rounded-2xl p-8 text-center space-y-4 shadow-md">
            <Wrench className="w-12 h-12 text-[#159447] mx-auto" aria-hidden="true" />
            <h2 className="font-display font-black text-xl text-[#0B224B]">
              {t('Sign In to Register Your Service', 'सेवा दर्ता गर्न लगइन गर्नुहोस्')}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {t(
                'Create or sign in to your NagrikSewa account to publish your service and manage it anytime.',
                'आफ्नो सेवा प्रकाशित गर्न र व्यवस्थापन गर्न लगइन वा नयाँ खाता बनाउनुहोस्।'
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/login?redirect=/service-booking/register"
                className="px-6 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-black text-sm shadow"
              >
                {t('Sign In', 'लगइन गर्नुहोस्')}
              </Link>
              <Link
                to="/register?redirect=/service-booking/register"
                className="px-6 py-3 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-sm shadow"
              >
                {t('Create Free Account', 'निःशुल्क खाता खोल्नुहोस्')}
              </Link>
            </div>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 text-red-800 text-sm font-bold shadow-sm">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-sm font-bold shadow-sm flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#159447] shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </span>
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#159447] text-white text-xs font-black"
                >
                  <span>{t('View Public Directory', 'सबै सेवा हेर्नुहोस्')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="bg-white border-2 border-[#D4E6FA] rounded-3xl p-5 sm:p-7 shadow-lg space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display font-black text-lg sm:text-xl text-[#0B224B]">
                    {editingId !== null
                      ? t(`Update Service Listing #${editingId}`, `सेवा विवरण अद्यावधिक #${editingId}`)
                      : t('Service Registration Form', 'सेवा दर्ता फारम')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t(
                      'Fill in your service details so citizens can call you directly.',
                      'नागरिकहरूले सिधै फोन गर्न सक्ने गरी सेवा विवरण भर्नुहोस्।'
                    )}
                  </p>
                </div>
                {editingId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(EMPTY_FORM);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-600"
                  >
                    {t('Cancel Edit', 'रद्द गर्नुहोस्')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Service Category *', 'सेवा वर्ग *')}
                  </label>
                  <select
                    required
                    value={form.categorySlug}
                    onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-[#0B224B]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {lang === 'ne' ? c.nameNe || c.nameEn : c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Your Name / Business Name *', 'तपाईंको वा सेवाको नाम *')}
                  </label>
                  <input
                    required
                    placeholder={t('e.g. Bikash Scorpio Sewa / Ramesh Cameraman', 'उदा. रमेश क्यामेराम्यान / विकास स्कॉर्पियो सेवा')}
                    value={form.providerName}
                    onChange={(e) => setForm({ ...form, providerName: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Service Title *', 'सेवाको शीर्षक *')}
                  </label>
                  <input
                    required
                    placeholder={t(
                      'e.g. Wedding Cameraman + Drone, AC Scorpio S11 Charter, House Electrician',
                      'उदा. विवाह क्यामेराम्यान र ड्रोन, AC स्कॉर्पियो भाडा, घर इलेक्ट्रिसियन सेवा'
                    )}
                    value={form.titleEn}
                    onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Starting Rate (NPR)', 'अनुमानित शुल्क (रु.)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 1500"
                    value={form.priceNpr}
                    onChange={(e) => setForm({ ...form, priceNpr: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Rate Unit', 'दर एकाइ')}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {UNIT_PICKS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setForm({ ...form, unitLabel: u })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                          form.unitLabel === u
                            ? 'bg-[#1877F2] text-white border-[#1877F2]'
                            : 'bg-[#F5F8FC] text-[#0B224B] border-slate-200'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Phone Number (Call Now Button) *', 'फोन नम्बर (Call Now बटनका लागि) *')}
                  </label>
                  <input
                    required
                    placeholder="+977-98XXXXXXXX"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Availability', 'उपलब्धता')}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABILITY_PICKS.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setForm({ ...form, availabilityLabel: av })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                          form.availabilityLabel === av
                            ? 'bg-[#159447] text-white border-[#159447]'
                            : 'bg-[#F5F8FC] text-[#0B224B] border-slate-200'
                        }`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Province', 'प्रदेश')}
                  </label>
                  <select
                    value={form.provinceId}
                    onChange={(e) => setForm({ ...form, provinceId: e.target.value, districtId: '' })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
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
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('District', 'जिल्ला')}
                  </label>
                  <select
                    value={form.districtId}
                    onChange={(e) => setForm({ ...form, districtId: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                  >
                    <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
                    {filteredDistricts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {t(d.nameEn, d.nameNe)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-extrabold text-[#0B224B]">
                      {t('City / Chowk / Service Address *', 'शहर / चोक / सेवा ठेगाना *')}
                    </label>
                    <button
                      type="button"
                      onClick={handleDetectGps}
                      disabled={detectingGeo}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1877F2] hover:underline"
                    >
                      <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {detectingGeo
                          ? t('Detecting GPS...', 'GPS खोजिँदै...')
                          : form.latitude
                          ? t(`GPS Pin Saved (${form.latitude})`, `GPS सेभ भयो`)
                          : t('Use My GPS Pin', 'GPS स्थान थप्नुहोस्')}
                      </span>
                    </button>
                  </div>
                  <input
                    required
                    placeholder={t('e.g. Hospital Chowk, Malangwa-9, Sarlahi', 'उदा. अस्पताल चोक, मलंगवा-९, सर्लाही')}
                    value={form.streetAddress}
                    onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                    className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Service Photo Upload', 'सेवाको फोटो अपलोड')}
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-xs font-bold cursor-pointer">
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>{uploading ? t('Uploading...', 'अपलोड हुँदै...') : t('Upload Photo', 'फोटो अपलोड गर्नुहोस्')}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                      />
                    </label>
                    {form.imageUrl && (
                      <div className="flex items-center gap-2">
                        <SafeImage
                          src={getSafeUrl(form.imageUrl)}
                          alt="Uploaded preview"
                          className="w-14 h-10 rounded-lg object-cover border border-slate-200"
                        />
                        <span className="text-xs text-[#159447] font-bold">
                          {t('Photo Ready', 'फोटो तयार')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-extrabold text-[#0B224B] mb-1.5">
                    {t('Short Tagline & Description', 'छोटो विवरण र विशेषताहरू')}
                  </label>
                  <textarea
                    rows={3}
                    placeholder={t(
                      'Mention experience, areas served, vehicle model, or equipment details...',
                      'अनुभव, सेवा दिने क्षेत्र, गाडी मोडेल वा सामग्री विवरण लेख्नुहोस्...'
                    )}
                    value={form.descriptionEn}
                    onChange={(e) => setForm({ ...form, descriptionEn: e.target.value, taglineEn: e.target.value.slice(0, 140) })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#18C934] to-[#0C9621] hover:brightness-105 text-white font-black text-base shadow-lg disabled:opacity-50"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>
                  {saving
                    ? t('Saving...', 'सुरक्षित हुँदैछ...')
                    : editingId !== null
                    ? t('Save Service Changes', 'परिवर्तन सुरक्षित गर्नुहोस्')
                    : t('Publish My Service', 'मेरो सेवा प्रकाशित गर्नुहोस्')}
                </span>
              </button>
            </form>

            {/* My Registered Services Management */}
            <div className="bg-white border border-[#D4E6FA] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-black text-lg text-[#0B224B]">
                  {t('My Registered Services', 'मैले दर्ता गरेका सेवाहरू')} ({myServices.length})
                </h2>
              </div>

              {loadingMine ? (
                <div className="text-sm text-slate-500">{t('Loading...', 'लोड हुँदै...')}</div>
              ) : myServices.length === 0 ? (
                <div className="text-sm text-slate-500">
                  {t('No services registered yet. Use the form above to add one.', 'अहिलेसम्म कुनै सेवा दर्ता गरिएको छैन।')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myServices.map((svc) => (
                    <div key={svc.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-11 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                          {getSafeUrl(svc.imageUrl) ? (
                            <SafeImage src={getSafeUrl(svc.imageUrl)} alt={svc.titleEn} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Camera className="w-5 h-5 text-slate-400" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#0B224B] truncate">{svc.titleEn}</div>
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                            <span className="font-mono-tabular font-bold text-[#159447]">
                              {svc.priceNpr > 0 ? `NPR ${svc.priceNpr.toLocaleString()} · ${svc.unitLabel}` : svc.unitLabel}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {svc.phone}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {svc.streetAddress}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(svc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0B224B] hover:bg-slate-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{t('Edit', 'सम्पादन')}</span>
                        </button>
                        {confirmDeleteId === svc.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(svc.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                            >
                              {t('Confirm', 'हटाउनुहोस्')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                            >
                              {t('Cancel', 'रद्द')}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(svc.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-bold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('Delete', 'मेटाउनुहोस्')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
