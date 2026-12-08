import React, { useCallback, useEffect, useState } from 'react';
import {
  Ambulance,
  Droplets,
  FileHeart,
  Hospital,
  Megaphone,
  Pencil,
  Plus,
  Stethoscope,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  useData,
  type MarqueeNoticeItem,
  type WecareAmbulanceItem,
  type WecareBloodDonorItem,
  type WecareDoctorItem,
  type WecareFacilityItem,
} from '../context/DataContext';

interface AdminWecareBooking {
  id: number;
  referenceNo: string;
  bookingType: string;
  title: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  preferredDate: string;
  preferredSlot: string;
  addressOrPickup: string;
  symptomsOrNotes: string;
  prescriptionStorageKey: string;
  prescriptionFileName: string;
  amountNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  adminNotes: string;
  createdAt: string;
}

interface AdminPatientRecord {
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
  fileStorageKey: string;
  fileName: string;
  createdByRole: string;
}

interface Props {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

type AdminSubTab =
  | 'marquee'
  | 'bookings'
  | 'records'
  | 'facilities'
  | 'doctors'
  | 'blood'
  | 'ambulances';

export function AdminWecareManager({ onSuccess, onError }: Props) {
  const { authFetch } = useAuth();
  const { refreshData } = useData();

  const [subTab, setSubTab] = useState<AdminSubTab>('marquee');
  const [loading, setLoading] = useState(true);

  const [notices, setNotices] = useState<MarqueeNoticeItem[]>([]);
  const [facilities, setFacilities] = useState<WecareFacilityItem[]>([]);
  const [doctors, setDoctors] = useState<WecareDoctorItem[]>([]);
  const [bloodDonors, setBloodDonors] = useState<WecareBloodDonorItem[]>([]);
  const [ambulances, setAmbulances] = useState<WecareAmbulanceItem[]>([]);
  const [bookings, setBookings] = useState<AdminWecareBooking[]>([]);
  const [records, setRecords] = useState<AdminPatientRecord[]>([]);

  // Notice Marquee form state
  const [editNoticeId, setEditNoticeId] = useState<number | null>(null);
  const [noticeTitleEn, setNoticeTitleEn] = useState('');
  const [noticeTitleNe, setNoticeTitleNe] = useState('');
  const [noticeCategory, setNoticeCategory] = useState('wecare4love');
  const [noticeLinkUrl, setNoticeLinkUrl] = useState('/wecare4love');
  const [noticeColor, setNoticeColor] = useState('#D93829');
  const [noticeSortOrder, setNoticeSortOrder] = useState('1');
  const [noticeActive, setNoticeActive] = useState(true);

  // Facility form state
  const [editFacilityId, setEditFacilityId] = useState<number | null>(null);
  const [facTitleEn, setFacTitleEn] = useState('');
  const [facTitleNe, setFacTitleNe] = useState('');
  const [facCategory, setFacCategory] = useState('lab_xray');
  const [facPrice, setFacPrice] = useState('850');
  const [facOrigPrice, setFacOrigPrice] = useState('1200');
  const [facTurnaround, setFacTurnaround] = useState('Same-Day Report');
  const [facPartner, setFacPartner] = useState('Wecare4love · FastMed Network');
  const [facSummaryEn, setFacSummaryEn] = useState('');
  const [facSummaryNe, setFacSummaryNe] = useState('');
  const [facImageUrl, setFacImageUrl] = useState('/src/assets/images/wecare_lab_xray_1796559641322.jpg');

  // Doctor form state
  const [editDoctorId, setEditDoctorId] = useState<number | null>(null);
  const [docName, setDocName] = useState('');
  const [docSpecEn, setDocSpecEn] = useState('');
  const [docSpecNe, setDocSpecNe] = useState('');
  const [docQual, setDocQual] = useState('MBBS, MD');
  const [docNmc, setDocNmc] = useState('NMC-');
  const [docHospital, setDocHospital] = useState('Wecare4love Partner Hospital');
  const [docExp, setDocExp] = useState('8');
  const [docFee, setDocFee] = useState('700');
  const [docDays, setDocDays] = useState('Sun–Fri');
  const [docHours, setDocHours] = useState('09:00 AM – 06:00 PM');
  const [docAvatar, setDocAvatar] = useState('/src/assets/images/wecare_doctor_telemed_1796559641113.jpg');
  const [docTelemed, setDocTelemed] = useState(true);
  const [docOpd, setDocOpd] = useState(true);

  // Blood Donor / Bank form state
  const [editBloodId, setEditBloodId] = useState<number | null>(null);
  const [bloodType, setBloodType] = useState<'blood_bank' | 'donor'>('blood_bank');
  const [bloodName, setBloodName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [bloodProvince, setBloodProvince] = useState('Bagmati Province');
  const [bloodDistrict, setBloodDistrict] = useState('Kathmandu');
  const [bloodPhone, setBloodPhone] = useState('');
  const [bloodNotes, setBloodNotes] = useState('');

  // Ambulance form state
  const [editAmbId, setEditAmbId] = useState<number | null>(null);
  const [ambCode, setAmbCode] = useState('AMB-KTM-');
  const [ambProvider, setAmbProvider] = useState('');
  const [ambType, setAmbType] = useState('ALS ICU Ambulance');
  const [ambProvince, setAmbProvince] = useState('Bagmati Province');
  const [ambDistrict, setAmbDistrict] = useState('Kathmandu');
  const [ambHospital, setAmbHospital] = useState('');
  const [ambPhone, setAmbPhone] = useState('');
  const [ambFee, setAmbFee] = useState('1500');

  // Admin Upload Patient Record state
  const [recPatientName, setRecPatientName] = useState('');
  const [recPatientEmail, setRecPatientEmail] = useState('');
  const [recPatientPhone, setRecPatientPhone] = useState('');
  const [recTitle, setRecTitle] = useState('');
  const [recType, setRecType] = useState('lab_report');
  const [recLabName, setRecLabName] = useState('Wecare4love Diagnostic Lab');
  const [recDate, setRecDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recDiagnosis, setRecDiagnosis] = useState('');
  const [recFile, setRecFile] = useState<File | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/wecare/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load Wecare4love admin overview.');
      setNotices(data.marqueeNotices || []);
      setFacilities(data.facilities || []);
      setDoctors(data.doctors || []);
      setBloodDonors(data.bloodDonors || []);
      setAmbulances(data.ambulances || []);
      setBookings(data.bookings || []);
      setRecords(data.patientRecords || []);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to fetch Wecare4love admin data.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, onError]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUploadPublicImage = async (file: File, setter: (url: string) => void) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/admin/wecare/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setter(data.imageUrl);
      onSuccess('Healthcare image uploaded successfully.');
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  // --- NOTICE MARQUEE HANDLERS ---
  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        titleEn: noticeTitleEn.trim(),
        titleNe: noticeTitleNe.trim() || noticeTitleEn.trim(),
        serviceCategory: noticeCategory,
        linkUrl: noticeLinkUrl.trim() || '/',
        highlightColor: noticeColor,
        sortOrder: Number(noticeSortOrder || 1),
        isActive: noticeActive,
      };
      const url = editNoticeId ? `/api/admin/marquee-notices/${editNoticeId}` : '/api/admin/marquee-notices';
      const method = editNoticeId ? 'PATCH' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save marquee notice.');
      onSuccess(editNoticeId ? 'Marquee notice updated live!' : 'New marquee notice added live!');
      setEditNoticeId(null);
      setNoticeTitleEn('');
      setNoticeTitleNe('');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleToggleNoticeActive = async (n: MarqueeNoticeItem) => {
    try {
      const res = await authFetch(`/api/admin/marquee-notices/${n.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !n.isActive }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteNotice = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/marquee-notices/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Marquee notice deleted.');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // --- FACILITIES HANDLERS ---
  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        category: facCategory,
        titleEn: facTitleEn.trim(),
        titleNe: facTitleNe.trim() || facTitleEn.trim(),
        summaryEn: facSummaryEn.trim(),
        summaryNe: facSummaryNe.trim() || facSummaryEn.trim(),
        priceNpr: Number(facPrice || 0),
        originalPriceNpr: Number(facOrigPrice || 0),
        turnaroundLabel: facTurnaround.trim(),
        hospitalOrPartner: facPartner.trim(),
        imageUrl: facImageUrl.trim(),
        isFeaturedOnHome: true,
        isActive: true,
      };
      const url = editFacilityId ? `/api/admin/wecare/facilities/${editFacilityId}` : '/api/admin/wecare/facilities';
      const res = await authFetch(url, {
        method: editFacilityId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save facility.');
      onSuccess(editFacilityId ? 'Facility updated.' : 'Facility added.');
      setEditFacilityId(null);
      setFacTitleEn('');
      setFacTitleNe('');
      setFacSummaryEn('');
      setFacSummaryNe('');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Failed to save facility.');
    }
  };

  const handleDeleteFacility = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/wecare/facilities/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Facility deleted.');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // --- DOCTORS HANDLERS ---
  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        fullName: docName.trim(),
        specialtyEn: docSpecEn.trim(),
        specialtyNe: docSpecNe.trim() || docSpecEn.trim(),
        qualification: docQual.trim(),
        nmcNumber: docNmc.trim(),
        hospitalName: docHospital.trim(),
        experienceYears: Number(docExp || 5),
        consultationFeeNpr: Number(docFee || 600),
        availableDays: docDays.trim(),
        availableHours: docHours.trim(),
        avatarUrl: docAvatar.trim(),
        telemedicineAvailable: docTelemed,
        opdAvailable: docOpd,
        isActive: true,
      };
      const url = editDoctorId ? `/api/admin/wecare/doctors/${editDoctorId}` : '/api/admin/wecare/doctors';
      const res = await authFetch(url, {
        method: editDoctorId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save doctor.');
      onSuccess(editDoctorId ? 'Doctor profile updated.' : 'Doctor added to directory.');
      setEditDoctorId(null);
      setDocName('');
      setDocSpecEn('');
      setDocSpecNe('');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Failed to save doctor.');
    }
  };

  const handleDeleteDoctor = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/wecare/doctors/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Doctor removed.');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // --- BLOOD BANK / DONOR HANDLERS ---
  const handleSaveBlood = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        entryType: bloodType,
        fullNameOrBank: bloodName.trim(),
        bloodGroup,
        province: bloodProvince.trim(),
        district: bloodDistrict.trim(),
        phone: bloodPhone.trim(),
        notes: bloodNotes.trim(),
        isVerified: true,
        isActive: true,
      };
      const url = editBloodId ? `/api/admin/wecare/blood-donors/${editBloodId}` : '/api/admin/wecare/blood-donors';
      const res = await authFetch(url, {
        method: editBloodId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed.');
      onSuccess(editBloodId ? 'Blood entry updated.' : 'Blood bank / donor saved.');
      setEditBloodId(null);
      setBloodName('');
      setBloodPhone('');
      setBloodNotes('');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleDeleteBlood = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/wecare/blood-donors/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Blood entry removed.');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // --- AMBULANCE HANDLERS ---
  const handleSaveAmbulance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        vehicleCode: ambCode.trim(),
        providerName: ambProvider.trim(),
        vehicleType: ambType.trim(),
        province: ambProvince.trim(),
        district: ambDistrict.trim(),
        baseHospital: ambHospital.trim(),
        driverPhone: ambPhone.trim(),
        baseFeeNpr: Number(ambFee || 1500),
        isAvailable24x7: true,
        isActive: true,
      };
      const url = editAmbId ? `/api/admin/wecare/ambulances/${editAmbId}` : '/api/admin/wecare/ambulances';
      const res = await authFetch(url, {
        method: editAmbId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed.');
      onSuccess(editAmbId ? 'Ambulance unit updated.' : 'Ambulance unit added.');
      setEditAmbId(null);
      setAmbProvider('');
      setAmbPhone('');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleDeleteAmbulance = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/wecare/ambulances/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Ambulance unit removed.');
      await Promise.all([loadAll(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // --- BOOKINGS HANDLERS ---
  const handleUpdateBookingStatus = async (bk: AdminWecareBooking, status: string, paymentStatus: string) => {
    try {
      const res = await authFetch(`/api/admin/wecare/bookings/${bk.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, paymentStatus, adminNotes: bk.adminNotes }),
      });
      if (!res.ok) throw new Error('Failed to update booking.');
      onSuccess(`Updated ${bk.referenceNo}`);
      loadAll();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteBooking = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/wecare/bookings/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Booking deleted.');
      loadAll();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // --- PATIENT RECORDS HANDLERS ---
  const handleAdminUploadRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('patientName', recPatientName.trim());
      fd.append('patientEmail', recPatientEmail.trim());
      fd.append('patientPhone', recPatientPhone.trim());
      fd.append('title', recTitle.trim());
      fd.append('recordType', recType);
      fd.append('doctorOrLabName', recLabName.trim());
      fd.append('visitDate', recDate);
      fd.append('diagnosisSummary', recDiagnosis.trim());
      if (recFile) fd.append('file', recFile);

      const res = await authFetch('/api/admin/wecare/patient-records', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onSuccess(`Uploaded medical record ${data.record?.recordNo} to patient vault.`);
      setRecTitle('');
      setRecDiagnosis('');
      setRecFile(null);
      loadAll();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleDeletePatientRecord = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/wecare/patient-records/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      onSuccess('Patient medical record deleted.');
      loadAll();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleDownloadProtected = async (url: string, filename: string) => {
    try {
      const res = await authFetch(url);
      if (!res.ok) return onError('Unable to download file.');
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = obj;
      a.download = filename || 'medical-file';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(obj);
    } catch {
      onError('Download failed.');
    }
  };

  const tabs: { key: AdminSubTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'marquee', label: 'Notice Marquee Line', count: notices.length, icon: Megaphone },
    { key: 'bookings', label: 'Healthcare Bookings', count: bookings.length, icon: Hospital },
    { key: 'records', label: 'Patient Medical Records', count: records.length, icon: FileHeart },
    { key: 'facilities', label: 'Hospital & FastMed Facilities', count: facilities.length, icon: Hospital },
    { key: 'doctors', label: 'Doctors & Specialists', count: doctors.length, icon: Stethoscope },
    { key: 'blood', label: 'Blood Banks & Donors', count: bloodDonors.length, icon: Droplets },
    { key: 'ambulances', label: '24/7 Ambulances', count: ambulances.length, icon: Ambulance },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap gap-2">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = subTab === tb.key;
          return (
            <button
              key={tb.key}
              type="button"
              onClick={() => setSubTab(tb.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                active ? 'bg-[#D93829] text-white' : 'bg-[#F5F8FC] text-[#102A43] hover:bg-slate-200/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tb.label}</span>
              <span className="font-mono-tabular opacity-80">({tb.count})</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading Wecare4love &amp; Notice Marquee system...
        </div>
      ) : (
        <>
          {/* 1. NOTICE MARQUEE MANAGER */}
          {subTab === 'marquee' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveNotice} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-[#102A43]">
                    {editNoticeId ? 'Edit Live Marquee Notice' : 'Add Live Scrolling Service Notice (Top Marquee Ticker)'}
                  </h3>
                  {editNoticeId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditNoticeId(null);
                        setNoticeTitleEn('');
                        setNoticeTitleNe('');
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Notice Text (English) *</label>
                    <input
                      type="text"
                      required
                      value={noticeTitleEn}
                      onChange={(e) => setNoticeTitleEn(e.target.value)}
                      placeholder="e.g. Wecare4love 24/7 Doctor Telemedicine & Ambulance Now Active"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Notice Text (Nepali)</label>
                    <input
                      type="text"
                      value={noticeTitleNe}
                      onChange={(e) => setNoticeTitleNe(e.target.value)}
                      placeholder="नेपाली सूचना पाठ..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Service Category</label>
                    <select
                      value={noticeCategory}
                      onChange={(e) => setNoticeCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="wecare4love">wecare4love</option>
                      <option value="emergency">emergency</option>
                      <option value="education">education</option>
                      <option value="shop">shop</option>
                      <option value="bookings">bookings</option>
                      <option value="gov_services">gov_services</option>
                      <option value="general">general</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Target Link URL</label>
                    <input
                      type="text"
                      value={noticeLinkUrl}
                      onChange={(e) => setNoticeLinkUrl(e.target.value)}
                      placeholder="/wecare4love"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Dot Color</label>
                    <input
                      type="color"
                      value={noticeColor}
                      onChange={(e) => setNoticeColor(e.target.value)}
                      className="w-full h-9 p-1 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sort Order</label>
                    <input
                      type="number"
                      value={noticeSortOrder}
                      onChange={(e) => setNoticeSortOrder(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold h-9"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editNoticeId ? 'Update Notice' : 'Add Notice'}</span>
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {notices.map((n) => (
                  <div key={n.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: n.highlightColor }} />
                        <span className="uppercase text-slate-500">{n.serviceCategory}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono-tabular text-[#2385D1]">{n.linkUrl}</span>
                        <span className="text-slate-400">·</span>
                        <span className={n.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                          {n.isActive ? 'Live' : 'Hidden'}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-[#102A43] mt-1">{n.titleEn}</div>
                      <div className="text-xs text-slate-500">{n.titleNe}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleNoticeActive(n)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                      >
                        {n.isActive ? 'Hide' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditNoticeId(n.id);
                          setNoticeTitleEn(n.titleEn);
                          setNoticeTitleNe(n.titleNe);
                          setNoticeCategory(n.serviceCategory);
                          setNoticeLinkUrl(n.linkUrl);
                          setNoticeColor(n.highlightColor);
                          setNoticeSortOrder(String(n.sortOrder));
                          setNoticeActive(n.isActive);
                        }}
                        className="p-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteNotice(n.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. HEALTHCARE BOOKINGS MANAGEMENT */}
          {subTab === 'bookings' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="p-3 font-semibold">Ref &amp; Type</th>
                    <th className="p-3 font-semibold">Service / Patient</th>
                    <th className="p-3 font-semibold">Schedule &amp; Notes</th>
                    <th className="p-3 font-semibold">Payment &amp; Status</th>
                    <th className="p-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500">
                        No Wecare4love patient bookings submitted yet.
                      </td>
                    </tr>
                  ) : (
                    bookings.map((bk) => (
                      <tr key={bk.id} className="hover:bg-slate-50/70">
                        <td className="p-3 align-top">
                          <div className="font-mono-tabular font-bold text-[#D93829]">{bk.referenceNo}</div>
                          <div className="text-slate-500 uppercase">{bk.bookingType.replace('_', ' ')}</div>
                        </td>
                        <td className="p-3 align-top">
                          <div className="font-bold text-[#102A43]">{bk.title}</div>
                          <div>
                            {bk.patientName} · {bk.patientPhone}
                          </div>
                          {bk.addressOrPickup && <div className="text-slate-500">{bk.addressOrPickup}</div>}
                        </td>
                        <td className="p-3 align-top">
                          <div>
                            {bk.preferredDate} {bk.preferredSlot}
                          </div>
                          {bk.symptomsOrNotes && <div className="text-slate-500 max-w-xs truncate">{bk.symptomsOrNotes}</div>}
                          {bk.prescriptionStorageKey && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadProtected(
                                  `/api/wecare/bookings/${bk.id}/prescription`,
                                  bk.prescriptionFileName
                                )
                              }
                              className="text-[#2385D1] font-semibold hover:underline mt-1"
                            >
                              Download Rx ({bk.prescriptionFileName})
                            </button>
                          )}
                        </td>
                        <td className="p-3 align-top space-y-1">
                          <div className="font-mono-tabular font-bold">
                            NPR {bk.amountNpr} ({bk.paymentMethod})
                          </div>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={bk.status}
                              onChange={(e) => handleUpdateBookingStatus(bk, e.target.value, bk.paymentStatus)}
                              className="px-2 py-1 border border-slate-300 rounded text-xs"
                            >
                              <option value="pending">pending</option>
                              <option value="confirmed">confirmed</option>
                              <option value="dispatched">dispatched</option>
                              <option value="completed">completed</option>
                              <option value="cancelled">cancelled</option>
                            </select>
                            <select
                              value={bk.paymentStatus}
                              onChange={(e) => handleUpdateBookingStatus(bk, bk.status, e.target.value)}
                              className="px-2 py-1 border border-slate-300 rounded text-xs"
                            >
                              <option value="unpaid">unpaid</option>
                              <option value="paid">paid</option>
                            </select>
                          </div>
                        </td>
                        <td className="p-3 align-top text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(bk.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. ADMIN PATIENT MEDICAL RECORDS UPLOAD & MANAGEMENT */}
          {subTab === 'records' && (
            <div className="space-y-6">
              <form onSubmit={handleAdminUploadRecord} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-display text-lg font-bold text-[#102A43]">
                  Upload Lab Report, X-Ray, or Prescription to Patient Vault
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                    <input
                      type="text"
                      required
                      value={recPatientName}
                      onChange={(e) => setRecPatientName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Registered Email</label>
                    <input
                      type="email"
                      value={recPatientEmail}
                      onChange={(e) => setRecPatientEmail(e.target.value)}
                      placeholder="Matches citizen account automatically"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Phone</label>
                    <input
                      type="tel"
                      value={recPatientPhone}
                      onChange={(e) => setRecPatientPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Report / Record Title *</label>
                    <input
                      type="text"
                      required
                      value={recTitle}
                      onChange={(e) => setRecTitle(e.target.value)}
                      placeholder="e.g. Executive Lab CBC PDF"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                    <select
                      value={recType}
                      onChange={(e) => setRecType(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="lab_report">Lab Test Report</option>
                      <option value="xray_imaging">Digital X-Ray / USG</option>
                      <option value="prescription">Doctor e-Prescription</option>
                      <option value="discharge_summary">Hospital Discharge</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Lab / Hospital Name</label>
                    <input
                      type="text"
                      value={recLabName}
                      onChange={(e) => setRecLabName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Report Date</label>
                    <input
                      type="date"
                      value={recDate}
                      onChange={(e) => setRecDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  <input
                    type="text"
                    value={recDiagnosis}
                    onChange={(e) => setRecDiagnosis(e.target.value)}
                    placeholder="Clinical findings / summary note"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setRecFile(e.target.files?.[0] || null)}
                      className="text-xs text-slate-600"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#D93829] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Publish Medical Record
                    </button>
                  </div>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {records.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500">No patient medical records yet.</div>
                ) : (
                  records.map((r) => (
                    <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-mono-tabular font-bold text-[#2385D1]">
                          {r.recordNo} · {r.recordType} · {r.visitDate}
                        </div>
                        <div className="font-bold text-sm text-[#102A43]">{r.title}</div>
                        <div className="text-slate-600">
                          Patient: {r.patientName} ({r.patientEmail || r.patientPhone}) · {r.doctorOrLabName}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.fileStorageKey && (
                          <button
                            type="button"
                            onClick={() => handleDownloadProtected(`/api/wecare/records/${r.id}/file`, r.fileName)}
                            className="px-3 py-1.5 rounded border border-slate-300 font-semibold text-[#159447]"
                          >
                            Download ({r.fileName})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeletePatientRecord(r.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 4. HOSPITAL & FASTMED FACILITIES CRUD */}
          {subTab === 'facilities' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveFacility} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-[#102A43]">
                    {editFacilityId ? 'Edit Healthcare Facility / Package' : 'Add Hospital / FastMed Service Package'}
                  </h3>
                  {editFacilityId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditFacilityId(null);
                        setFacTitleEn('');
                      }}
                      className="text-xs font-semibold text-slate-500"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={facTitleEn}
                    onChange={(e) => setFacTitleEn(e.target.value)}
                    placeholder="Title (English) *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={facTitleNe}
                    onChange={(e) => setFacTitleNe(e.target.value)}
                    placeholder="Title (Nepali)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={facCategory}
                    onChange={(e) => setFacCategory(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="pharmacy">pharmacy</option>
                    <option value="lab_xray">lab_xray</option>
                    <option value="emergency_icu">emergency_icu</option>
                    <option value="telemedicine">telemedicine</option>
                    <option value="home_care">home_care</option>
                    <option value="care_plan">care_plan</option>
                    <option value="doctor_opd">doctor_opd</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <input
                    type="number"
                    value={facPrice}
                    onChange={(e) => setFacPrice(e.target.value)}
                    placeholder="Price NPR"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="number"
                    value={facOrigPrice}
                    onChange={(e) => setFacOrigPrice(e.target.value)}
                    placeholder="Original Price"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={facTurnaround}
                    onChange={(e) => setFacTurnaround(e.target.value)}
                    placeholder="Turnaround Label"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={facPartner}
                    onChange={(e) => setFacPartner(e.target.value)}
                    placeholder="Hospital / Partner"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={facSummaryEn}
                    onChange={(e) => setFacSummaryEn(e.target.value)}
                    placeholder="Summary (English)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={facImageUrl}
                      onChange={(e) => setFacImageUrl(e.target.value)}
                      placeholder="Image URL"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleUploadPublicImage(e.target.files[0], setFacImageUrl)}
                      />
                    </label>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold">
                      {editFacilityId ? 'Update' : 'Add Facility'}
                    </button>
                  </div>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {facilities.map((fac) => (
                  <div key={fac.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-sm text-[#102A43]">{fac.titleEn}</div>
                      <div className="text-slate-500">
                        {fac.category} · NPR {fac.priceNpr} · {fac.turnaroundLabel} · {fac.hospitalOrPartner}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditFacilityId(fac.id);
                          setFacTitleEn(fac.titleEn);
                          setFacTitleNe(fac.titleNe);
                          setFacCategory(fac.category);
                          setFacPrice(String(fac.priceNpr));
                          setFacOrigPrice(String(fac.originalPriceNpr));
                          setFacTurnaround(fac.turnaroundLabel);
                          setFacPartner(fac.hospitalOrPartner);
                          setFacSummaryEn(fac.summaryEn);
                          setFacSummaryNe(fac.summaryNe);
                          setFacImageUrl(fac.imageUrl);
                        }}
                        className="p-1.5 border border-slate-300 rounded text-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFacility(fac.id)}
                        className="p-1.5 border border-rose-200 rounded text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. DOCTORS DIRECTORY CRUD */}
          {subTab === 'doctors' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveDoctor} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-[#102A43]">
                    {editDoctorId ? 'Edit Doctor Profile' : 'Add Specialist Doctor'}
                  </h3>
                  {editDoctorId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditDoctorId(null);
                        setDocName('');
                      }}
                      className="text-xs font-semibold text-slate-500"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Doctor Full Name *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={docSpecEn}
                    onChange={(e) => setDocSpecEn(e.target.value)}
                    placeholder="Specialty (English) *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={docNmc}
                    onChange={(e) => setDocNmc(e.target.value)}
                    placeholder="NMC Registration No."
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={docQual}
                    onChange={(e) => setDocQual(e.target.value)}
                    placeholder="Qualification"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={docHospital}
                    onChange={(e) => setDocHospital(e.target.value)}
                    placeholder="Hospital Name"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="number"
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                    placeholder="Fee NPR"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={docDays}
                    onChange={(e) => setDocDays(e.target.value)}
                    placeholder="Available Days"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={docTelemed} onChange={(e) => setDocTelemed(e.target.checked)} />
                      <span>Telemedicine Video</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={docOpd} onChange={(e) => setDocOpd(e.target.checked)} />
                      <span>Hospital OPD</span>
                    </label>
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-slate-100 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleUploadPublicImage(e.target.files[0], setDocAvatar)}
                      />
                    </label>
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold">
                    {editDoctorId ? 'Update Doctor' : 'Add Doctor'}
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {doctors.map((d) => (
                  <div key={d.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-sm text-[#102A43]">
                        {d.fullName} · <span className="text-[#D93829]">{d.specialtyEn}</span>
                      </div>
                      <div className="text-slate-500">
                        {d.nmcNumber} · {d.hospitalName} · NPR {d.consultationFeeNpr} · {d.availableDays}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditDoctorId(d.id);
                          setDocName(d.fullName);
                          setDocSpecEn(d.specialtyEn);
                          setDocSpecNe(d.specialtyNe);
                          setDocQual(d.qualification);
                          setDocNmc(d.nmcNumber);
                          setDocHospital(d.hospitalName);
                          setDocExp(String(d.experienceYears));
                          setDocFee(String(d.consultationFeeNpr));
                          setDocDays(d.availableDays);
                          setDocHours(d.availableHours);
                          setDocAvatar(d.avatarUrl);
                          setDocTelemed(d.telemedicineAvailable);
                          setDocOpd(d.opdAvailable);
                        }}
                        className="p-1.5 border border-slate-300 rounded text-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoctor(d.id)}
                        className="p-1.5 border border-rose-200 rounded text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. BLOOD BANKS & DONORS CRUD */}
          {subTab === 'blood' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveBlood} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#102A43]">
                  {editBloodId ? 'Edit Blood Bank / Donor' : 'Add Verified Blood Bank or Voluntary Donor'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <select
                    value={bloodType}
                    onChange={(e) => setBloodType(e.target.value as 'blood_bank' | 'donor')}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="blood_bank">Blood Bank</option>
                    <option value="donor">Voluntary Donor</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={bloodName}
                    onChange={(e) => setBloodName(e.target.value)}
                    placeholder="Blood Bank or Donor Name *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {['ALL', 'O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'].map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    required
                    value={bloodPhone}
                    onChange={(e) => setBloodPhone(e.target.value)}
                    placeholder="Contact Phone *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                  <input
                    type="text"
                    value={bloodProvince}
                    onChange={(e) => setBloodProvince(e.target.value)}
                    placeholder="Province"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={bloodDistrict}
                    onChange={(e) => setBloodDistrict(e.target.value)}
                    placeholder="District"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={bloodNotes}
                      onChange={(e) => setBloodNotes(e.target.value)}
                      placeholder="Availability / Stock Note"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#D93829] text-white text-xs font-semibold">
                      Save
                    </button>
                  </div>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {bloodDonors.map((b) => (
                  <div key={b.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-sm text-[#102A43]">
                        [{b.bloodGroup}] {b.fullNameOrBank}
                      </div>
                      <div className="text-slate-500">
                        {b.entryType} · {b.district}, {b.province} · {b.phone}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditBloodId(b.id);
                          setBloodType(b.entryType === 'blood_bank' ? 'blood_bank' : 'donor');
                          setBloodName(b.fullNameOrBank);
                          setBloodGroup(b.bloodGroup);
                          setBloodProvince(b.province);
                          setBloodDistrict(b.district);
                          setBloodPhone(b.phone);
                          setBloodNotes(b.notes);
                        }}
                        className="p-1.5 border border-slate-300 rounded text-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlood(b.id)}
                        className="p-1.5 border border-rose-200 rounded text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. AMBULANCES FLEET CRUD */}
          {subTab === 'ambulances' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveAmbulance} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#102A43]">
                  {editAmbId ? 'Edit Ambulance Unit' : 'Add 24/7 Emergency Ambulance Unit'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={ambCode}
                    onChange={(e) => setAmbCode(e.target.value)}
                    placeholder="Vehicle Code (AMB-KTM-09) *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={ambProvider}
                    onChange={(e) => setAmbProvider(e.target.value)}
                    placeholder="Provider / Society Name *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={ambType}
                    onChange={(e) => setAmbType(e.target.value)}
                    placeholder="Type (ALS ICU / BLS Oxygen)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="tel"
                    required
                    value={ambPhone}
                    onChange={(e) => setAmbPhone(e.target.value)}
                    placeholder="Driver / Dispatch Phone *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                  <input
                    type="text"
                    value={ambProvince}
                    onChange={(e) => setAmbProvince(e.target.value)}
                    placeholder="Province"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={ambDistrict}
                    onChange={(e) => setAmbDistrict(e.target.value)}
                    placeholder="District"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={ambHospital}
                    onChange={(e) => setAmbHospital(e.target.value)}
                    placeholder="Base Hospital"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={ambFee}
                      onChange={(e) => setAmbFee(e.target.value)}
                      placeholder="Base Fee NPR"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#D93829] text-white text-xs font-semibold">
                      Save
                    </button>
                  </div>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {ambulances.map((a) => (
                  <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-sm text-[#102A43]">
                        {a.vehicleCode} · {a.providerName}
                      </div>
                      <div className="text-slate-500">
                        {a.vehicleType} · {a.district}, {a.province} · {a.driverPhone} · NPR {a.baseFeeNpr}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditAmbId(a.id);
                          setAmbCode(a.vehicleCode);
                          setAmbProvider(a.providerName);
                          setAmbType(a.vehicleType);
                          setAmbProvince(a.province);
                          setAmbDistrict(a.district);
                          setAmbHospital(a.baseHospital);
                          setAmbPhone(a.driverPhone);
                          setAmbFee(String(a.baseFeeNpr));
                        }}
                        className="p-1.5 border border-slate-300 rounded text-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAmbulance(a.id)}
                        className="p-1.5 border border-rose-200 rounded text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
