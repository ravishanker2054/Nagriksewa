import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Plus,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type {
  AcademicRecord,
  CouncilRecord,
  CustomIntakeField,
  ExperienceRecord,
  IntakeSectionKey,
  PscApplicantDetails,
  TrainingRecord,
} from '../lib/applicantProfile';
import type { District, Province } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';

interface PscApplicantFormProps {
  value: PscApplicantDetails;
  onChange: (next: PscApplicantDetails) => void;
  provinces: Province[];
  districts: District[];
  enabledSections?: IntakeSectionKey[];
  customFields?: CustomIntakeField[];
  showAllToggle?: boolean;
}

const ALL_SECTIONS: IntakeSectionKey[] = [
  'personal',
  'family',
  'address',
  'academic',
  'experience',
  'inclusive',
];

const LEVEL_OPTIONS = [
  'SLC / SEE',
  '+2 / Intermediate / PCL',
  'Diploma / CTEVT',
  "Bachelor's Degree",
  "Master's Degree",
  'M.Phil / Ph.D.',
  'Other',
];

export function PscApplicantForm({
  value,
  onChange,
  provinces,
  districts,
  enabledSections = ALL_SECTIONS,
  customFields = [],
  showAllToggle = true,
}: PscApplicantFormProps) {
  const { t } = useLanguage();
  const visibleSections = enabledSections.length > 0 ? enabledSections : ALL_SECTIONS;
  const [activeTab, setActiveTab] = useState<IntakeSectionKey | 'all'>(visibleSections[0] || 'personal');

  const sectionTabs: { key: IntakeSectionKey; en: string; ne: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'personal', en: 'Personal & IDs', ne: 'व्यक्तिगत र परिचयपत्र', icon: User },
    { key: 'family', en: 'Family Details', ne: 'पारिवारिक विवरण', icon: Users },
    { key: 'address', en: 'Permanent & Temp Address', ne: 'स्थायी र अस्थायी ठेगाना', icon: MapPin },
    { key: 'academic', en: 'Academic Details', ne: 'शैक्षिक योग्यता', icon: GraduationCap },
    { key: 'experience', en: 'Training, Experience & Council', ne: 'तालिम, अनुभव र काउन्सिल', icon: Briefcase },
    { key: 'inclusive', en: 'Inclusive Group & Extra', ne: 'समावेशी समूह र अन्य', icon: Award },
  ];

  const isSectionVisible = (key: IntakeSectionKey) =>
    visibleSections.includes(key) && (activeTab === 'all' || activeTab === key);

  const setPersonal = (field: keyof PscApplicantDetails['personal'], val: string) => {
    onChange({ ...value, personal: { ...value.personal, [field]: val } });
  };

  const setFamily = (field: keyof PscApplicantDetails['family'], val: string) => {
    onChange({ ...value, family: { ...value.family, [field]: val } });
  };

  const setAddress = (field: keyof PscApplicantDetails['address'], val: string | boolean) => {
    onChange({ ...value, address: { ...value.address, [field]: val } });
  };

  const setInclusive = (field: keyof PscApplicantDetails['inclusive'], val: string | boolean) => {
    onChange({ ...value, inclusive: { ...value.inclusive, [field]: val } });
  };

  const setCustomField = (key: string, val: string) => {
    onChange({ ...value, customFields: { ...value.customFields, [key]: val } });
  };

  const addAcademic = (presetLevel = "Bachelor's Degree") => {
    const next: AcademicRecord = {
      id: `acad-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      level: presetLevel,
      boardOrUniversity: '',
      institutionName: '',
      faculty: '',
      majorSubject: '',
      divisionOrGpa: '',
      passedYear: '',
      educationType: 'Public / Government',
    };
    onChange({ ...value, academic: [...value.academic, next] });
  };

  const updateAcademic = (id: string, field: keyof AcademicRecord, val: string) => {
    onChange({
      ...value,
      academic: value.academic.map((row) => (row.id === id ? { ...row, [field]: val } : row)),
    });
  };

  const removeAcademic = (id: string) => {
    onChange({ ...value, academic: value.academic.filter((row) => row.id !== id) });
  };

  const addTraining = () => {
    const next: TrainingRecord = {
      id: `trn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      trainingName: '',
      instituteName: '',
      duration: '',
      completionDate: '',
      gradeOrPercent: '',
    };
    onChange({ ...value, trainings: [...value.trainings, next] });
  };

  const updateTraining = (id: string, field: keyof TrainingRecord, val: string) => {
    onChange({
      ...value,
      trainings: value.trainings.map((row) => (row.id === id ? { ...row, [field]: val } : row)),
    });
  };

  const removeTraining = (id: string) => {
    onChange({ ...value, trainings: value.trainings.filter((row) => row.id !== id) });
  };

  const addExperience = () => {
    const next: ExperienceRecord = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      organizationName: '',
      postTitle: '',
      serviceSector: 'Government Service',
      fromDate: '',
      toDate: '',
      isCurrent: false,
      remarks: '',
    };
    onChange({ ...value, experiences: [...value.experiences, next] });
  };

  const updateExperience = (
    id: string,
    field: keyof ExperienceRecord,
    val: string | boolean
  ) => {
    onChange({
      ...value,
      experiences: value.experiences.map((row) => (row.id === id ? { ...row, [field]: val } : row)),
    });
  };

  const removeExperience = (id: string) => {
    onChange({ ...value, experiences: value.experiences.filter((row) => row.id !== id) });
  };

  const addCouncil = () => {
    const next: CouncilRecord = {
      id: `cnc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      councilName: '',
      registrationNo: '',
      registrationDate: '',
      validityType: 'Permanent',
    };
    onChange({ ...value, councils: [...value.councils, next] });
  };

  const updateCouncil = (id: string, field: keyof CouncilRecord, val: string) => {
    onChange({
      ...value,
      councils: value.councils.map((row) => (row.id === id ? { ...row, [field]: val } : row)),
    });
  };

  const removeCouncil = (id: string) => {
    onChange({ ...value, councils: value.councils.filter((row) => row.id !== id) });
  };

  const permDistricts = value.address.permProvinceId
    ? districts.filter((d) => d.provinceId === Number(value.address.permProvinceId))
    : districts;

  const tempDistricts = value.address.tempProvinceId
    ? districts.filter((d) => d.provinceId === Number(value.address.tempProvinceId))
    : districts;

  return (
    <div className="space-y-4 border border-slate-200 rounded-xl bg-[#F5F8FC]/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-display font-bold text-base text-[#102A43]">
            {t(
              'Complete Applicant Profile Details (PSC / Lok Sewa Format)',
              'पूर्ण आवेदक विवरण (लोक सेवा आयोग ढाँचा अनुसार)'
            )}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {t(
              'Fill personal, family, address, academic, training, experience, and inclusive group details so our desk can accurately prepare your forms.',
              'फारम सही ढंगले तयार गर्न व्यक्तिगत, पारिवारिक, ठेगाना, शैक्षिक योग्यता, तालिम, अनुभव र समावेशी विवरण भर्नुहोस्।'
            )}
          </p>
        </div>
        {showAllToggle && (
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === 'all' ? visibleSections[0] || 'personal' : 'all')}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#102A43] hover:bg-slate-50"
          >
            {activeTab === 'all'
              ? t('Switch to Section Tabs', 'खण्ड ट्याबमा जानुहोस्')
              : t('Expand All Sections', 'सबै खण्ड एकैपटक खोल्नुहोस्')}
          </button>
        )}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {sectionTabs
          .filter((tab) => visibleSections.includes(tab.key))
          .map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key || activeTab === 'all';
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === tab.key
                    ? 'bg-[#102A43] text-white'
                    : active
                    ? 'bg-[#2385D1]/15 text-[#102A43] border border-[#2385D1]/30'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t(tab.en, tab.ne)}</span>
              </button>
            );
          })}
      </div>

      {/* 1. PERSONAL DETAILS */}
      {isSectionVisible('personal') && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="font-display font-bold text-sm text-[#102A43] border-b border-slate-100 pb-2">
            1. {t('Personal & Identity Details', 'व्यक्तिगत तथा परिचयपत्र विवरण')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('First Name (EN)', 'पहिलो नाम (अंग्रेजी)')}
              </label>
              <input
                type="text"
                value={value.personal.firstNameEn}
                onChange={(e) => setPersonal('firstNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Middle Name (EN)', 'बीचको नाम (अंग्रेजी)')}
              </label>
              <input
                type="text"
                value={value.personal.middleNameEn}
                onChange={(e) => setPersonal('middleNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Last Name (EN)', 'थर (अंग्रेजी)')}
              </label>
              <input
                type="text"
                value={value.personal.lastNameEn}
                onChange={(e) => setPersonal('lastNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Full Name (Devanagari)', 'पूरा नाम (देवनागरीमा)')}
              </label>
              <input
                type="text"
                placeholder="उदा: राम बहादुर थापा"
                value={value.personal.fullNameNe}
                onChange={(e) => setPersonal('fullNameNe', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Date of Birth (B.S.)', 'जन्म मिति (वि.सं.)')}
              </label>
              <input
                type="text"
                placeholder="YYYY-MM-DD (e.g. 2055-04-15)"
                value={value.personal.dobBs}
                onChange={(e) => setPersonal('dobBs', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Date of Birth (A.D.)', 'जन्म मिति (ई.सं.)')}
              </label>
              <input
                type="date"
                value={value.personal.dobAd}
                onChange={(e) => setPersonal('dobAd', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Gender', 'लिङ्ग')}
              </label>
              <select
                value={value.personal.gender}
                onChange={(e) => setPersonal('gender', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Male">{t('Male', 'पुरुष')}</option>
                <option value="Female">{t('Female', 'महिला')}</option>
                <option value="Other">{t('Other', 'अन्य')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Marital Status', 'वैवाहिक स्थिति')}
              </label>
              <select
                value={value.personal.maritalStatus}
                onChange={(e) => setPersonal('maritalStatus', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Unmarried">{t('Unmarried', 'अविवाहित')}</option>
                <option value="Married">{t('Married', 'विवाहित')}</option>
                <option value="Divorced">{t('Divorced', 'सम्बन्ध विच्छेद')}</option>
                <option value="Widowed">{t('Widowed', 'विधवा/विधुर')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Nationality', 'राष्ट्रियता')}
              </label>
              <input
                type="text"
                value={value.personal.nationality}
                onChange={(e) => setPersonal('nationality', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Religion', 'धर्म')}
              </label>
              <select
                value={value.personal.religion}
                onChange={(e) => setPersonal('religion', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Hindu">Hindu / हिन्दू</option>
                <option value="Buddhist">Buddhist / बौद्ध</option>
                <option value="Kirat">Kirat / किरात</option>
                <option value="Islam">Islam / इस्लाम</option>
                <option value="Christian">Christian / क्रिश्चियन</option>
                <option value="Other">Other / अन्य</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Mother Tongue', 'मातृभाषा')}
              </label>
              <input
                type="text"
                value={value.personal.motherTongue}
                onChange={(e) => setPersonal('motherTongue', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Employment Status', 'रोजगारी अवस्था')}
              </label>
              <select
                value={value.personal.employmentStatus}
                onChange={(e) => setPersonal('employmentStatus', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Unemployed">{t('Unemployed', 'बेरोजगार')}</option>
                <option value="Student">{t('Student', 'विद्यार्थी')}</option>
                <option value="Government Service">{t('Government Service', 'सरकारी सेवा')}</option>
                <option value="Private Sector">{t('Private Sector', 'निजी क्षेत्र')}</option>
                <option value="Self-Employed">{t('Self-Employed', 'स्वरोजगार')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Citizenship No.', 'नागरिकता नं.')}
              </label>
              <input
                type="text"
                value={value.personal.citizenshipNo}
                onChange={(e) => setPersonal('citizenshipNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Citizenship Issued District', 'नागरिकता जारी जिल्ला')}
              </label>
              <input
                type="text"
                value={value.personal.citizenshipIssuedDistrict}
                onChange={(e) => setPersonal('citizenshipIssuedDistrict', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Citizenship Issued Date', 'नागरिकता जारी मिति')}
              </label>
              <input
                type="text"
                placeholder="YYYY-MM-DD (B.S.)"
                value={value.personal.citizenshipIssuedDate}
                onChange={(e) => setPersonal('citizenshipIssuedDate', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('National ID No. (NID)', 'राष्ट्रिय परिचयपत्र नं.')}
              </label>
              <input
                type="text"
                value={value.personal.nationalIdNo}
                onChange={(e) => setPersonal('nationalIdNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Disability Status', 'अपाङ्गता अवस्था')}
              </label>
              <select
                value={value.personal.disabilityStatus}
                onChange={(e) => setPersonal('disabilityStatus', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="None">{t('None', 'छैन')}</option>
                <option value="Physical">{t('Physical', 'शारीरिक')}</option>
                <option value="Visual">{t('Visual', 'दृष्टि सम्बन्धी')}</option>
                <option value="Hearing">{t('Hearing', 'श्रवण सम्बन्धी')}</option>
                <option value="Speech">{t('Speech', 'बोलाइ सम्बन्धी')}</option>
                <option value="Other">{t('Other', 'अन्य')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('PAN Number (Optional)', 'प्यान नं. (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={value.personal.panNo}
                onChange={(e) => setPersonal('panNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Passport / License No. (Optional)', 'राहदानी / लाइसेन्स नं.')}
              </label>
              <input
                type="text"
                value={value.personal.passportNo}
                onChange={(e) => setPersonal('passportNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Alternate Mobile No.', 'वैकल्पिक मोबाइल नं.')}
              </label>
              <input
                type="tel"
                value={value.personal.alternatePhone}
                onChange={(e) => setPersonal('alternatePhone', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. FAMILY DETAILS */}
      {isSectionVisible('family') && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="font-display font-bold text-sm text-[#102A43] border-b border-slate-100 pb-2">
            2. {t('Family Details (PSC Standard)', 'पारिवारिक विवरण (लोक सेवा ढाँचा)')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Father's Full Name (EN)", 'बुबाको पूरा नाम (अंग्रेजी)')}
              </label>
              <input
                type="text"
                value={value.family.fatherNameEn}
                onChange={(e) => setFamily('fatherNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Father's Name (Devanagari)", 'बुबाको नाम (देवनागरीमा)')}
              </label>
              <input
                type="text"
                value={value.family.fatherNameNe}
                onChange={(e) => setFamily('fatherNameNe', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Father's Occupation / Citizenship", 'बुबाको पेशा / नागरिकता नं.')}
              </label>
              <input
                type="text"
                value={value.family.fatherOccupation}
                onChange={(e) => setFamily('fatherOccupation', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Mother's Full Name (EN)", 'आमाको पूरा नाम (अंग्रेजी)')}
              </label>
              <input
                type="text"
                value={value.family.motherNameEn}
                onChange={(e) => setFamily('motherNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Mother's Name (Devanagari)", 'आमाको नाम (देवनागरीमा)')}
              </label>
              <input
                type="text"
                value={value.family.motherNameNe}
                onChange={(e) => setFamily('motherNameNe', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Mother's Occupation", 'आमाको पेशा')}
              </label>
              <input
                type="text"
                value={value.family.motherOccupation}
                onChange={(e) => setFamily('motherOccupation', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Grandfather's Full Name (EN)", 'बाजेको पूरा नाम (अंग्रेजी)')}
              </label>
              <input
                type="text"
                value={value.family.grandfatherNameEn}
                onChange={(e) => setFamily('grandfatherNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Grandfather's Name (Devanagari)", 'बाजेको नाम (देवनागरीमा)')}
              </label>
              <input
                type="text"
                value={value.family.grandfatherNameNe}
                onChange={(e) => setFamily('grandfatherNameNe', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Grandmother's Name (Optional)", 'बजैको नाम (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={value.family.grandmotherNameEn}
                onChange={(e) => setFamily('grandmotherNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Spouse's Full Name (if Married)", 'पति / पत्नीको नाम (विवाहित भए)')}
              </label>
              <input
                type="text"
                value={value.family.spouseNameEn}
                onChange={(e) => setFamily('spouseNameEn', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Spouse's Citizenship No.", 'पति / पत्नीको नागरिकता नं.')}
              </label>
              <input
                type="text"
                value={value.family.spouseCitizenshipNo}
                onChange={(e) => setFamily('spouseCitizenshipNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Emergency Contact Name & Phone', 'आपतकालीन सम्पर्क व्यक्ति र फोन')}
              </label>
              <input
                type="text"
                placeholder="Name (Relation) - 98XXXXXXXX"
                value={value.family.emergencyContactName}
                onChange={(e) => setFamily('emergencyContactName', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. PERMANENT & MAILING ADDRESS */}
      {isSectionVisible('address') && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="font-display font-bold text-sm text-[#102A43] border-b border-slate-100 pb-2">
            3. {t('Permanent & Mailing Address', 'स्थायी तथा पत्राचार ठेगाना')}
          </div>

          <div className="text-xs font-semibold text-[#159447]">
            {t('Permanent Address (स्थायी ठेगाना)', 'स्थायी ठेगाना')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Province', 'प्रदेश')}</label>
              <select
                value={value.address.permProvinceId}
                onChange={(e) =>
                  onChange({
                    ...value,
                    address: { ...value.address, permProvinceId: e.target.value, permDistrictId: '' },
                  })
                }
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">{t('Select Province', 'प्रदेश छान्नुहोस्')}</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>{t(p.nameEn, p.nameNe)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('District', 'जिल्ला')}</label>
              <select
                value={value.address.permDistrictId}
                onChange={(e) => setAddress('permDistrictId', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
                {permDistricts.map((d) => (
                  <option key={d.id} value={d.id}>{t(d.nameEn, d.nameNe)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Municipality / Rural Municipality', 'न.पा. / गा.पा.')}
              </label>
              <input
                type="text"
                value={value.address.permMunicipality}
                onChange={(e) => setAddress('permMunicipality', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Ward No.', 'वडा नं.')}</label>
              <input
                type="text"
                value={value.address.permWardNo}
                onChange={(e) => setAddress('permWardNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Tole / Village', 'टोल / गाउँ')}</label>
              <input
                type="text"
                value={value.address.permTole}
                onChange={(e) => setAddress('permTole', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('House / Block No.', 'घर नं.')}</label>
              <input
                type="text"
                value={value.address.permHouseNo}
                onChange={(e) => setAddress('permHouseNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={value.address.sameAsPermanent}
              onChange={(e) => setAddress('sameAsPermanent', e.target.checked)}
            />
            <span>
              {t(
                'Mailing / Temporary Address is the same as Permanent Address',
                'पत्राचार / अस्थायी ठेगाना स्थायी ठेगाना सरह नै छ'
              )}
            </span>
          </label>

          {!value.address.sameAsPermanent && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Temp Province', 'अस्थायी प्रदेश')}</label>
                <select
                  value={value.address.tempProvinceId}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      address: { ...value.address, tempProvinceId: e.target.value, tempDistrictId: '' },
                    })
                  }
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">{t('Select Province', 'प्रदेश छान्नुहोस्')}</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>{t(p.nameEn, p.nameNe)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Temp District', 'अस्थायी जिल्ला')}</label>
                <select
                  value={value.address.tempDistrictId}
                  onChange={(e) => setAddress('tempDistrictId', e.target.value)}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
                  {tempDistricts.map((d) => (
                    <option key={d.id} value={d.id}>{t(d.nameEn, d.nameNe)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Temp Municipality', 'न.पा. / गा.पा.')}</label>
                <input
                  type="text"
                  value={value.address.tempMunicipality}
                  onChange={(e) => setAddress('tempMunicipality', e.target.value)}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Temp Ward No.', 'वडा नं.')}</label>
                <input
                  type="text"
                  value={value.address.tempWardNo}
                  onChange={(e) => setAddress('tempWardNo', e.target.value)}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Temp Tole / Street', 'टोल / मार्ग')}</label>
                <input
                  type="text"
                  value={value.address.tempTole}
                  onChange={(e) => setAddress('tempTole', e.target.value)}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('Temp House No.', 'घर नं.')}</label>
                <input
                  type="text"
                  value={value.address.tempHouseNo}
                  onChange={(e) => setAddress('tempHouseNo', e.target.value)}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. ACADEMIC QUALIFICATIONS */}
      {isSectionVisible('academic') && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div>
              <div className="font-display font-bold text-sm text-[#102A43]">
                4. {t('Academic Qualifications (SLC/SEE to Master/PhD)', 'शैक्षिक योग्यता विवरण')}
              </div>
              <div className="text-xs text-slate-500">
                {t('Add each degree or board exam completed (Board/University, Faculty, Division/GPA, Passed Year).', 'उत्तीर्ण गरेका प्रत्येक तह (SEE, +2, स्नातक, स्नातकोत्तर) थप्नुहोस्।')}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['SLC / SEE', '+2 / Intermediate / PCL', "Bachelor's Degree", "Master's Degree"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => addAcademic(lvl)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#159447]/10 text-[#159447] hover:bg-[#159447]/20 text-xs font-semibold"
                >
                  <Plus className="w-3 h-3" aria-hidden="true" />
                  <span>{lvl.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {value.academic.length === 0 ? (
            <div className="text-xs text-slate-500 bg-[#F5F8FC] border border-dashed border-slate-300 rounded-lg p-4 text-center">
              {t('No academic rows added yet. Click one of the buttons above to add your SEE / +2 / Bachelor / Master details.', 'शैक्षिक योग्यता विवरण खाली छ। माथिको बटनमा क्लिक गरी विवरण थप्नुहोस्।')}
            </div>
          ) : (
            <div className="space-y-3">
              {value.academic.map((row, idx) => (
                <div key={row.id} className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#102A43]">
                      {t('Qualification', 'शैक्षिक योग्यता')} #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAcademic(row.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove', 'हटाउनुहोस्')}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <select
                      value={row.level}
                      onChange={(e) => updateAcademic(row.id, 'level', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    >
                      {LEVEL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                    <input
                      placeholder={t('Board / University (e.g. TU, NEB)', 'बोर्ड / विश्वविद्यालय')}
                      value={row.boardOrUniversity}
                      onChange={(e) => updateAcademic(row.id, 'boardOrUniversity', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      placeholder={t('School / College Name', 'विद्यालय / क्याम्पसको नाम')}
                      value={row.institutionName}
                      onChange={(e) => updateAcademic(row.id, 'institutionName', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      placeholder={t('Faculty / Stream (Science, Mgmt)', 'संकाय / विषय')}
                      value={row.faculty}
                      onChange={(e) => updateAcademic(row.id, 'faculty', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      placeholder={t('Major Subject', 'मुख्य विषय')}
                      value={row.majorSubject}
                      onChange={(e) => updateAcademic(row.id, 'majorSubject', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      placeholder={t('Division / GPA / % (e.g. 3.45 GPA)', 'श्रेणी / जीपीए / प्रतिशत')}
                      value={row.divisionOrGpa}
                      onChange={(e) => updateAcademic(row.id, 'divisionOrGpa', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
                    />
                    <input
                      placeholder={t('Passed Year (B.S. / A.D.)', 'उत्तीर्ण वर्ष')}
                      value={row.passedYear}
                      onChange={(e) => updateAcademic(row.id, 'passedYear', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
                    />
                    <select
                      value={row.educationType}
                      onChange={(e) => updateAcademic(row.id, 'educationType', e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="Public / Government">Public / Government</option>
                      <option value="Private / Community">Private / Community</option>
                      <option value="Foreign Equivalent">Foreign (TU Equivalence)</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. TRAINING, EXPERIENCE & COUNCIL */}
      {isSectionVisible('experience') && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-5">
          <div className="font-display font-bold text-sm text-[#102A43] border-b border-slate-100 pb-2">
            5. {t('Training, Work Experience & Professional Council', 'तालिम, कार्य अनुभव र काउन्सिल दर्ता')}
          </div>

          {/* Trainings */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#102A43]">
                {t('Trainings & Skill Certificates', 'तालिम तथा सीप प्रमाणपत्र')}
              </span>
              <button
                type="button"
                onClick={addTraining}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2385D1]/10 text-[#2385D1] text-xs font-semibold"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>{t('Add Training', 'तालिम थप्नुहोस्')}</span>
              </button>
            </div>
            {value.trainings.map((trn) => (
              <div key={trn.id} className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-[#F5F8FC] border border-slate-200 rounded-lg p-2.5">
                <input
                  placeholder={t('Training Name (e.g. Computer 3-Month)', 'तालिमको नाम')}
                  value={trn.trainingName}
                  onChange={(e) => updateTraining(trn.id, 'trainingName', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <input
                  placeholder={t('Institute Name', 'संस्थाको नाम')}
                  value={trn.instituteName}
                  onChange={(e) => updateTraining(trn.id, 'instituteName', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder={t('Duration (Months/Hrs)', 'अवधि')}
                  value={trn.duration}
                  onChange={(e) => updateTraining(trn.id, 'duration', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder={t('Completed Date / Grade', 'सम्पन्न मिति / ग्रेड')}
                  value={trn.completionDate}
                  onChange={(e) => updateTraining(trn.id, 'completionDate', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeTraining(trn.id)}
                  className="text-xs font-semibold text-red-700 hover:underline"
                >
                  {t('Remove', 'हटाउनुहोस्')}
                </button>
              </div>
            ))}
          </div>

          {/* Experiences */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#102A43]">
                {t('Work Experience', 'कार्य अनुभव विवरण')}
              </span>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#159447]/10 text-[#159447] text-xs font-semibold"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>{t('Add Experience', 'अनुभव थप्नुहोस्')}</span>
              </button>
            </div>
            {value.experiences.map((exp) => (
              <div key={exp.id} className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-[#F5F8FC] border border-slate-200 rounded-lg p-2.5">
                <input
                  placeholder={t('Office / Organization', 'कार्यालय / संस्था')}
                  value={exp.organizationName}
                  onChange={(e) => updateExperience(exp.id, 'organizationName', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <input
                  placeholder={t('Post / Designation', 'पद')}
                  value={exp.postTitle}
                  onChange={(e) => updateExperience(exp.id, 'postTitle', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder={t('From Date', 'सुरु मिति')}
                  value={exp.fromDate}
                  onChange={(e) => updateExperience(exp.id, 'fromDate', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder={t('To Date / Ongoing', 'अन्त्य मिति')}
                  value={exp.toDate}
                  onChange={(e) => updateExperience(exp.id, 'toDate', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeExperience(exp.id)}
                  className="text-xs font-semibold text-red-700 hover:underline"
                >
                  {t('Remove', 'हटाउनुहोस्')}
                </button>
              </div>
            ))}
          </div>

          {/* Councils */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#102A43]">
                {t('Professional Council Registration (NEC, NMC, Bar, NHPC, Teaching License)', 'व्यावसायिक काउन्सिल / अध्यापन अनुमतिपत्र')}
              </span>
              <button
                type="button"
                onClick={addCouncil}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200/70 text-[#102A43] text-xs font-semibold"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>{t('Add Council', 'काउन्सिल थप्नुहोस्')}</span>
              </button>
            </div>
            {value.councils.map((cnc) => (
              <div key={cnc.id} className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-[#F5F8FC] border border-slate-200 rounded-lg p-2.5">
                <input
                  placeholder={t('Council / License Name', 'काउन्सिलको नाम')}
                  value={cnc.councilName}
                  onChange={(e) => updateCouncil(cnc.id, 'councilName', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <input
                  placeholder={t('Registration No.', 'दर्ता नं.')}
                  value={cnc.registrationNo}
                  onChange={(e) => updateCouncil(cnc.id, 'registrationNo', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono-tabular"
                />
                <input
                  placeholder={t('Issued Date', 'जारी मिति')}
                  value={cnc.registrationDate}
                  onChange={(e) => updateCouncil(cnc.id, 'registrationDate', e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeCouncil(cnc.id)}
                  className="text-xs font-semibold text-red-700 hover:underline"
                >
                  {t('Remove', 'हटाउनुहोस्')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. INCLUSIVE GROUP & CUSTOM INTAKE FIELDS */}
      {isSectionVisible('inclusive') && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="font-display font-bold text-sm text-[#102A43] border-b border-slate-100 pb-2">
            6. {t('Inclusive / Quota Groups & Additional Fields', 'समावेशी समूह र अतिरिक्त विवरण')}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {(
              [
                { key: 'openCategory', en: 'Open (खुला)', ne: 'खुला' },
                { key: 'women', en: 'Women (महिला)', ne: 'महिला' },
                { key: 'adivasiJanajati', en: 'Adivasi Janajati', ne: 'आदिवासी जनजाति' },
                { key: 'madhesi', en: 'Madhesi', ne: 'मधेसी' },
                { key: 'dalit', en: 'Dalit', ne: 'दलित' },
                { key: 'apanga', en: 'Differently Abled', ne: 'अपाङ्ग' },
                { key: 'backwardArea', en: 'Backward Area', ne: 'पिछडिएको क्षेत्र' },
              ] as const
            ).map((grp) => (
              <label
                key={grp.key}
                className="flex items-center gap-2 p-2.5 bg-[#F5F8FC] border border-slate-200 rounded-lg cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(value.inclusive[grp.key])}
                  onChange={(e) => setInclusive(grp.key, e.target.checked)}
                />
                <span className="font-medium text-[#102A43]">{t(grp.en, grp.ne)}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Inclusive Certificate Issuing Office (if applicable)', 'समावेशी प्रमाणपत्र जारी गर्ने निकाय')}
              </label>
              <input
                type="text"
                value={value.inclusive.inclusiveCertAuthority}
                onChange={(e) => setInclusive('inclusiveCertAuthority', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('Inclusive Certificate No.', 'समावेशी प्रमाणपत्र नं.')}
              </label>
              <input
                type="text"
                value={value.inclusive.inclusiveCertNo}
                onChange={(e) => setInclusive('inclusiveCertNo', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>

          {customFields.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="text-xs font-bold text-[#159447] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Service-Specific Data Fields', 'यस सेवाका विशेष विवरणहरू')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customFields.map((cf) => (
                  <div key={cf.key} className={cf.fieldType === 'textarea' ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t(cf.labelEn, cf.labelNe)} {cf.required ? '*' : ''}
                    </label>
                    {cf.fieldType === 'textarea' ? (
                      <textarea
                        rows={2}
                        required={cf.required}
                        value={value.customFields[cf.key] || ''}
                        onChange={(e) => setCustomField(cf.key, e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    ) : cf.fieldType === 'select' && cf.options && cf.options.length > 0 ? (
                      <select
                        required={cf.required}
                        value={value.customFields[cf.key] || ''}
                        onChange={(e) => setCustomField(cf.key, e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="">-- Select --</option>
                        {cf.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={cf.fieldType === 'date' ? 'date' : cf.fieldType === 'number' ? 'number' : 'text'}
                        required={cf.required}
                        value={value.customFields[cf.key] || ''}
                        onChange={(e) => setCustomField(cf.key, e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
