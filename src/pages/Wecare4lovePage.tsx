import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Droplets,
  FileHeart,
  FileText,
  FlaskConical,
  HeartPulse,
  Hospital,
  MapPin,
  Phone,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  useData,
  type WecareAmbulanceItem,
  type WecareDoctorItem,
  type WecareFacilityItem,
} from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

type WecareTab =
  | 'overview'
  | 'doctors'
  | 'telemedicine'
  | 'lab'
  | 'pharmacy'
  | 'ambulance'
  | 'blood'
  | 'records';

interface PatientRecordRow {
  id: number;
  recordNo: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  recordType: string;
  title: string;
  doctorOrLabName: string;
  visitDate: string;
  bloodPressure: string;
  bloodGroup: string;
  diagnosisSummary: string;
  medicationsOrNotes: string;
  fileStorageKey: string;
  fileName: string;
  createdByRole: string;
  createdAt: string;
}

interface WecareBookingRow {
  id: number;
  referenceNo: string;
  bookingType: string;
  title: string;
  patientName: string;
  patientPhone: string;
  preferredDate: string;
  preferredSlot: string;
  amountNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  status: string;
  prescriptionStorageKey: string;
  prescriptionFileName: string;
  adminNotes: string;
  createdAt: string;
}

interface BookingModalTarget {
  bookingType:
    | 'doctor_appointment'
    | 'telemedicine'
    | 'lab_xray'
    | 'ambulance'
    | 'pharmacy_order'
    | 'blood_request'
    | 'care_plan';
  targetId?: number | null;
  title: string;
  subtitle: string;
  amountNpr: number;
  showBloodFields?: boolean;
  showAddressField?: boolean;
  showPrescriptionUpload?: boolean;
}

const BLOOD_GROUPS = ['ALL', 'O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];

function parseHighlights(jsonStr: string): string[] {
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function Wecare4lovePage() {
  const { t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const {
    wecareFacilities,
    wecareDoctors,
    wecareBloodDonors,
    wecareAmbulances,
    refreshData,
  } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab') as WecareTab | null;
  const validTabs: WecareTab[] = [
    'overview',
    'doctors',
    'telemedicine',
    'lab',
    'pharmacy',
    'ambulance',
    'blood',
    'records',
  ];
  const [activeTab, setActiveTab] = useState<WecareTab>(
    initialTabParam && validTabs.includes(initialTabParam) ? initialTabParam : 'overview'
  );

  useEffect(() => {
    const p = searchParams.get('tab') as WecareTab | null;
    if (p && validTabs.includes(p)) {
      setActiveTab(p);
    }
  }, [searchParams]);

  const switchTab = (tab: WecareTab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'overview' ? {} : { tab });
  };

  // Directory filters
  const [facilityCategoryFilter, setFacilityCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('ALL');
  const [bloodTypeFilter, setBloodTypeFilter] = useState<'all' | 'blood_bank' | 'donor'>('all');
  const [ambulanceProvinceFilter, setAmbulanceProvinceFilter] = useState('ALL');

  // Patient Health Records Vault state
  const [records, setRecords] = useState<PatientRecordRow[]>([]);
  const [myBookings, setMyBookings] = useState<WecareBookingRow[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);

  // Add Patient Record Form state
  const [showAddRecordForm, setShowAddRecordForm] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recType, setRecType] = useState('lab_report');
  const [recDoctorLab, setRecDoctorLab] = useState('');
  const [recVisitDate, setRecVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recBP, setRecBP] = useState('');
  const [recBloodGroup, setRecBloodGroup] = useState('');
  const [recDiagnosis, setRecDiagnosis] = useState('');
  const [recMedsNotes, setRecMedsNotes] = useState('');
  const [recFile, setRecFile] = useState<File | null>(null);
  const [recSubmitting, setRecSubmitting] = useState(false);
  const [recSuccessMsg, setRecSuccessMsg] = useState<string | null>(null);

  // Voluntary Blood Donor Registration form state
  const [showDonorModal, setShowDonorModal] = useState(false);
  const [donorName, setDonorName] = useState('');
  const [donorGroup, setDonorGroup] = useState('O+');
  const [donorProvince, setDonorProvince] = useState('Bagmati Province');
  const [donorDistrict, setDonorDistrict] = useState('Kathmandu');
  const [donorArea, setDonorArea] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [donorNotes, setDonorNotes] = useState('');
  const [donorSubmitting, setDonorSubmitting] = useState(false);
  const [donorMsg, setDonorMsg] = useState<string | null>(null);
  const [donorError, setDonorError] = useState<string | null>(null);

  // Unified Booking Modal state
  const [bookingTarget, setBookingTarget] = useState<BookingModalTarget | null>(null);
  const [patientName, setPatientName] = useState(profile?.fullName || '');
  const [patientPhone, setPatientPhone] = useState(profile?.phone || '');
  const [patientEmail, setPatientEmail] = useState(profile?.email || '');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState('Male');
  const [bookingBloodGroup, setBookingBloodGroup] = useState('O+');
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [preferredSlot, setPreferredSlot] = useState('10:00 AM – 12:00 PM');
  const [addressOrPickup, setAddressOrPickup] = useState('');
  const [symptomsOrNotes, setSymptomsOrNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'esewa' | 'khalti' | 'fonepay' | 'cash'>('esewa');
  const [payNow, setPayNow] = useState(true);
  const [prescriptionFile, setPrescriptionFile] = useState<File | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingReceipt, setBookingReceipt] = useState<WecareBookingRow | null>(null);

  // Direct inline pharmacy quick order
  const [pharmacyRxFile, setPharmacyRxFile] = useState<File | null>(null);
  const [pharmacyMedsList, setPharmacyMedsList] = useState('');
  const [pharmacyDeliveryAddress, setPharmacyDeliveryAddress] = useState('');
  const [pharmacySubmitting, setPharmacySubmitting] = useState(false);
  const [pharmacyError, setPharmacyError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setPatientName((prev) => prev || profile.fullName || '');
      setPatientPhone((prev) => prev || profile.phone || '');
      setPatientEmail((prev) => prev || profile.email || '');
      setDonorName((prev) => prev || profile.fullName || '');
      setDonorPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  const loadPatientRecords = useCallback(async () => {
    if (!user) return;
    setRecordsLoading(true);
    setRecordsError(null);
    try {
      const res = await authFetch('/api/wecare/patient-records');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load health records.');
      setRecords(data.records || []);
      setMyBookings(data.bookings || []);
    } catch (err: unknown) {
      setRecordsError(err instanceof Error ? err.message : 'Unable to load records.');
    } finally {
      setRecordsLoading(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    if (activeTab === 'records' && user) {
      loadPatientRecords();
    }
  }, [activeTab, user, loadPatientRecords]);

  const openFacilityBooking = (fac: WecareFacilityItem) => {
    const typeMap: Record<string, BookingModalTarget['bookingType']> = {
      pharmacy: 'pharmacy_order',
      lab_xray: 'lab_xray',
      telemedicine: 'telemedicine',
      care_plan: 'care_plan',
      doctor_opd: 'doctor_appointment',
      emergency_icu: 'doctor_appointment',
      home_care: 'doctor_appointment',
    };
    setBookingError(null);
    setBookingReceipt(null);
    setPrescriptionFile(null);
    setBookingTarget({
      bookingType: typeMap[fac.category] || 'doctor_appointment',
      targetId: fac.id,
      title: t(fac.titleEn, fac.titleNe),
      subtitle: `${fac.hospitalOrPartner} · ${fac.turnaroundLabel}`,
      amountNpr: fac.priceNpr,
      showAddressField: ['pharmacy', 'lab_xray', 'home_care'].includes(fac.category),
      showPrescriptionUpload: ['pharmacy', 'lab_xray', 'home_care', 'emergency_icu'].includes(fac.category),
    });
  };

  const openDoctorBooking = (doc: WecareDoctorItem, mode: 'doctor_appointment' | 'telemedicine') => {
    setBookingError(null);
    setBookingReceipt(null);
    setPrescriptionFile(null);
    setBookingTarget({
      bookingType: mode,
      targetId: doc.id,
      title: `${doc.fullName} — ${mode === 'telemedicine' ? t('Video Telemedicine', 'भिडियो परामर्श') : t('Hospital OPD Visit', 'अस्पताल ओपीडी')}`,
      subtitle: `${t(doc.specialtyEn, doc.specialtyNe)} · ${doc.hospitalName} (${doc.nmcNumber})`,
      amountNpr: doc.consultationFeeNpr,
      showPrescriptionUpload: true,
    });
  };

  const openAmbulanceBooking = (amb?: WecareAmbulanceItem) => {
    setBookingError(null);
    setBookingReceipt(null);
    setPrescriptionFile(null);
    setBookingTarget({
      bookingType: 'ambulance',
      targetId: amb?.id || null,
      title: amb
        ? `${amb.providerName} (${amb.vehicleCode})`
        : t('24/7 Emergency Ambulance Dispatch', '२४/७ आकस्मिक एम्बुलेन्स पठाउने'),
      subtitle: amb ? `${amb.vehicleType} · ${amb.district} (${amb.driverPhone})` : 'ALS ICU / BLS Oxygen Nationwide Dispatch',
      amountNpr: amb ? amb.baseFeeNpr : 1500,
      showAddressField: true,
    });
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    setBookingError(null);
    setBookingSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('bookingType', bookingTarget.bookingType);
      if (bookingTarget.targetId) fd.append('targetId', String(bookingTarget.targetId));
      fd.append('title', bookingTarget.title);
      fd.append('patientName', patientName.trim());
      fd.append('patientPhone', patientPhone.trim());
      fd.append('patientEmail', patientEmail.trim());
      fd.append('patientAge', patientAge.trim());
      fd.append('patientGender', patientGender);
      fd.append('bloodGroup', bookingBloodGroup);
      fd.append('preferredDate', preferredDate);
      fd.append('preferredSlot', preferredSlot);
      fd.append('addressOrPickup', addressOrPickup.trim());
      fd.append('symptomsOrNotes', symptomsOrNotes.trim());
      fd.append('paymentMethod', paymentMethod);
      fd.append('payNow', String(paymentMethod !== 'cash' && payNow));
      if (prescriptionFile) fd.append('prescription', prescriptionFile);

      const res = await authFetch('/api/wecare/book', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed.');
      setBookingReceipt(data.booking);
      if (user) {
        loadPatientRecords();
      }
    } catch (err: unknown) {
      setBookingError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleDirectPharmacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPharmacyError(null);
    setPharmacySubmitting(true);
    try {
      const fd = new FormData();
      fd.append('bookingType', 'pharmacy_order');
      fd.append('title', 'Online Pharmacy Prescription & Medicine Order');
      fd.append('patientName', patientName.trim());
      fd.append('patientPhone', patientPhone.trim());
      fd.append('patientEmail', patientEmail.trim());
      fd.append('addressOrPickup', pharmacyDeliveryAddress.trim());
      fd.append('symptomsOrNotes', pharmacyMedsList.trim());
      fd.append('paymentMethod', paymentMethod);
      fd.append('payNow', String(paymentMethod !== 'cash' && payNow));
      if (pharmacyRxFile) fd.append('prescription', pharmacyRxFile);

      const res = await authFetch('/api/wecare/book', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pharmacy order failed.');
      setBookingReceipt(data.booking);
      setBookingTarget({
        bookingType: 'pharmacy_order',
        title: data.booking.title,
        subtitle: '24/7 Licensed Pharmacist Verification',
        amountNpr: data.booking.amountNpr,
      });
      setPharmacyMedsList('');
      setPharmacyRxFile(null);
      if (user) loadPatientRecords();
    } catch (err: unknown) {
      setPharmacyError(err instanceof Error ? err.message : 'Unable to submit prescription order.');
    } finally {
      setPharmacySubmitting(false);
    }
  };

  const handleRegisterDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonorError(null);
    setDonorMsg(null);
    setDonorSubmitting(true);
    try {
      const res = await authFetch('/api/wecare/blood-donors/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullNameOrBank: donorName.trim(),
          bloodGroup: donorGroup,
          province: donorProvince,
          district: donorDistrict.trim(),
          cityArea: donorArea.trim(),
          phone: donorPhone.trim(),
          notes: donorNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      setDonorMsg(
        t(
          'Thank you! You are now listed in the verified Wecare4love Voluntary Blood Donor Directory.',
          'धन्यवाद! तपाईं Wecare4love प्रमाणित स्वैच्छिक रक्तदाता निर्देशिकामा दर्ता हुनुभयो।'
        )
      );
      setShowDonorModal(false);
      await refreshData();
    } catch (err: unknown) {
      setDonorError(err instanceof Error ? err.message : 'Unable to register blood donor.');
    } finally {
      setDonorSubmitting(false);
    }
  };

  const handleAddPatientRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecordsError(null);
    setRecSuccessMsg(null);
    setRecSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', recTitle.trim());
      fd.append('recordType', recType);
      fd.append('patientName', patientName.trim() || profile?.fullName || '');
      fd.append('patientPhone', patientPhone.trim() || profile?.phone || '');
      fd.append('doctorOrLabName', recDoctorLab.trim());
      fd.append('visitDate', recVisitDate);
      fd.append('bloodPressure', recBP.trim());
      fd.append('bloodGroup', recBloodGroup.trim());
      fd.append('diagnosisSummary', recDiagnosis.trim());
      fd.append('medicationsOrNotes', recMedsNotes.trim());
      if (recFile) fd.append('file', recFile);

      const res = await authFetch('/api/wecare/patient-records', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save record.');
      setRecSuccessMsg(`Saved Health Record ${data.record?.recordNo}`);
      setRecTitle('');
      setRecDoctorLab('');
      setRecDiagnosis('');
      setRecMedsNotes('');
      setRecFile(null);
      setShowAddRecordForm(false);
      await loadPatientRecords();
    } catch (err: unknown) {
      setRecordsError(err instanceof Error ? err.message : 'Unable to upload medical record.');
    } finally {
      setRecSubmitting(false);
    }
  };

  const handleDeleteRecord = async (id: number) => {
    try {
      const res = await authFetch(`/api/wecare/patient-records/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setRecords((prev) => prev.filter((r) => r.id !== id));
      }
    } catch {
      // silent fallback
    }
  };

  const handleDownloadAuthenticatedFile = async (apiPath: string, filename: string) => {
    try {
      const res = await authFetch(apiPath);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'medical-document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // ignore error
    }
  };

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wecareFacilities.filter((f) => {
      if (facilityCategoryFilter !== 'all' && f.category !== facilityCategoryFilter) return false;
      if (q) {
        const hay = `${f.titleEn} ${f.titleNe} ${f.summaryEn} ${f.hospitalOrPartner}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wecareFacilities, facilityCategoryFilter, searchQuery]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wecareDoctors.filter((d) => {
      if (activeTab === 'telemedicine' && !d.telemedicineAvailable) return false;
      if (q) {
        const hay = `${d.fullName} ${d.specialtyEn} ${d.specialtyNe} ${d.hospitalName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wecareDoctors, activeTab, searchQuery]);

  const filteredBloodEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wecareBloodDonors.filter((b) => {
      if (bloodTypeFilter !== 'all' && b.entryType !== bloodTypeFilter) return false;
      if (bloodGroupFilter !== 'ALL' && b.bloodGroup !== 'ALL' && b.bloodGroup !== bloodGroupFilter) {
        return false;
      }
      if (q) {
        const hay = `${b.fullNameOrBank} ${b.district} ${b.cityArea} ${b.bloodGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wecareBloodDonors, bloodTypeFilter, bloodGroupFilter, searchQuery]);

  const ambulanceProvinces = useMemo(
    () => ['ALL', ...Array.from(new Set(wecareAmbulances.map((a) => a.province).filter(Boolean)))],
    [wecareAmbulances]
  );

  const filteredAmbulances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wecareAmbulances.filter((a) => {
      if (ambulanceProvinceFilter !== 'ALL' && a.province !== ambulanceProvinceFilter) return false;
      if (q) {
        const hay = `${a.providerName} ${a.district} ${a.vehicleType} ${a.baseHospital}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wecareAmbulances, ambulanceProvinceFilter, searchQuery]);

  const labFacilities = useMemo(
    () => wecareFacilities.filter((f) => f.category === 'lab_xray'),
    [wecareFacilities]
  );
  const pharmacyFacilities = useMemo(
    () => wecareFacilities.filter((f) => f.category === 'pharmacy'),
    [wecareFacilities]
  );

  const navTabs: { key: WecareTab; labelEn: string; labelNe: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', labelEn: 'All Facilities & Hospital', labelNe: 'सबै अस्पताल सुविधा', icon: Hospital },
    { key: 'doctors', labelEn: 'Doctor Appointment', labelNe: 'डाक्टर अपोइन्टमेन्ट', icon: Stethoscope },
    { key: 'telemedicine', labelEn: 'Telemedicine (24/7)', labelNe: 'टेलिमेडिसिन', icon: Video },
    { key: 'lab', labelEn: 'Lab & X-Ray Tests', labelNe: 'ल्याब र एक्स-रे', icon: FlaskConical },
    { key: 'pharmacy', labelEn: 'Online Pharmacy', labelNe: 'अनलाइन फार्मेसी', icon: Pill },
    { key: 'ambulance', labelEn: '24/7 Ambulance', labelNe: 'एम्बुलेन्स सेवा', icon: Ambulance },
    { key: 'blood', labelEn: 'Blood Bank & Donors', labelNe: 'रक्तसञ्चार र दान', icon: Droplets },
    { key: 'records', labelEn: 'Patient Records', labelNe: 'बिरामी अभिलेख', icon: FileHeart },
  ];

  return (
    <div className="min-h-screen bg-[#F5F8FC] pb-16">
      <SeoHead
        title="Wecare4love — Hospital, Doctors, Telemedicine, Lab, Pharmacy, Blood & Ambulance | NagrikSewa"
        description="Complete healthcare and hospital portal across Nepal: Doctor OPD appointments, 24/7 Video Telemedicine, Online Pharmacy prescription delivery, Lab & Digital X-Ray tests, Ambulance dispatch, Blood Bank & Patient Records Vault."
      />

      {/* Healthcare Hero Banner */}
      <section className="relative bg-gradient-to-br from-[#0F273E] via-[#13384C] to-[#0E4D45] text-white border-b border-white/10 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
              <HeartPulse className="w-4 h-4 text-[#FF6B6B]" aria-hidden="true" />
              <span>Wecare4love · FastMed &amp; Hospital Care Network</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance leading-tight">
              {t(
                'Complete Digital Hospital, Pharmacy & Emergency Care Across Nepal',
                'नेपालभर पूर्ण डिजिटल अस्पताल, अनलाइन फार्मेसी तथा आकस्मिक स्वास्थ्य सेवा'
              )}
            </h1>

            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
              {t(
                'Book specialist OPD doctor appointments, 24/7 video telemedicine, genuine FastMed-grade pharmacy prescription delivery, home sample lab & digital X-Ray tests, verified blood banks, 24/7 ICU ambulances, and access your Patient Health Records Vault in one place.',
                'विशेषज्ञ डाक्टर ओपीडी, २४/७ भिडियो टेलिमेडिसिन, प्रेस्क्रिप्सन औषधि डेलिभरी, घरमै ल्याब तथा डिजिटल एक्स-रे, रक्तसञ्चार केन्द्र, आकस्मिक एम्बुलेन्स र सुरक्षित बिरामी स्वास्थ्य अभिलेख एउटै पोर्टलमा।'
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => switchTab('doctors')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <Stethoscope className="w-4 h-4" />
                <span>{t('Book Doctor Appointment', 'डाक्टर अपोइन्टमेन्ट बुक गर्नुहोस्')}</span>
              </button>
              <button
                type="button"
                onClick={() => openAmbulanceBooking()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-[#102A43] hover:bg-slate-100 text-sm font-semibold shadow-sm transition-colors"
              >
                <Ambulance className="w-4 h-4 text-[#D93829]" />
                <span>{t('24/7 Emergency Ambulance', '२४/७ आकस्मिक एम्बुलेन्स')}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('records')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold transition-colors"
              >
                <FileHeart className="w-4 h-4 text-emerald-300" />
                <span>{t('My Patient Records', 'मेरो स्वास्थ्य अभिलेख')}</span>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {t('NMC Registered Doctors', 'एनएमसी दर्ता डाक्टरहरू')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t('24/7 Pharmacist Support', '२४/७ फर्मासिस्ट सहायता')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('eSewa / Khalti / Fonepay / COD', 'eSewa / Khalti / नगद भुक्तानी')}</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-xl bg-slate-900/40 aspect-[16/10]">
              <SafeImage
                src={getSafeUrl('/src/assets/images/wecare_hero_hospital_1796559640704.jpg')}
                alt="Wecare4love Digital Hospital & Care Network"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F273E]/90 via-transparent to-transparent flex items-end p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <div>
                    <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wide">
                      {t('Emergency Helpline 24/7', 'आकस्मिक हेल्पलाइन २४/७')}
                    </div>
                    <div className="font-mono-tabular font-bold text-base text-white">
                      102 · +977-01-5970000
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('pharmacy')}
                    className="px-3 py-1.5 rounded-lg bg-[#159447] hover:bg-[#19ad53] text-white text-xs font-semibold"
                  >
                    {t('Upload Prescription', 'पुर्जा अपलोड गर्नुहोस्')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Sub-Navbar */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2 overflow-x-auto">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => switchTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#D93829] text-white shadow-sm'
                    : 'bg-[#F5F8FC] text-[#102A43] hover:bg-slate-200/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(tab.labelEn, tab.labelNe)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-10">
        {/* Global Search & Status Feedback */}
        {donorMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#159447]" />
              {donorMsg}
            </span>
            <button type="button" onClick={() => setDonorMsg(null)} className="text-emerald-700 hover:text-emerald-950">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search Filter Bar for Catalog Tabs */}
        {activeTab !== 'records' && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Search doctors, lab packages, medicines, blood groups, ambulances, or hospital OPD...',
                  'डाक्टर, ल्याब टेस्ट, औषधि, रगत समूह, एम्बुलेन्स वा अस्पताल सेवा खोज्नुहोस्...'
                )}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            {activeTab === 'overview' && (
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: 'all', label: t('All', 'सबै') },
                  { id: 'pharmacy', label: t('Pharmacy', 'फार्मेसी') },
                  { id: 'lab_xray', label: t('Lab & X-Ray', 'ल्याब/एक्स-रे') },
                  { id: 'emergency_icu', label: t('Hospital OPD/ICU', 'ओपीडी/आईसीयू') },
                  { id: 'telemedicine', label: t('Telemedicine', 'टेलिमेडिसिन') },
                  { id: 'home_care', label: t('Home/Cancer Care', 'होम केयर') },
                  { id: 'care_plan', label: t('Care Plans', 'वार्षिक योजना') },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFacilityCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      facilityCategoryFilter === cat.id
                        ? 'bg-[#102A43] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: OVERVIEW (All Hospital & FastMed Facilities + Quick Emergency Links) */}
        {activeTab === 'overview' && (
          <div className="space-y-10">
            {/* 8 Quick Pillars Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { tab: 'doctors' as WecareTab, icon: Stethoscope, color: 'text-[#2385D1]', bg: 'bg-blue-50', title: t('Doctor OPD', 'डाक्टर ओपीडी') },
                { tab: 'telemedicine' as WecareTab, icon: Video, color: 'text-[#0D9488]', bg: 'bg-teal-50', title: t('Telemedicine', 'भिडियो परामर्श') },
                { tab: 'pharmacy' as WecareTab, icon: Pill, color: 'text-[#159447]', bg: 'bg-emerald-50', title: t('Pharmacy Rx', 'अनलाइन फार्मेसी') },
                { tab: 'lab' as WecareTab, icon: FlaskConical, color: 'text-indigo-600', bg: 'bg-indigo-50', title: t('Lab & X-Ray', 'ल्याब र एक्स-रे') },
                { tab: 'ambulance' as WecareTab, icon: Ambulance, color: 'text-[#D93829]', bg: 'bg-rose-50', title: t('Ambulance', 'एम्बुलेन्स') },
                { tab: 'blood' as WecareTab, icon: Droplets, color: 'text-red-600', bg: 'bg-red-50', title: t('Blood Bank', 'रक्तसञ्चार') },
                { tab: 'records' as WecareTab, icon: FileHeart, color: 'text-purple-600', bg: 'bg-purple-50', title: t('Patient Vault', 'बिरामी अभिलेख') },
                { tab: 'overview' as WecareTab, icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50', title: t('Care Plans', 'स्वास्थ्य योजना') },
              ].map((pill) => {
                const Icon = pill.icon;
                return (
                  <button
                    key={pill.title}
                    type="button"
                    onClick={() => {
                      if (pill.title === t('Care Plans', 'स्वास्थ्य योजना')) {
                        setFacilityCategoryFilter('care_plan');
                      } else {
                        switchTab(pill.tab);
                      }
                    }}
                    className="bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-3 flex flex-col items-center text-center gap-2 transition-all hover:shadow-sm"
                  >
                    <div className={`w-10 h-10 rounded-lg ${pill.bg} flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${pill.color}`} />
                    </div>
                    <span className="text-xs font-bold text-[#102A43] leading-tight">{pill.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Hospital & FastMed Facilities Grid */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#102A43]">
                    {t('Hospital Departments, Pharmacy, Diagnostics & Care Plans', 'अस्पताल विभाग, फार्मेसी, ल्याब तथा स्वास्थ्य योजनाहरू')}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {t(
                      'Select any hospital service, diagnostic package, or FastMed care facility to reserve your slot online.',
                      'कुनै पनि अस्पताल सेवा, ल्याब प्याकेज वा फार्मेसी सुविधा छनोट गरी अनलाइन बुकिङ गर्नुहोस्।'
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredFacilities.map((fac) => {
                  const highlights = parseHighlights(fac.highlightsJson);
                  return (
                    <article
                      key={fac.id}
                      className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow"
                    >
                      <div className="relative h-44 bg-slate-100">
                        <SafeImage
                          src={getSafeUrl(fac.imageUrl)}
                          alt={fac.titleEn}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#102A43]/90 text-white text-[11px] font-semibold uppercase tracking-wide">
                          {fac.category.replace('_', ' ')}
                        </div>
                        {fac.turnaroundLabel && (
                          <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-white/95 text-[#102A43] text-xs font-bold shadow-sm">
                            {fac.turnaroundLabel}
                          </div>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col">
                        <div className="text-xs font-semibold text-[#0D9488] mb-1">
                          {fac.hospitalOrPartner}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#102A43] mb-2">
                          {t(fac.titleEn, fac.titleNe)}
                        </h3>
                        <p className="text-sm text-slate-600 mb-4 line-clamp-3">
                          {t(fac.summaryEn, fac.summaryNe)}
                        </p>

                        {highlights.length > 0 && (
                          <ul className="space-y-1 text-xs text-slate-600 mb-4">
                            {highlights.slice(0, 3).map((hl, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#159447] shrink-0 mt-0.5" />
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs text-slate-500">{t('Service Fee', 'सेवा शुल्क')}</div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono-tabular text-lg font-bold text-[#102A43]">
                                NPR {fac.priceNpr.toLocaleString()}
                              </span>
                              {fac.originalPriceNpr > fac.priceNpr && (
                                <span className="font-mono-tabular text-xs text-slate-400 line-through">
                                  NPR {fac.originalPriceNpr.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openFacilityBooking(fac)}
                            className="px-4 py-2 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-xs font-semibold transition-colors"
                          >
                            {t('Book / Request', 'बुक गर्नुहोस्')}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Featured Doctors Preview Strip */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#102A43]">
                    {t('Featured NMC-Certified Specialists', 'विशेषज्ञ चिकित्सकहरू')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t(
                      'Book direct Hospital OPD or 24/7 Video Telemedicine consultations.',
                      'अस्पताल ओपीडी वा अनलाइन भिडियो टेलिमेडिसिन बुक गर्नुहोस्।'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('doctors')}
                  className="text-sm font-semibold text-[#2385D1] hover:underline"
                >
                  {t('View All Specialists →', 'सबै डाक्टर हेर्नुहोस् →')}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {wecareDoctors.slice(0, 3).map((doc) => (
                  <div key={doc.id} className="p-4 rounded-xl border border-slate-200 bg-[#F5F8FC] flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={getSafeUrl(doc.avatarUrl)}
                        alt={doc.fullName}
                        className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#102A43] truncate">{doc.fullName}</h3>
                        <div className="text-xs font-semibold text-[#D93829]">
                          {t(doc.specialtyEn, doc.specialtyNe)}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{doc.qualification}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                      <span className="font-mono-tabular text-sm font-bold text-[#102A43]">
                        NPR {doc.consultationFeeNpr}
                      </span>
                      <div className="flex items-center gap-2">
                        {doc.telemedicineAvailable && (
                          <button
                            type="button"
                            onClick={() => openDoctorBooking(doc, 'telemedicine')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                          >
                            {t('Video Call', 'भिडियो कल')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openDoctorBooking(doc, 'doctor_appointment')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold"
                        >
                          {t('Book OPD', 'ओपीडी')}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2 & 3: DOCTORS & TELEMEDICINE */}
        {(activeTab === 'doctors' || activeTab === 'telemedicine') && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#102A43]">
                  {activeTab === 'telemedicine'
                    ? t('24/7 Telemedicine Video Consultations', '२४/७ टेलिमेडिसिन भिडियो परामर्श')
                    : t('Book Hospital OPD & Specialist Doctors', 'अस्पताल ओपीडी र विशेषज्ञ डाक्टर अपोइन्टमेन्ट')}
                </h2>
                <p className="text-sm text-slate-600">
                  {t(
                    'All doctors are Nepal Medical Council (NMC) registered. Choose instant Video Consult or in-person Hospital OPD.',
                    'सबै चिकित्सकहरू नेपाल मेडिकल काउन्सिल (NMC) मा दर्ता छन्। अनलाइन भिडियो वा अस्पताल ओपीडी रोज्नुहोस्।'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDoctors.map((doc) => (
                <article
                  key={doc.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-4">
                    <SafeImage
                      src={getSafeUrl(doc.avatarUrl)}
                      alt={doc.fullName}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-lg font-bold text-[#102A43]">{doc.fullName}</h3>
                      <div className="text-xs font-semibold text-[#D93829]">
                        {t(doc.specialtyEn, doc.specialtyNe)}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{doc.qualification}</div>
                      <div className="text-[11px] font-mono-tabular text-slate-500 mt-1">
                        {doc.nmcNumber} · {doc.experienceYears}+ {t('yrs exp', 'वर्ष अनुभव')}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(doc.bioEn, doc.bioNe)}
                  </p>

                  <div className="text-xs text-slate-600 space-y-1 bg-[#F5F8FC] rounded-lg p-3">
                    <div className="flex items-center gap-1.5">
                      <Hospital className="w-3.5 h-3.5 text-[#2385D1] shrink-0" />
                      <span className="truncate font-medium">{doc.hospitalName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#159447] shrink-0" />
                      <span>
                        {doc.availableDays} · {doc.availableHours}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-500">{t('Consultation Fee', 'परामर्श शुल्क')}</div>
                      <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                        NPR {doc.consultationFeeNpr}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.telemedicineAvailable && (
                        <button
                          type="button"
                          onClick={() => openDoctorBooking(doc, 'telemedicine')}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0b7e74] text-white text-xs font-semibold"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>{t('Telemedicine', 'टेलिमेडिसिन')}</span>
                        </button>
                      )}
                      {doc.opdAvailable && (
                        <button
                          type="button"
                          onClick={() => openDoctorBooking(doc, 'doctor_appointment')}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold"
                        >
                          <CalendarCheck className="w-3.5 h-3.5" />
                          <span>{t('Book OPD', 'ओपीडी बुक')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: LAB & X-RAY TESTS */}
        {activeTab === 'lab' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-[#102A43] to-[#0284C7] rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold">
                  {t('Diagnostic Lab Packages, Home Sample Pickup & Digital X-Ray', 'प्रयोगशाला परीक्षण, घरमै नमूना संकलन र डिजिटल एक्स-रे')}
                </h2>
                <p className="text-sm text-slate-200 mt-1 max-w-2xl">
                  {t(
                    'Book blood tests, CBC, Thyroid, Diabetes, Lipid Profile, Digital X-Ray, ECG, or Ultrasound. Reports are uploaded directly to your Patient Records Vault.',
                    'रगत जाँच, डिजिटल एक्स-रे, ईसीजी वा अल्ट्रासाउन्ड बुक गर्नुहोस्। रिपोर्ट सिधै बिरामी स्वास्थ्य अभिलेखमा पठाइन्छ।'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setBookingTarget({
                    bookingType: 'lab_xray',
                    title: 'Custom Blood Test / Digital X-Ray Order',
                    subtitle: 'Home Sample Collection or Partner Radiology Center',
                    amountNpr: 850,
                    showAddressField: true,
                    showPrescriptionUpload: true,
                  })
                }
                className="px-4 py-2.5 rounded-lg bg-white text-[#102A43] hover:bg-slate-100 text-sm font-semibold whitespace-nowrap"
              >
                {t('Book Custom Test / Upload Lab Rx', 'कस्टम ल्याब / पुर्जा बुक गर्नुहोस्')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {labFacilities.map((fac) => (
                <div key={fac.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col sm:flex-row">
                  <div className="sm:w-48 h-48 sm:h-auto shrink-0">
                    <SafeImage src={getSafeUrl(fac.imageUrl)} alt={fac.titleEn} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs font-semibold text-[#0284C7]">{fac.turnaroundLabel}</div>
                    <h3 className="font-display text-lg font-bold text-[#102A43] mt-1">{t(fac.titleEn, fac.titleNe)}</h3>
                    <p className="text-xs text-slate-600 mt-2 mb-3">{t(fac.summaryEn, fac.summaryNe)}</p>
                    <div className="mt-auto flex items-center justify-between pt-3 border-t border-slate-100">
                      <span className="font-mono-tabular font-bold text-base text-[#102A43]">
                        NPR {fac.priceNpr.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => openFacilityBooking(fac)}
                        className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold"
                      >
                        {t('Schedule Test / Home Pickup', 'परीक्षण तालिका बनाउनुहोस्')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: ONLINE PHARMACY & PRESCRIPTION UPLOAD */}
        {activeTab === 'pharmacy' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                  <Pill className="w-6 h-6 text-[#159447]" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#102A43]">
                    {t('Upload Doctor Prescription (Rx) or Order Medicines', 'डाक्टरको पुर्जा (Rx) अपलोड गर्नुहोस् वा औषधि मगाउनुहोस्')}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t(
                      'FastMed-grade pharmacy fulfillment · 24/7 licensed pharmacist review · genuine Nepali & international brands.',
                      '२४/७ फर्मासिस्ट प्रमाणीकरण · वास्तविक नेपाली तथा अन्तर्राष्ट्रिय ब्रान्डका औषधिहरू घरमै डेलिभरी।'
                    )}
                  </p>
                </div>
              </div>

              {pharmacyError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {pharmacyError}
                </div>
              )}

              <form onSubmit={handleDirectPharmacySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Patient / Receiver Name *', 'बिरामी / प्राप्तकर्ताको नाम *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Mobile Number *', 'मोबाइल नम्बर *')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="+977-98..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Delivery Address (Tole, Ward, District) *', 'डेलिभरी ठेगाना *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={pharmacyDeliveryAddress}
                    onChange={(e) => setPharmacyDeliveryAddress(e.target.value)}
                    placeholder={t('e.g. Baneshwor Ward-10, Kathmandu', 'उदा. बानेश्वर वडा-१०, काठमाडौं')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Medicine Names / Quantity / Pharmacist Notes', 'औषधिहरूको नाम, परिमाण वा नोट')}
                  </label>
                  <textarea
                    rows={3}
                    value={pharmacyMedsList}
                    onChange={(e) => setPharmacyMedsList(e.target.value)}
                    placeholder={t(
                      'List OTC medicines, chronic refill tablets, insulin, vaccines, or cancer care items...',
                      'औषधिको नाम र परिमाण लेख्नुहोस्...'
                    )}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Attach Prescription Photo / PDF (Optional for OTC)', 'डाक्टरको पुर्जा फोटो / PDF (ऐच्छिक)')}
                  </label>
                  <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-[#159447] rounded-xl p-4 cursor-pointer bg-[#F5F8FC]">
                    <Upload className="w-5 h-5 text-[#159447]" />
                    <span className="text-xs font-medium text-slate-700">
                      {pharmacyRxFile ? pharmacyRxFile.name : t('Click to select prescription photo or PDF (max 10 MB)', 'पुर्जा फोटो वा PDF छान्नुहोस्')}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => setPharmacyRxFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-slate-600">
                    {t('Dispatch / Verification Deposit:', 'प्रारम्भिक डेलिभरी शुल्क:')}{' '}
                    <span className="font-mono-tabular font-bold text-[#102A43]">NPR 150</span>
                  </div>
                  <button
                    type="submit"
                    disabled={pharmacySubmitting}
                    className="px-5 py-2.5 rounded-lg bg-[#159447] hover:bg-[#19ad53] disabled:opacity-60 text-white text-sm font-semibold"
                  >
                    {pharmacySubmitting
                      ? t('Submitting Rx Order...', 'पठाउँदै...')
                      : t('Submit Pharmacy Order', 'फार्मेसी अर्डर पठाउनुहोस्')}
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-5 space-y-4">
              {pharmacyFacilities.map((fac) => (
                <div key={fac.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="h-44">
                    <SafeImage src={getSafeUrl(fac.imageUrl)} alt={fac.titleEn} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5 space-y-3">
                    <h3 className="font-display text-lg font-bold text-[#102A43]">{t(fac.titleEn, fac.titleNe)}</h3>
                    <p className="text-xs text-slate-600">{t(fac.descriptionEn, fac.descriptionNe)}</p>
                    <button
                      type="button"
                      onClick={() => openFacilityBooking(fac)}
                      className="w-full py-2.5 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold"
                    >
                      {t('Order Medicines / Wholesale Care', 'औषधि मगाउनुहोस्')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: 24/7 EMERGENCY AMBULANCE DISPATCH */}
        {activeTab === 'ambulance' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-[#8B1A1A] to-[#D93829] rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-rose-200">
                  {t('24/7 Emergency Medical Transport', '२४ घण्टे आकस्मिक एम्बुलेन्स सेवा')}
                </div>
                <h2 className="font-display text-2xl font-bold">
                  {t('ALS ICU, Oxygen BLS, Neonatal & Mountain 4WD Ambulances', 'आईसीयू, अक्सिजन, नवजात र पहाडी ४WD एम्बुलेन्स निर्देशिका')}
                </h2>
                <p className="text-sm text-rose-100">
                  {t(
                    'Call dispatch directly or submit an instant pickup request with live patient details.',
                    'सिधै चालक वा डिस्प्याच नम्बरमा कल गर्नुहोस् वा तुरुन्तै पिकअप अनुरोध पठाउनुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="tel:102"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-bold"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t('Call 102', '१०२ मा कल')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => openAmbulanceBooking()}
                  className="px-4 py-2.5 rounded-lg bg-white text-[#D93829] hover:bg-rose-50 text-sm font-bold"
                >
                  {t('Instant Dispatch Form', 'एम्बुलेन्स बुक गर्नुहोस्')}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ambulanceProvinces.map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setAmbulanceProvinceFilter(prov)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    ambulanceProvinceFilter === prov
                      ? 'bg-[#D93829] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {prov === 'ALL' ? t('All Provinces', 'सबै प्रदेश') : prov}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredAmbulances.map((amb) => (
                <div key={amb.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono-tabular font-bold text-[#D93829] uppercase">
                        {amb.vehicleCode} · {amb.vehicleType}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#102A43] mt-0.5">
                        {amb.providerName}
                      </h3>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                      {amb.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {amb.district}, {amb.province}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Hospital className="w-3.5 h-3.5 text-slate-400" />
                      <span>{amb.baseHospital || '24/7 Dispatch Base'}</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={`tel:${amb.driverPhone}`}
                      className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#2385D1] hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{amb.driverPhone}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => openAmbulanceBooking(amb)}
                      className="px-3 py-1.5 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-xs font-semibold"
                    >
                      {t('Book Unit', 'बुक गर्नुहोस्')} (NPR {amb.baseFeeNpr})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: BLOOD BANK & VOLUNTARY DONORS */}
        {activeTab === 'blood' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#102A43]">
                  {t('24/7 Blood Banks & Verified Voluntary Blood Donors', 'रक्तसञ्चार केन्द्र तथा प्रमाणित स्वैच्छिक रक्तदाता निर्देशिका')}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {t(
                    'Search hospital/NRCS blood banks and donors by blood group, request emergency units, or register to donate blood.',
                    'रगत समूह अनुसार रक्तसञ्चार केन्द्र र दाता खोज्नुहोस्, आकस्मिक रगत अनुरोध पठाउनुहोस् वा रक्तदाता बन्नुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setBookingTarget({
                      bookingType: 'blood_request',
                      title: 'Emergency Blood Unit Request',
                      subtitle: 'Hospital / NRCS Blood Bank Coordination',
                      amountNpr: 0,
                      showBloodFields: true,
                      showAddressField: true,
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-xs font-semibold"
                >
                  {t('Request Emergency Blood', 'रगत अनुरोध पठाउनुहोस्')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDonorError(null);
                    setShowDonorModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold"
                >
                  <UserCheck className="w-4 h-4 text-[#68D391]" />
                  <span>{t('Register as Blood Donor', 'रक्तदाता दर्ता गर्नुहोस्')}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {BLOOD_GROUPS.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBloodGroupFilter(bg)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-bold ${
                      bloodGroupFilter === bg
                        ? 'bg-[#D93829] text-white'
                        : 'bg-white border border-slate-200 text-[#102A43] hover:bg-slate-50'
                    }`}
                  >
                    {bg === 'ALL' ? t('All Groups', 'सबै समूह') : bg}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'all', label: t('Banks & Donors', 'दुवै') },
                  { id: 'blood_bank', label: t('Blood Banks', 'रक्तसञ्चार केन्द्र') },
                  { id: 'donor', label: t('Voluntary Donors', 'रक्तदाता') },
                ].map((bt) => (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => setBloodTypeFilter(bt.id as typeof bloodTypeFilter)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      bloodTypeFilter === bt.id
                        ? 'bg-[#102A43] text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {bt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBloodEntries.map((entry) => (
                <div key={entry.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {entry.entryType === 'blood_bank' ? t('24/7 Blood Bank', 'रक्तसञ्चार केन्द्र') : t('Voluntary Donor', 'स्वैच्छिक रक्तदाता')}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#102A43] mt-0.5">
                        {entry.fullNameOrBank}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#D93829] font-mono-tabular text-sm font-bold border border-rose-200">
                      {entry.bloodGroup}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div>
                      <MapPin className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                      {entry.cityArea ? `${entry.cityArea}, ` : ''}
                      {entry.district} ({entry.province})
                    </div>
                    {entry.notes && <p className="text-slate-500">{entry.notes}</p>}
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                    <a
                      href={`tel:${entry.phone}`}
                      className="inline-flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-[#159447] hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{entry.phone}</span>
                    </a>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      {entry.isVerified ? t('Verified', 'प्रमाणित') : entry.availabilityStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: PATIENT RECORDS VAULT */}
        {activeTab === 'records' && (
          <div className="space-y-6">
            {!user ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-2xl mx-auto space-y-4">
                <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center mx-auto">
                  <FileHeart className="w-6 h-6 text-[#D93829]" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#102A43]">
                  {t('Sign In to Access Your Private Patient Health Records', 'आफ्नो सुरक्षित बिरामी स्वास्थ्य अभिलेख हेर्न लगइन गर्नुहोस्')}
                </h2>
                <p className="text-sm text-slate-600">
                  {t(
                    'Store and download lab test reports, digital X-Ray imaging, doctor e-prescriptions, vitals history, and discharge summaries safely inside your Citizen Vault.',
                    'ल्याब रिपोर्ट, डिजिटल एक्स-रे, डाक्टर पुर्जा र स्वास्थ्य अभिलेख सुरक्षित रूपमा राख्नुहोस् र डाउनलोड गर्नुहोस्।'
                  )}
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <Link
                    to="/login"
                    className="px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
                  >
                    {t('Sign In', 'लगइन गर्नुहोस्')}
                  </Link>
                  <Link
                    to="/register"
                    className="px-5 py-2.5 rounded-lg bg-[#159447] text-white text-sm font-semibold"
                  >
                    {t('Create Citizen Account', 'खाता खोल्नुहोस्')}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#102A43]">
                      {t('Digital Patient Medical Records Vault', 'डिजिटल बिरामी स्वास्थ्य अभिलेख भोल्ट')}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {t(
                        'View hospital-uploaded lab/X-ray reports or securely store your personal prescriptions & vitals.',
                        'अस्पताल वा प्रयोगशालाबाट पठाइएका रिपोर्टहरू हेर्नुहोस् वा आफ्ना पुराना पुर्जाहरू सुरक्षित अपलोड गर्नुहोस्।'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddRecordForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('Add / Upload Medical Record', 'नयाँ स्वास्थ्य अभिलेख थप्नुहोस्')}</span>
                  </button>
                </div>

                {recSuccessMsg && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                    {recSuccessMsg}
                  </div>
                )}
                {recordsError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {recordsError}
                  </div>
                )}

                {showAddRecordForm && (
                  <form onSubmit={handleAddPatientRecord} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h3 className="font-display text-lg font-bold text-[#102A43]">
                      {t('Upload Prescription, Lab Report, or X-Ray', 'स्वास्थ्य रिपोर्ट वा पुर्जा अपलोड गर्नुहोस्')}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Record Title *', 'शीर्षक *')}
                        </label>
                        <input
                          type="text"
                          required
                          value={recTitle}
                          onChange={(e) => setRecTitle(e.target.value)}
                          placeholder="e.g. Chest Digital X-Ray / CBC Report"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Record Type', 'प्रकार')}
                        </label>
                        <select
                          value={recType}
                          onChange={(e) => setRecType(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        >
                          <option value="lab_report">Lab Test Report</option>
                          <option value="xray_imaging">Digital X-Ray / USG / CT</option>
                          <option value="prescription">Doctor Prescription (Rx)</option>
                          <option value="discharge_summary">Hospital Discharge Summary</option>
                          <option value="vaccination">Vaccination Record</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Visit / Test Date', 'मिति')}
                        </label>
                        <input
                          type="date"
                          value={recVisitDate}
                          onChange={(e) => setRecVisitDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Doctor / Hospital / Lab Name', 'डाक्टर / अस्पताल / ल्याब')}
                        </label>
                        <input
                          type="text"
                          value={recDoctorLab}
                          onChange={(e) => setRecDoctorLab(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Blood Pressure / Vitals', 'रक्तचाप / भाइटल्स')}
                        </label>
                        <input
                          type="text"
                          value={recBP}
                          onChange={(e) => setRecBP(e.target.value)}
                          placeholder="e.g. 120/80 mmHg"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Blood Group', 'रगत समूह')}
                        </label>
                        <input
                          type="text"
                          value={recBloodGroup}
                          onChange={(e) => setRecBloodGroup(e.target.value)}
                          placeholder="e.g. O+"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Diagnosis / Findings Summary', 'निदान / निष्कर्ष')}
                        </label>
                        <textarea
                          rows={2}
                          value={recDiagnosis}
                          onChange={(e) => setRecDiagnosis(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('Medications / Follow-up Notes', 'औषधि / फलोअप नोट')}
                        </label>
                        <textarea
                          rows={2}
                          value={recMedsNotes}
                          onChange={(e) => setRecMedsNotes(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t('Attach Report PDF / Scan Image', 'रिपोर्ट PDF वा फोटो अपलोड')}
                      </label>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => setRecFile(e.target.files?.[0] || null)}
                        className="text-xs text-slate-600"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddRecordForm(false)}
                        className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                      >
                        {t('Cancel', 'रद्द')}
                      </button>
                      <button
                        type="submit"
                        disabled={recSubmitting}
                        className="px-5 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold"
                      >
                        {recSubmitting ? t('Saving...', 'सुरक्षित गर्दै...') : t('Save Health Record', 'अभिलेख सुरक्षित गर्नुहोस्')}
                      </button>
                    </div>
                  </form>
                )}

                {recordsLoading ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                    {t('Loading your medical records...', 'स्वास्थ्य अभिलेख लोड हुँदैछ...')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h3 className="font-display text-lg font-bold text-[#102A43]">
                        {t('Stored Reports, X-Rays & Prescriptions', 'सुरक्षित रिपोर्ट तथा पुर्जाहरू')} ({records.length})
                      </h3>
                      {records.length === 0 ? (
                        <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
                          {t('No medical records uploaded yet.', 'अहिलेसम्म कुनै अभिलेख थपिएको छैन।')}
                        </div>
                      ) : (
                        records.map((rec) => (
                          <div key={rec.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-mono-tabular font-semibold text-[#2385D1]">
                                  {rec.recordNo} · {rec.recordType.replace('_', ' ')} · {rec.visitDate}
                                </div>
                                <h4 className="font-bold text-sm text-[#102A43]">{rec.title}</h4>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(rec.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600"
                                title="Delete record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="text-xs text-slate-600">
                              {rec.doctorOrLabName && <span>{rec.doctorOrLabName} · </span>}
                              {rec.bloodPressure && <span>BP: {rec.bloodPressure} · </span>}
                              {rec.bloodGroup && <span>Group: {rec.bloodGroup}</span>}
                            </div>
                            {rec.diagnosisSummary && (
                              <p className="text-xs text-slate-700 bg-[#F5F8FC] p-2.5 rounded-lg">{rec.diagnosisSummary}</p>
                            )}
                            {rec.fileStorageKey && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadAuthenticatedFile(`/api/wecare/records/${rec.id}/file`, rec.fileName)
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#159447] hover:underline"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{t('Download Attached File', 'संलग्न फाइल डाउनलोड गर्नुहोस्')} ({rec.fileName})</span>
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-display text-lg font-bold text-[#102A43]">
                        {t('Recent Wecare4love Appointments & Orders', 'हालका स्वास्थ्य बुकिङहरू')} ({myBookings.length})
                      </h3>
                      {myBookings.length === 0 ? (
                        <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
                          {t('No Wecare4love appointments or lab orders yet.', 'अहिलेसम्म कुनै बुकिङ गरिएको छैन।')}
                        </div>
                      ) : (
                        myBookings.map((bk) => (
                          <div key={bk.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-mono-tabular font-bold text-[#D93829]">
                                  {bk.referenceNo} · {bk.status}
                                </div>
                                <h4 className="font-bold text-sm text-[#102A43]">{bk.title}</h4>
                              </div>
                              <span className="font-mono-tabular text-xs font-bold text-[#102A43]">
                                NPR {bk.amountNpr}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600">
                              {bk.preferredDate} {bk.preferredSlot ? `· ${bk.preferredSlot}` : ''} · {bk.paymentStatus.toUpperCase()}
                            </div>
                            {bk.prescriptionStorageKey && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadAuthenticatedFile(
                                    `/api/wecare/bookings/${bk.id}/prescription`,
                                    bk.prescriptionFileName
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2385D1] hover:underline"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{t('View Uploaded Prescription', 'अपलोड पुर्जा हेर्नुहोस्')}</span>
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Unified Wecare4love Booking & Checkout Modal */}
      {bookingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 my-8 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#D93829]">
                  Wecare4love Instant Care Checkout
                </div>
                <h3 className="font-display text-lg font-bold text-[#102A43] mt-0.5">
                  {bookingTarget.title}
                </h3>
                <p className="text-xs text-slate-500">{bookingTarget.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBookingTarget(null);
                  setBookingReceipt(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingReceipt ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[#159447]" />
                    <span>{t('Booking Confirmed & Recorded!', 'बुकिङ सफल भयो!')}</span>
                  </div>
                  <div className="text-xs text-emerald-900 space-y-1 font-mono-tabular">
                    <div>Reference No: <strong>{bookingReceipt.referenceNo}</strong></div>
                    <div>Service: {bookingReceipt.title}</div>
                    <div>Amount: NPR {bookingReceipt.amountNpr} · Payment: {bookingReceipt.paymentStatus.toUpperCase()}</div>
                    {bookingReceipt.paymentRef && <div>Transaction Ref: {bookingReceipt.paymentRef}</div>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Link
                    to={`/track-request?ref=${encodeURIComponent(bookingReceipt.referenceNo)}`}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#102A43]"
                  >
                    {t('Track Booking', 'बुकिङ ट्र्याक गर्नुहोस्')}
                  </Link>
                  {user && (
                    <Link
                      to="/dashboard/wecare"
                      className="px-4 py-2 rounded-lg bg-[#102A43] text-white text-xs font-semibold"
                    >
                      {t('Open Dashboard', 'ड्यासबोर्ड खोल्नुहोस्')}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setBookingTarget(null);
                      setBookingReceipt(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold"
                  >
                    {t('Done', 'बन्द गर्नुहोस्')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking} className="space-y-3.5">
                {bookingError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {bookingError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Patient Full Name *', 'बिरामीको पूरा नाम *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Mobile Number *', 'मोबाइल नम्बर *')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="+977-98..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Email', 'इमेल')}
                    </label>
                    <input
                      type="email"
                      value={patientEmail}
                      onChange={(e) => setPatientEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Age', 'उमेर')}
                    </label>
                    <input
                      type="text"
                      value={patientAge}
                      onChange={(e) => setPatientAge(e.target.value)}
                      placeholder="e.g. 34"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Gender', 'लिङ्ग')}
                    </label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Preferred Date', 'छानिएको मिति')}
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Preferred Time Slot', 'समय तालिका')}
                    </label>
                    <select
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="07:00 AM – 09:00 AM (Morning Fasting)">07:00 AM – 09:00 AM</option>
                      <option value="10:00 AM – 12:00 PM">10:00 AM – 12:00 PM</option>
                      <option value="02:00 PM – 05:00 PM">02:00 PM – 05:00 PM</option>
                      <option value="24/7 Urgent / Immediate">24/7 Urgent / Immediate</option>
                    </select>
                  </div>
                </div>

                {bookingTarget.showBloodFields && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Required Blood Group *', 'आवश्यक रगत समूह *')}
                    </label>
                    <select
                      value={bookingBloodGroup}
                      onChange={(e) => setBookingBloodGroup(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      {BLOOD_GROUPS.filter((g) => g !== 'ALL').map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {bookingTarget.showAddressField && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Pickup / Home Collection / Hospital Location *', 'पिकअप वा ठेगाना *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={addressOrPickup}
                      onChange={(e) => setAddressOrPickup(e.target.value)}
                      placeholder="Street, Ward No., District, Landmark"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Symptoms, Test List, or Notes', 'लक्षण वा विशेष नोट')}
                  </label>
                  <textarea
                    rows={2}
                    value={symptomsOrNotes}
                    onChange={(e) => setSymptomsOrNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                {bookingTarget.showPrescriptionUpload && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Attach Previous Report / Prescription (Optional)', 'पुरानो रिपोर्ट वा पुर्जा (ऐच्छिक)')}
                    </label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setPrescriptionFile(e.target.files?.[0] || null)}
                      className="text-xs text-slate-600"
                    />
                  </div>
                )}

                {bookingTarget.amountNpr > 0 && (
                  <div className="p-3 rounded-xl bg-[#F5F8FC] border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#102A43]">
                      <span>{t('Payable Healthcare Fee', 'तिर्नुपर्ने शुल्क')}</span>
                      <span className="font-mono-tabular text-base font-bold">
                        NPR {bookingTarget.amountNpr.toLocaleString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['esewa', 'khalti', 'fonepay', 'cash'] as const).map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => {
                            setPaymentMethod(pm);
                            setPayNow(pm !== 'cash');
                          }}
                          className={`py-1.5 rounded-lg text-xs font-bold uppercase border ${
                            paymentMethod === pm
                              ? 'bg-[#159447] text-white border-[#159447]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {pm}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingTarget(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                  >
                    {t('Cancel', 'रद्द')}
                  </button>
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="px-5 py-2 rounded-lg bg-[#D93829] hover:bg-[#b92c20] disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {bookingSubmitting
                      ? t('Confirming...', 'प्रक्रिया हुँदैछ...')
                      : t('Confirm Healthcare Booking', 'बुकिङ पक्का गर्नुहोस्')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Voluntary Blood Donor Registration Modal */}
      {showDonorModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#102A43]">
                {t('Register as Voluntary Blood Donor', 'स्वैच्छिक रक्तदाता दर्ता')}
              </h3>
              <button type="button" onClick={() => setShowDonorModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {donorError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {donorError}
              </div>
            )}
            <form onSubmit={handleRegisterDonor} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group *</label>
                  <select
                    value={donorGroup}
                    onChange={(e) => setDonorGroup(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {BLOOD_GROUPS.filter((g) => g !== 'ALL').map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Phone *</label>
                  <input
                    type="tel"
                    required
                    value={donorPhone}
                    onChange={(e) => setDonorPhone(e.target.value)}
                    placeholder="+977-98..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Province</label>
                  <input
                    type="text"
                    value={donorProvince}
                    onChange={(e) => setDonorProvince(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={donorDistrict}
                    onChange={(e) => setDonorDistrict(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City / Tole / Availability Note</label>
                <input
                  type="text"
                  value={donorArea}
                  onChange={(e) => setDonorArea(e.target.value)}
                  placeholder="e.g. Chabahil, available evenings & weekends"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDonorModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={donorSubmitting}
                  className="px-5 py-2 rounded-lg bg-[#D93829] text-white text-xs font-semibold"
                >
                  {donorSubmitting ? 'Submitting...' : 'Save Donor Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
