export type OccupationType = '' | 'employee' | 'businessman' | 'student';

export interface OccupationDetails {
  // Employee fields
  position: string;
  officeName: string;
  officeAddress: string;
  employmentSector: string;
  // Student fields
  studentLevel: string;
  schoolOrCollegeName: string;
  schoolOrCollegeAddress: string;
  studentFaculty: string;
  studentYear: string;
  // Business / Businessman fields
  businessName: string;
  businessAddress: string;
  businessType: string;
  businessRole: string;
  businessRegNo: string;
  // Additional Personal Profile fields
  dobBs: string;
  maritalStatus: string;
  bloodGroup: string;
  nationality: string;
  alternatePhone: string;
}

export interface PrivacySettings {
  operatorVisibility: 'assigned_only' | 'private';
  autoFillServiceForms: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  marketingUpdates: boolean;
  retainDocumentHistory: boolean;
  consentUpdatedAt: string;
}

export const EMPTY_OCCUPATION_DETAILS: OccupationDetails = {
  position: '',
  officeName: '',
  officeAddress: '',
  employmentSector: 'Private Sector',
  studentLevel: "Bachelor's Degree",
  schoolOrCollegeName: '',
  schoolOrCollegeAddress: '',
  studentFaculty: '',
  studentYear: '',
  businessName: '',
  businessAddress: '',
  businessType: 'Retail / Wholesale Trade',
  businessRole: 'Proprietor / Owner',
  businessRegNo: '',
  dobBs: '',
  maritalStatus: '',
  bloodGroup: '',
  nationality: 'Nepali',
  alternatePhone: '',
};

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  operatorVisibility: 'assigned_only',
  autoFillServiceForms: true,
  emailNotifications: true,
  smsNotifications: true,
  marketingUpdates: false,
  retainDocumentHistory: true,
  consentUpdatedAt: '',
};

export const EMPLOYMENT_SECTORS = [
  'Government / Civil Service',
  'Semi-Government / Public Corporation',
  'Private Sector',
  'Banking & Finance',
  'NGO / INGO / Development',
  'Education / Teaching',
  'Healthcare / Medical',
  'IT & Technology',
  'Self-Employed / Freelance',
];

export const STUDENT_LEVELS = [
  'School Level (Class 1–10 / SEE)',
  '+2 / Higher Secondary / PCL',
  'Diploma / CTEVT Technical',
  "Bachelor's Degree",
  "Master's Degree",
  'M.Phil / Ph.D.',
  'Competitive Exam / Lok Sewa Preparation',
  'Language / Vocational Training',
];

export const BUSINESS_TYPES = [
  'Retail / Wholesale Trade',
  'IT, Software & Digital Services',
  'Agriculture, Livestock & Agro-Processing',
  'Manufacturing & Production',
  'Hospitality, Hotel & Tourism',
  'Construction, Engineering & Real Estate',
  'Consultancy & Professional Services',
  'Import / Export & Logistics',
  'Healthcare, Clinic & Pharmacy',
  'Education, Training & Institute',
  'E-commerce & Online Store',
  'Other Business / Enterprise',
];

export const BUSINESS_ROLES = [
  'Proprietor / Owner',
  'Co-Founder / Partner',
  'Managing Director / CEO',
  'Authorized Representative',
];

export const MARITAL_STATUSES = [
  'Unmarried',
  'Married',
  'Divorced',
  'Widowed',
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const cleanStr = (v: unknown, max = 160): string =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

export function sanitizeOccupationType(val: unknown): OccupationType {
  if (val === 'employee' || val === 'businessman' || val === 'student') {
    return val;
  }
  return '';
}

export function parseOccupationDetails(raw: unknown): OccupationDetails {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') obj = parsed as Record<string, unknown>;
    } catch {
      obj = {};
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>;
  }

  return {
    position: cleanStr(obj.position, 120),
    officeName: cleanStr(obj.officeName, 160),
    officeAddress: cleanStr(obj.officeAddress, 240),
    employmentSector: cleanStr(obj.employmentSector, 100) || EMPTY_OCCUPATION_DETAILS.employmentSector,
    studentLevel: cleanStr(obj.studentLevel, 100) || EMPTY_OCCUPATION_DETAILS.studentLevel,
    schoolOrCollegeName: cleanStr(obj.schoolOrCollegeName, 180),
    schoolOrCollegeAddress: cleanStr(obj.schoolOrCollegeAddress, 240),
    studentFaculty: cleanStr(obj.studentFaculty, 120),
    studentYear: cleanStr(obj.studentYear, 60),
    businessName: cleanStr(obj.businessName, 180),
    businessAddress: cleanStr(obj.businessAddress, 240),
    businessType: cleanStr(obj.businessType, 120) || EMPTY_OCCUPATION_DETAILS.businessType,
    businessRole: cleanStr(obj.businessRole, 100) || EMPTY_OCCUPATION_DETAILS.businessRole,
    businessRegNo: cleanStr(obj.businessRegNo, 80),
    dobBs: cleanStr(obj.dobBs, 30),
    maritalStatus: cleanStr(obj.maritalStatus, 40),
    bloodGroup: cleanStr(obj.bloodGroup, 10),
    nationality: cleanStr(obj.nationality, 60) || 'Nepali',
    alternatePhone: cleanStr(obj.alternatePhone, 40),
  };
}

export function parsePrivacySettings(raw: unknown): PrivacySettings {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') obj = parsed as Record<string, unknown>;
    } catch {
      obj = {};
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>;
  }

  return {
    operatorVisibility: obj.operatorVisibility === 'private' ? 'private' : 'assigned_only',
    autoFillServiceForms:
      typeof obj.autoFillServiceForms === 'boolean'
        ? obj.autoFillServiceForms
        : DEFAULT_PRIVACY_SETTINGS.autoFillServiceForms,
    emailNotifications:
      typeof obj.emailNotifications === 'boolean'
        ? obj.emailNotifications
        : DEFAULT_PRIVACY_SETTINGS.emailNotifications,
    smsNotifications:
      typeof obj.smsNotifications === 'boolean'
        ? obj.smsNotifications
        : DEFAULT_PRIVACY_SETTINGS.smsNotifications,
    marketingUpdates:
      typeof obj.marketingUpdates === 'boolean'
        ? obj.marketingUpdates
        : DEFAULT_PRIVACY_SETTINGS.marketingUpdates,
    retainDocumentHistory:
      typeof obj.retainDocumentHistory === 'boolean'
        ? obj.retainDocumentHistory
        : DEFAULT_PRIVACY_SETTINGS.retainDocumentHistory,
    consentUpdatedAt: cleanStr(obj.consentUpdatedAt, 50),
  };
}
