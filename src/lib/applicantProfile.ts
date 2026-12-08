export type IntakeSectionKey =
  | 'personal'
  | 'family'
  | 'address'
  | 'academic'
  | 'experience'
  | 'inclusive';

export interface CustomIntakeField {
  key: string;
  labelEn: string;
  labelNe: string;
  fieldType: 'text' | 'textarea' | 'select' | 'date' | 'number';
  required: boolean;
  options?: string[];
}

export interface AssistanceTypeItem {
  id: number;
  code: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  defaultFeeNpr: number;
  collectApplicantDetails: boolean;
  enabledSectionsJson: string;
  customFieldsJson: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AcademicRecord {
  id: string;
  level: string;
  boardOrUniversity: string;
  institutionName: string;
  faculty: string;
  majorSubject: string;
  divisionOrGpa: string;
  passedYear: string;
  educationType: string;
}

export interface TrainingRecord {
  id: string;
  trainingName: string;
  instituteName: string;
  duration: string;
  completionDate: string;
  gradeOrPercent: string;
}

export interface ExperienceRecord {
  id: string;
  organizationName: string;
  postTitle: string;
  serviceSector: string;
  fromDate: string;
  toDate: string;
  isCurrent: boolean;
  remarks: string;
}

export interface CouncilRecord {
  id: string;
  councilName: string;
  registrationNo: string;
  registrationDate: string;
  validityType: string;
}

export interface PscApplicantDetails {
  personal: {
    firstNameEn: string;
    middleNameEn: string;
    lastNameEn: string;
    fullNameNe: string;
    dobBs: string;
    dobAd: string;
    gender: string;
    maritalStatus: string;
    nationality: string;
    religion: string;
    motherTongue: string;
    employmentStatus: string;
    disabilityStatus: string;
    citizenshipNo: string;
    citizenshipIssuedDistrict: string;
    citizenshipIssuedDate: string;
    nationalIdNo: string;
    passportNo: string;
    drivingLicenseNo: string;
    panNo: string;
    alternatePhone: string;
  };
  family: {
    fatherNameEn: string;
    fatherNameNe: string;
    fatherOccupation: string;
    fatherCitizenshipNo: string;
    motherNameEn: string;
    motherNameNe: string;
    motherOccupation: string;
    grandfatherNameEn: string;
    grandfatherNameNe: string;
    grandmotherNameEn: string;
    spouseNameEn: string;
    spouseNameNe: string;
    spouseCitizenshipNo: string;
    emergencyContactName: string;
    emergencyContactRelation: string;
    emergencyContactPhone: string;
  };
  address: {
    permProvinceId: string;
    permDistrictId: string;
    permMunicipality: string;
    permWardNo: string;
    permTole: string;
    permHouseNo: string;
    sameAsPermanent: boolean;
    tempProvinceId: string;
    tempDistrictId: string;
    tempMunicipality: string;
    tempWardNo: string;
    tempTole: string;
    tempHouseNo: string;
  };
  academic: AcademicRecord[];
  trainings: TrainingRecord[];
  experiences: ExperienceRecord[];
  councils: CouncilRecord[];
  inclusive: {
    openCategory: boolean;
    women: boolean;
    adivasiJanajati: boolean;
    madhesi: boolean;
    dalit: boolean;
    apanga: boolean;
    backwardArea: boolean;
    inclusiveCertAuthority: string;
    inclusiveCertNo: string;
  };
  customFields: Record<string, string>;
}

export const EMPTY_PSC_APPLICANT_DETAILS: PscApplicantDetails = {
  personal: {
    firstNameEn: '',
    middleNameEn: '',
    lastNameEn: '',
    fullNameNe: '',
    dobBs: '',
    dobAd: '',
    gender: 'Male',
    maritalStatus: 'Unmarried',
    nationality: 'Nepali',
    religion: 'Hindu',
    motherTongue: 'Nepali',
    employmentStatus: 'Unemployed',
    disabilityStatus: 'None',
    citizenshipNo: '',
    citizenshipIssuedDistrict: '',
    citizenshipIssuedDate: '',
    nationalIdNo: '',
    passportNo: '',
    drivingLicenseNo: '',
    panNo: '',
    alternatePhone: '',
  },
  family: {
    fatherNameEn: '',
    fatherNameNe: '',
    fatherOccupation: '',
    fatherCitizenshipNo: '',
    motherNameEn: '',
    motherNameNe: '',
    motherOccupation: '',
    grandfatherNameEn: '',
    grandfatherNameNe: '',
    grandmotherNameEn: '',
    spouseNameEn: '',
    spouseNameNe: '',
    spouseCitizenshipNo: '',
    emergencyContactName: '',
    emergencyContactRelation: '',
    emergencyContactPhone: '',
  },
  address: {
    permProvinceId: '',
    permDistrictId: '',
    permMunicipality: '',
    permWardNo: '',
    permTole: '',
    permHouseNo: '',
    sameAsPermanent: true,
    tempProvinceId: '',
    tempDistrictId: '',
    tempMunicipality: '',
    tempWardNo: '',
    tempTole: '',
    tempHouseNo: '',
  },
  academic: [],
  trainings: [],
  experiences: [],
  councils: [],
  inclusive: {
    openCategory: true,
    women: false,
    adivasiJanajati: false,
    madhesi: false,
    dalit: false,
    apanga: false,
    backwardArea: false,
    inclusiveCertAuthority: '',
    inclusiveCertNo: '',
  },
  customFields: {},
};

const s = (val: unknown, max = 200): string =>
  typeof val === 'string' ? val.trim().slice(0, max) : '';

const b = (val: unknown, fallback = false): boolean =>
  typeof val === 'boolean' ? val : fallback;

export function parsePscApplicantDetails(raw: unknown): PscApplicantDetails {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') obj = parsed as Record<string, unknown>;
    } catch {
      obj = {};
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>;
  }

  const p = (obj.personal && typeof obj.personal === 'object' ? obj.personal : {}) as Record<string, unknown>;
  const f = (obj.family && typeof obj.family === 'object' ? obj.family : {}) as Record<string, unknown>;
  const a = (obj.address && typeof obj.address === 'object' ? obj.address : {}) as Record<string, unknown>;
  const inc = (obj.inclusive && typeof obj.inclusive === 'object' ? obj.inclusive : {}) as Record<string, unknown>;
  const cf = (obj.customFields && typeof obj.customFields === 'object' ? obj.customFields : {}) as Record<string, unknown>;

  const cleanCustomFields: Record<string, string> = {};
  Object.entries(cf)
    .slice(0, 40)
    .forEach(([k, v]) => {
      const cleanKey = String(k).slice(0, 80);
      if (cleanKey) cleanCustomFields[cleanKey] = s(v, 500);
    });

  return {
    personal: {
      firstNameEn: s(p.firstNameEn, 80),
      middleNameEn: s(p.middleNameEn, 80),
      lastNameEn: s(p.lastNameEn, 80),
      fullNameNe: s(p.fullNameNe, 150),
      dobBs: s(p.dobBs, 30),
      dobAd: s(p.dobAd, 30),
      gender: s(p.gender, 30) || 'Male',
      maritalStatus: s(p.maritalStatus, 30) || 'Unmarried',
      nationality: s(p.nationality, 50) || 'Nepali',
      religion: s(p.religion, 50) || 'Hindu',
      motherTongue: s(p.motherTongue, 60) || 'Nepali',
      employmentStatus: s(p.employmentStatus, 60) || 'Unemployed',
      disabilityStatus: s(p.disabilityStatus, 60) || 'None',
      citizenshipNo: s(p.citizenshipNo, 60),
      citizenshipIssuedDistrict: s(p.citizenshipIssuedDistrict, 80),
      citizenshipIssuedDate: s(p.citizenshipIssuedDate, 30),
      nationalIdNo: s(p.nationalIdNo, 60),
      passportNo: s(p.passportNo, 60),
      drivingLicenseNo: s(p.drivingLicenseNo, 60),
      panNo: s(p.panNo, 40),
      alternatePhone: s(p.alternatePhone, 40),
    },
    family: {
      fatherNameEn: s(f.fatherNameEn, 120),
      fatherNameNe: s(f.fatherNameNe, 120),
      fatherOccupation: s(f.fatherOccupation, 100),
      fatherCitizenshipNo: s(f.fatherCitizenshipNo, 60),
      motherNameEn: s(f.motherNameEn, 120),
      motherNameNe: s(f.motherNameNe, 120),
      motherOccupation: s(f.motherOccupation, 100),
      grandfatherNameEn: s(f.grandfatherNameEn, 120),
      grandfatherNameNe: s(f.grandfatherNameNe, 120),
      grandmotherNameEn: s(f.grandmotherNameEn, 120),
      spouseNameEn: s(f.spouseNameEn, 120),
      spouseNameNe: s(f.spouseNameNe, 120),
      spouseCitizenshipNo: s(f.spouseCitizenshipNo, 60),
      emergencyContactName: s(f.emergencyContactName, 120),
      emergencyContactRelation: s(f.emergencyContactRelation, 60),
      emergencyContactPhone: s(f.emergencyContactPhone, 40),
    },
    address: {
      permProvinceId: s(a.permProvinceId, 20),
      permDistrictId: s(a.permDistrictId, 20),
      permMunicipality: s(a.permMunicipality, 120),
      permWardNo: s(a.permWardNo, 10),
      permTole: s(a.permTole, 120),
      permHouseNo: s(a.permHouseNo, 40),
      sameAsPermanent: b(a.sameAsPermanent, true),
      tempProvinceId: s(a.tempProvinceId, 20),
      tempDistrictId: s(a.tempDistrictId, 20),
      tempMunicipality: s(a.tempMunicipality, 120),
      tempWardNo: s(a.tempWardNo, 10),
      tempTole: s(a.tempTole, 120),
      tempHouseNo: s(a.tempHouseNo, 40),
    },
    academic: Array.isArray(obj.academic)
      ? obj.academic.slice(0, 15).map((r: Record<string, unknown>, idx) => ({
          id: s(r?.id, 40) || `acad-${idx + 1}`,
          level: s(r?.level, 80),
          boardOrUniversity: s(r?.boardOrUniversity, 150),
          institutionName: s(r?.institutionName, 150),
          faculty: s(r?.faculty, 100),
          majorSubject: s(r?.majorSubject, 120),
          divisionOrGpa: s(r?.divisionOrGpa, 50),
          passedYear: s(r?.passedYear, 30),
          educationType: s(r?.educationType, 50),
        }))
      : [],
    trainings: Array.isArray(obj.trainings)
      ? obj.trainings.slice(0, 15).map((r: Record<string, unknown>, idx) => ({
          id: s(r?.id, 40) || `trn-${idx + 1}`,
          trainingName: s(r?.trainingName, 150),
          instituteName: s(r?.instituteName, 150),
          duration: s(r?.duration, 60),
          completionDate: s(r?.completionDate, 40),
          gradeOrPercent: s(r?.gradeOrPercent, 40),
        }))
      : [],
    experiences: Array.isArray(obj.experiences)
      ? obj.experiences.slice(0, 15).map((r: Record<string, unknown>, idx) => ({
          id: s(r?.id, 40) || `exp-${idx + 1}`,
          organizationName: s(r?.organizationName, 150),
          postTitle: s(r?.postTitle, 120),
          serviceSector: s(r?.serviceSector, 60),
          fromDate: s(r?.fromDate, 40),
          toDate: s(r?.toDate, 40),
          isCurrent: b(r?.isCurrent, false),
          remarks: s(r?.remarks, 300),
        }))
      : [],
    councils: Array.isArray(obj.councils)
      ? obj.councils.slice(0, 10).map((r: Record<string, unknown>, idx) => ({
          id: s(r?.id, 40) || `cnc-${idx + 1}`,
          councilName: s(r?.councilName, 150),
          registrationNo: s(r?.registrationNo, 80),
          registrationDate: s(r?.registrationDate, 40),
          validityType: s(r?.validityType, 50),
        }))
      : [],
    inclusive: {
      openCategory: b(inc.openCategory, true),
      women: b(inc.women, false),
      adivasiJanajati: b(inc.adivasiJanajati, false),
      madhesi: b(inc.madhesi, false),
      dalit: b(inc.dalit, false),
      apanga: b(inc.apanga, false),
      backwardArea: b(inc.backwardArea, false),
      inclusiveCertAuthority: s(inc.inclusiveCertAuthority, 150),
      inclusiveCertNo: s(inc.inclusiveCertNo, 80),
    },
    customFields: cleanCustomFields,
  };
}
