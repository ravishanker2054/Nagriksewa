import React, { useId } from 'react';
import { Briefcase, Building2, Calendar, GraduationCap, Store } from 'lucide-react';
import {
  BLOOD_GROUPS,
  BUSINESS_ROLES,
  BUSINESS_TYPES,
  EMPLOYMENT_SECTORS,
  MARITAL_STATUSES,
  STUDENT_LEVELS,
  type OccupationDetails,
  type OccupationType,
} from '../lib/profileExtras';
import { useLanguage } from '../context/LanguageContext';
import { BsDatePicker } from './BsDatePicker';

interface OccupationAndDobFieldsProps {
  dateOfBirth: string;
  onDateOfBirthChange: (val: string) => void;
  occupationType: OccupationType;
  onOccupationTypeChange: (val: OccupationType) => void;
  details: OccupationDetails;
  onDetailsChange: (next: OccupationDetails) => void;
  requireDob?: boolean;
  requireOccupation?: boolean;
  showExtraPersonal?: boolean;
  showAdDob?: boolean;
  useBsPicker?: boolean;
}

export function OccupationAndDobFields({
  dateOfBirth,
  onDateOfBirthChange,
  occupationType,
  onOccupationTypeChange,
  details,
  onDetailsChange,
  requireDob = false,
  requireOccupation = false,
  showExtraPersonal = false,
  showAdDob = true,
  useBsPicker = false,
}: OccupationAndDobFieldsProps) {
  const { t } = useLanguage();
  const radioName = useId();

  const updateDetail = (key: keyof OccupationDetails, val: string) => {
    onDetailsChange({ ...details, [key]: val });
  };

  const occupationOptions: {
    value: Exclude<OccupationType, ''>;
    labelEn: string;
    labelNe: string;
    descEn: string;
    descNe: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      value: 'employee',
      labelEn: 'Employee',
      labelNe: 'कर्मचारी / जागिरे',
      descEn: 'Gov / Private / NGO staff',
      descNe: 'सरकारी / निजी / संस्था',
      icon: Briefcase,
    },
    {
      value: 'businessman',
      labelEn: 'Businessman',
      labelNe: 'व्यवसायी / उद्यमी',
      descEn: 'Owner / Trader / Startup',
      descNe: 'व्यापार / उद्योग / व्यवसाय',
      icon: Store,
    },
    {
      value: 'student',
      labelEn: 'Student',
      labelNe: 'विद्यार्थी',
      descEn: 'School / College / Prep',
      descNe: 'विद्यालय / कलेज / अध्ययन',
      icon: GraduationCap,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Date of Birth & Extra Personal Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {showAdDob && (
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">
              {t('Date of Birth (AD)', 'जन्म मिति (ई.सं. / AD)')}
              {requireDob ? ' *' : ''}
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="date"
                required={requireDob}
                value={dateOfBirth}
                onChange={(e) => onDateOfBirthChange(e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm text-[#102A43]"
              />
            </div>
          </div>
        )}

        <div className={showAdDob ? '' : 'sm:col-span-2'}>
          {useBsPicker ? (
            <BsDatePicker
              value={details.dobBs}
              onChange={(val) => updateDetail('dobBs', val)}
              required={requireDob}
              labelEn="Date of Birth (B.S. Only)"
              labelNe="जन्म मिति (वि.सं. / BS मात्र)"
            />
          ) : (
            <>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Date of Birth (BS)', 'जन्म मिति (वि.सं. / BS)')}
                {requireDob && !showAdDob ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireDob && !showAdDob}
                placeholder={t('e.g. 2054-05-12', 'उदा: 2054-05-12')}
                value={details.dobBs}
                onChange={(e) => updateDetail('dobBs', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular text-[#102A43]"
              />
            </>
          )}
        </div>

        {showExtraPersonal && (
          <>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Marital Status', 'वैवाहिक स्थिति')}
              </label>
              <select
                value={details.maritalStatus}
                onChange={(e) => updateDetail('maritalStatus', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              >
                <option value="">{t('Select Status', 'छान्नुहोस्')}</option>
                {MARITAL_STATUSES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Blood Group', 'रक्त समूह')}
              </label>
              <select
                value={details.bloodGroup}
                onChange={(e) => updateDetail('bloodGroup', e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              >
                <option value="">{t('Select Blood Group', 'छान्नुहोस्')}</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Nationality', 'राष्ट्रियता')}
              </label>
              <input
                type="text"
                value={details.nationality}
                onChange={(e) => updateDetail('nationality', e.target.value)}
                placeholder="Nepali"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Alternate / Emergency Contact', 'वैकल्पिक / आपतकालीन फोन')}
              </label>
              <input
                type="tel"
                value={details.alternatePhone}
                onChange={(e) => updateDetail('alternatePhone', e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular text-[#102A43]"
              />
            </div>
          </>
        )}
      </div>

      {/* Occupation Radio Button Selection */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="block text-xs font-semibold text-[#102A43]">
            {t('Occupation / Current Status', 'पेशा / हालको अवस्था')}{' '}
            {requireOccupation ? (
              '*'
            ) : (
              <span className="text-slate-500 font-normal">
                {t('(Optional — Not Compulsory)', '(ऐच्छिक — अनिवार्य छैन)')}
              </span>
            )}
          </span>
          {occupationType && !requireOccupation && (
            <button
              type="button"
              onClick={() => onOccupationTypeChange('')}
              className="text-[11px] font-semibold text-rose-600 hover:text-rose-800"
            >
              {t('Clear selection', 'हटाउनुहोस्')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup">
          {occupationOptions.map((opt) => {
            const Icon = opt.icon;
            const selected = occupationType === opt.value;
            return (
              <label
                key={opt.value}
                className={`cursor-pointer rounded-xl border p-3 flex items-start gap-2.5 transition-all ${
                  selected
                    ? 'border-[#159447] bg-[#159447]/5 ring-2 ring-[#159447]/20'
                    : 'border-slate-200 bg-[#F5F8FC] hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name={radioName}
                  value={opt.value}
                  checked={selected}
                  required={requireOccupation}
                  onChange={() => onOccupationTypeChange(opt.value)}
                  className="mt-1 accent-[#159447]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#102A43]">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[#159447]' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{t(opt.labelEn, opt.labelNe)}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {t(opt.descEn, opt.descNe)}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Conditional Fields: EMPLOYEE */}
      {occupationType === 'employee' && (
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#159447]/30 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#102A43]">
            <Briefcase className="w-4 h-4 text-[#159447]" aria-hidden="true" />
            <span>
              {t('Employee Details (Optional)', 'कर्मचारी विवरण (ऐच्छिक)')}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Position / Designation', 'पद / दर्जा')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.position}
                onChange={(e) => updateDetail('position', e.target.value)}
                placeholder={t('e.g. Section Officer / Accountant / Engineer', 'जस्तै: शाखा अधिकृत / लेखापाल')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Employment Sector', 'सेवा क्षेत्र')}
              </label>
              <select
                value={details.employmentSector}
                onChange={(e) => updateDetail('employmentSector', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              >
                {EMPLOYMENT_SECTORS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Office / Organization Name', 'कार्यालय / संस्थाको नाम')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.officeName}
                onChange={(e) => updateDetail('officeName', e.target.value)}
                placeholder={t('e.g. Nepal Telecom / Kathmandu Ward Office', 'जस्तै: नेपाल टेलिकम / वडा कार्यालय')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Office Address', 'कार्यालयको ठेगाना')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.officeAddress}
                onChange={(e) => updateDetail('officeAddress', e.target.value)}
                placeholder={t('e.g. Bhadrakali, Kathmandu', 'जस्तै: भद्रकाली, काठमाडौं')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Conditional Fields: BUSINESSMAN */}
      {occupationType === 'businessman' && (
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#2385D1]/30 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#102A43]">
            <Building2 className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
            <span>
              {t('Business / Enterprise Details (Optional)', 'व्यवसाय / उद्योगको विवरण (ऐच्छिक)')}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Business / Company Name', 'व्यवसाय / कम्पनीको नाम')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.businessName}
                onChange={(e) => updateDetail('businessName', e.target.value)}
                placeholder={t('e.g. Sagarmatha Suppliers Pvt. Ltd.', 'जस्तै: सगरमाथा सप्लायर्स प्रा.लि.')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Business Type / Category', 'व्यवसायको प्रकार / वर्ग')}
                {requireOccupation ? ' *' : ''}
              </label>
              <select
                required={requireOccupation}
                value={details.businessType}
                onChange={(e) => updateDetail('businessType', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Business Address', 'व्यवसायको ठेगाना')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.businessAddress}
                onChange={(e) => updateDetail('businessAddress', e.target.value)}
                placeholder={t('e.g. Chipledhunga-9, Pokhara', 'जस्तै: चिप्लेढुङ्गा-९, पोखरा')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Your Role in Business', 'व्यवसायमा पद / भूमिका')}
              </label>
              <select
                value={details.businessRole}
                onChange={(e) => updateDetail('businessRole', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              >
                {BUSINESS_ROLES.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('PAN / VAT / Reg. No. (Optional)', 'प्यान / भ्याट / दर्ता नं. (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={details.businessRegNo}
                onChange={(e) => updateDetail('businessRegNo', e.target.value)}
                placeholder={t('e.g. 601234567', 'जस्तै: ६०१२३४५६७')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular text-[#102A43]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Conditional Fields: STUDENT */}
      {occupationType === 'student' && (
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-amber-400/50 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#102A43]">
            <GraduationCap className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>
              {t('Student Academic Details (Optional)', 'विद्यार्थी अध्ययन विवरण (ऐच्छिक)')}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Current Education Level', 'अध्ययन तह (Level)')}
                {requireOccupation ? ' *' : ''}
              </label>
              <select
                required={requireOccupation}
                value={details.studentLevel}
                onChange={(e) => updateDetail('studentLevel', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              >
                {STUDENT_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Faculty / Stream / Major (Optional)', 'संकाय / विषय (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={details.studentFaculty}
                onChange={(e) => updateDetail('studentFaculty', e.target.value)}
                placeholder={t('e.g. Science / Management / CSIT / Law', 'जस्तै: विज्ञान / व्यवस्थापन / कानून')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('School / College / University Name', 'विद्यालय / कलेज / विश्वविद्यालयको नाम')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.schoolOrCollegeName}
                onChange={(e) => updateDetail('schoolOrCollegeName', e.target.value)}
                placeholder={t('e.g. Tri-Chandra Campus / Pulchowk Campus', 'जस्तै: त्रिचन्द्र क्याम्पस')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('School / College Address', 'विद्यालय / कलेजको ठेगाना')}
                {requireOccupation ? ' *' : ''}
              </label>
              <input
                type="text"
                required={requireOccupation}
                value={details.schoolOrCollegeAddress}
                onChange={(e) => updateDetail('schoolOrCollegeAddress', e.target.value)}
                placeholder={t('e.g. Ghantaghar, Kathmandu', 'जस्तै: घण्टाघर, काठमाडौं')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Class / Year / Semester (Optional)', 'कक्षा / वर्ष / सेमेस्टर (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={details.studentYear}
                onChange={(e) => updateDetail('studentYear', e.target.value)}
                placeholder={t('e.g. Grade 12 / 3rd Year / 6th Semester', 'जस्तै: कक्षा १२ / तेस्रो वर्ष')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-[#102A43]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

