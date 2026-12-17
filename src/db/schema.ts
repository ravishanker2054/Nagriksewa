import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').default('').notNull(),
  phone: text('phone').default('').notNull(),
  gender: text('gender').default('').notNull(),
  address: text('address').default('').notNull(),
  dateOfBirth: text('date_of_birth').default('').notNull(),
  dobBs: text('dob_bs').default('').notNull(),
  accountDetailsCompleted: boolean('account_details_completed').default(false).notNull(),
  occupationType: text('occupation_type').default('').notNull(),
  occupationDetailsJson: text('occupation_details_json').default('{}').notNull(),
  privacySettingsJson: text('privacy_settings_json').default('{}').notNull(),
  passwordHash: text('password_hash').default('').notNull(),
  headline: text('headline').default('').notNull(),
  bio: text('bio').default('').notNull(),
  expertise: text('expertise').default('').notNull(),
  isMentor: boolean('is_mentor').default(true).notNull(),
  officeName: text('office_name').default('').notNull(),
  officeAddress: text('office_address').default('').notNull(),
  partnerPosition: text('partner_position').default('').notNull(),
  clientsFound: integer('clients_found').default(0).notNull(),
  commissionFeeNpr: integer('commission_fee_npr').default(0).notNull(),
  workDoneCount: integer('work_done_count').default(0).notNull(),
  isPartnerFeatured: boolean('is_partner_featured').default(false).notNull(),
  avatarUrl: text('avatar_url').default('').notNull(),
  provinceId: integer('province_id'),
  districtId: integer('district_id'),
  municipalityId: integer('municipality_id'),
  preferredLanguage: text('preferred_language').default('en').notNull(),
  role: text('role').default('customer').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  pscProfileJson: text('psc_profile_json').default('{}').notNull(),
  deletionRequestedAt: timestamp('deletion_requested_at'),
  authProvider: text('auth_provider').default('google').notNull(),
  loginCount: integer('login_count').default(1).notNull(),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  permissionsJson: text('permissions_json').default('[]').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userRoles = pgTable('user_roles', {
  id: serial('id').primaryKey(),
  profileId: integer('profile_id')
    .references(() => profiles.id)
    .notNull(),
  roleId: integer('role_id')
    .references(() => roles.id)
    .notNull(),
  assignedByUid: text('assigned_by_uid'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const provinces = pgTable('provinces', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  capitalEn: text('capital_en').notNull(),
  capitalNe: text('capital_ne').notNull(),
  districtCount: integer('district_count').default(0).notNull(),
});

export const districts = pgTable('districts', {
  id: serial('id').primaryKey(),
  provinceId: integer('province_id')
    .references(() => provinces.id)
    .notNull(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  headquartersEn: text('headquarters_en').notNull(),
  headquartersNe: text('headquarters_ne').notNull(),
});

export const municipalities = pgTable('municipalities', {
  id: serial('id').primaryKey(),
  districtId: integer('district_id')
    .references(() => districts.id)
    .notNull(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  type: text('type').notNull(),
  wardCount: integer('ward_count').default(1).notNull(),
});

export const wards = pgTable('wards', {
  id: serial('id').primaryKey(),
  municipalityId: integer('municipality_id')
    .references(() => municipalities.id)
    .notNull(),
  wardNumber: integer('ward_number').notNull(),
  officeAddressEn: text('office_address_en').default('').notNull(),
  officeAddressNe: text('office_address_ne').default('').notNull(),
});

export const offices = pgTable('offices', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  officeType: text('office_type').notNull(),
  provinceId: integer('province_id').references(() => provinces.id),
  districtId: integer('district_id').references(() => districts.id),
  municipalityId: integer('municipality_id').references(() => municipalities.id),
  wardNumber: integer('ward_number'),
  addressEn: text('address_en').notNull(),
  addressNe: text('address_ne').notNull(),
  phone: text('phone').default('').notNull(),
  email: text('email').default('').notNull(),
  website: text('website').default('').notNull(),
  openingHoursEn: text('opening_hours_en').default('Pending verification').notNull(),
  openingHoursNe: text('opening_hours_ne').default('प्रमाणीकरण बाँकी').notNull(),
  servicesOfferedEn: text('services_offered_en').default('').notNull(),
  servicesOfferedNe: text('services_offered_ne').default('').notNull(),
  verificationStatus: text('verification_status').default('pending_verification').notNull(),
  isSample: boolean('is_sample').default(false).notNull(),
  lastVerifiedAt: text('last_verified_at').default('2026-12-01').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const officeContacts = pgTable('office_contacts', {
  id: serial('id').primaryKey(),
  officeId: integer('office_id')
    .references(() => offices.id)
    .notNull(),
  label: text('label').notNull(),
  phone: text('phone').default('').notNull(),
  email: text('email').default('').notNull(),
});

export const serviceCategories = pgTable('service_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionNe: text('description_ne').notNull(),
  section: text('section').default('government').notNull(),
  icon: text('icon').default('FileText').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categoryId: integer('category_id')
    .references(() => serviceCategories.id)
    .notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en').notNull(),
  summaryNe: text('summary_ne').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionNe: text('description_ne').notNull(),
  authorityEn: text('authority_en').notNull(),
  authorityNe: text('authority_ne').notNull(),
  eligibilityEn: text('eligibility_en').notNull(),
  eligibilityNe: text('eligibility_ne').notNull(),
  stepsJson: text('steps_json').default('[]').notNull(),
  faqJson: text('faq_json').default('[]').notNull(),
  officialUrl: text('official_url').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  youtubeUrl: text('youtube_url').default('').notNull(),
  govFeeEn: text('gov_fee_en').default('Pending verification').notNull(),
  govFeeNe: text('gov_fee_ne').default('प्रमाणीकरण बाँकी').notNull(),
  assistanceFeeNpr: integer('assistance_fee_npr').default(0).notNull(),
  processingTimeEn: text('processing_time_en').default('Pending verification').notNull(),
  processingTimeNe: text('processing_time_ne').default('प्रमाणीकरण बाँकी').notNull(),
  contactInfo: text('contact_info').default('').notNull(),
  verificationStatus: text('verification_status').default('pending_verification').notNull(),
  lastVerifiedDate: text('last_verified_date').default('2026-12-01').notNull(),
  isPopular: boolean('is_popular').default(false).notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const serviceRequirements = pgTable('service_requirements', {
  id: serial('id').primaryKey(),
  serviceId: integer('service_id')
    .references(() => services.id)
    .notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  isMandatory: boolean('is_mandatory').default(true).notNull(),
  notesEn: text('notes_en').default('').notNull(),
  notesNe: text('notes_ne').default('').notNull(),
});

export const serviceSources = pgTable('service_sources', {
  id: serial('id').primaryKey(),
  serviceId: integer('service_id')
    .references(() => services.id)
    .notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  checkedAt: text('checked_at').default('2026-12-01').notNull(),
});

export const institutions = pgTable('institutions', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  sector: text('sector').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionNe: text('description_ne').notNull(),
  provinceId: integer('province_id').references(() => provinces.id),
  districtId: integer('district_id').references(() => districts.id),
  municipalityId: integer('municipality_id').references(() => municipalities.id),
  addressEn: text('address_en').notNull(),
  addressNe: text('address_ne').notNull(),
  website: text('website').default('').notNull(),
  contactPhone: text('contact_phone').default('').notNull(),
  contactEmail: text('contact_email').default('').notNull(),
  availableServicesEn: text('available_services_en').default('').notNull(),
  availableServicesNe: text('available_services_ne').default('').notNull(),
  applicationUrl: text('application_url').default('').notNull(),
  openingHours: text('opening_hours').default('Pending verification').notNull(),
  verificationStatus: text('verification_status').default('pending_verification').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vacancies = pgTable('vacancies', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  organizationEn: text('organization_en').notNull(),
  organizationNe: text('organization_ne').notNull(),
  category: text('category').notNull(),
  employmentType: text('employment_type').default('Full Time').notNull(),
  experienceLevel: text('experience_level').default('').notNull(),
  openingsCount: integer('openings_count').default(1).notNull(),
  qualificationEn: text('qualification_en').notNull(),
  qualificationNe: text('qualification_ne').notNull(),
  locationEn: text('location_en').notNull(),
  locationNe: text('location_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  salary: text('salary').default('Not disclosed by employer').notNull(),
  deadline: text('deadline').notNull(),
  publishedDate: text('published_date').notNull(),
  officialNoticeUrl: text('official_notice_url').default('').notNull(),
  applicationUrl: text('application_url').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  contactEmail: text('contact_email').default('').notNull(),
  contactPhone: text('contact_phone').default('').notNull(),
  postedByUid: text('posted_by_uid').default('').notNull(),
  postedByName: text('posted_by_name').default('NagrikSewa Admin').notNull(),
  postedByRole: text('posted_by_role').default('admin').notNull(),
  verificationStatus: text('verification_status').default('pending_verification').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  isFeaturedOnHome: boolean('is_featured_on_home').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const jobApplications = pgTable('job_applications', {
  id: serial('id').primaryKey(),
  applicationNo: text('application_no').notNull().unique(),
  vacancyId: integer('vacancy_id')
    .references(() => vacancies.id, { onDelete: 'cascade' })
    .notNull(),
  vacancySlug: text('vacancy_slug').notNull(),
  jobTitle: text('job_title').notNull(),
  organizationName: text('organization_name').notNull(),
  applicantUid: text('applicant_uid').default('').notNull(),
  applicantName: text('applicant_name').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  applicantPhone: text('applicant_phone').notNull(),
  location: text('location').default('').notNull(),
  highestQualification: text('highest_qualification').default('').notNull(),
  experienceSummary: text('experience_summary').default('').notNull(),
  expectedSalary: text('expected_salary').default('').notNull(),
  coverLetter: text('cover_letter').default('').notNull(),
  portfolioUrl: text('portfolio_url').default('').notNull(),
  resumeStorageKey: text('resume_storage_key').default('').notNull(),
  resumeFileName: text('resume_file_name').default('').notNull(),
  status: text('status').default('submitted').notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const news = pgTable('news', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en').notNull(),
  summaryNe: text('summary_ne').notNull(),
  bodyEn: text('body_en').notNull(),
  bodyNe: text('body_ne').notNull(),
  category: text('category').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  publishedDate: text('published_date').notNull(),
  nepaliDate: text('nepali_date').default('').notNull(),
  verificationStatus: text('verification_status').default('pending_verification').notNull(),
  isHighlight: boolean('is_highlight').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityPosts = pgTable('community_posts', {
  id: serial('id').primaryKey(),
  authorUid: text('author_uid').notNull(),
  postType: text('post_type').default('guide').notNull(),
  title: text('title').default('').notNull(),
  content: text('content').notNull(),
  topic: text('topic').default('General').notNull(),
  location: text('location').default('').notNull(),
  audience: text('audience').default('public').notNull(),
  sharedNoticeId: integer('shared_notice_id'),
  batchGroupId: integer('batch_group_id'),
  imageUrl: text('image_url').default('').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  isPinned: boolean('is_pinned').default(false).notNull(),
  isHidden: boolean('is_hidden').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const postComments = pgTable('post_comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  authorUid: text('author_uid').notNull(),
  content: text('content').notNull(),
  isMentorReply: boolean('is_mentor_reply').default(true).notNull(),
  isHidden: boolean('is_hidden').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postLikes = pgTable('post_likes', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postSaves = pgTable('post_saves', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postReports = pgTable('post_reports', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  reporterUid: text('reporter_uid').notNull(),
  reason: text('reason').default('misleading').notNull(),
  details: text('details').default('').notNull(),
  status: text('status').default('pending').notNull(),
  adminNote: text('admin_note').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userFollows = pgTable('user_follows', {
  id: serial('id').primaryKey(),
  followerUid: text('follower_uid').notNull(),
  followingUid: text('following_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const friendRequests = pgTable('friend_requests', {
  id: serial('id').primaryKey(),
  senderUid: text('sender_uid').notNull(),
  receiverUid: text('receiver_uid').notNull(),
  status: text('status').default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessFollowers = pgTable('business_followers', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => localBusinesses.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const batchGroups = pgTable('batch_groups', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  batchYear: text('batch_year').default('').notNull(),
  organizationOrSchool: text('organization_or_school').default('').notNull(),
  category: text('category').default('Batch & Society').notNull(),
  address: text('address').default('').notNull(),
  description: text('description').default('').notNull(),
  creatorUid: text('creator_uid').notNull(),
  privacy: text('privacy').default('public').notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const batchGroupMembers = pgTable('batch_group_members', {
  id: serial('id').primaryKey(),
  groupId: integer('group_id')
    .references(() => batchGroups.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  role: text('role').default('member').notNull(),
  addedByUid: text('added_by_uid').default('').notNull(),
  status: text('status').default('active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const serviceRequests = pgTable('service_requests', {
  id: serial('id').primaryKey(),
  referenceNo: text('reference_no').notNull().unique(),
  userId: integer('user_id').references(() => profiles.id),
  userUid: text('user_uid').default('').notNull(),
  serviceId: integer('service_id').references(() => services.id),
  serviceType: text('service_type').notNull(),
  serviceTitle: text('service_title').notNull(),
  applicantName: text('applicant_name').notNull(),
  applicantPhone: text('applicant_phone').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  provinceId: integer('province_id'),
  districtId: integer('district_id'),
  description: text('description').notNull(),
  status: text('status').default('submitted').notNull(),
  assignedOperatorUid: text('assigned_operator_uid').default('').notNull(),
  assistanceFeeNpr: integer('assistance_fee_npr').default(0).notNull(),
  paymentStatus: text('payment_status').default('unpaid').notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  applicantDetailsJson: text('applicant_details_json').default('{}').notNull(),
  consentGiven: boolean('consent_given').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const assistanceTypes = pgTable('assistance_types', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  defaultFeeNpr: integer('default_fee_npr').default(200).notNull(),
  collectApplicantDetails: boolean('collect_applicant_details').default(true).notNull(),
  enabledSectionsJson: text('enabled_sections_json')
    .default('["personal","family","address","academic","experience","inclusive"]')
    .notNull(),
  customFieldsJson: text('custom_fields_json').default('[]').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .references(() => serviceRequests.id)
    .notNull(),
  userUid: text('user_uid').notNull(),
  serviceSlug: text('service_slug').notNull(),
  checklistStateJson: text('checklist_state_json').default('{}').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const applicationDocuments = pgTable('application_documents', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .references(() => serviceRequests.id)
    .notNull(),
  userUid: text('user_uid').default('').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  storageKey: text('storage_key').notNull(),
  documentKind: text('document_kind').default('customer_upload').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

export const citizenDocuments = pgTable('citizen_documents', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  categoryCode: text('category_code').notNull(),
  title: text('title').notNull(),
  documentNumber: text('document_number').default('').notNull(),
  issuedDate: text('issued_date').default('').notNull(),
  expiryDate: text('expiry_date').default('').notNull(),
  issuingAuthority: text('issuing_authority').default('').notNull(),
  side: text('side').default('Full / Single').notNull(),
  notes: text('notes').default('').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  storageKey: text('storage_key').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  referenceNo: text('reference_no').notNull().unique(),
  userUid: text('user_uid').default('').notNull(),
  category: text('category').notNull(),
  provinceId: integer('province_id'),
  districtId: integer('district_id'),
  municipalityId: integer('municipality_id'),
  wardNumber: integer('ward_number'),
  institutionOrOffice: text('institution_or_office').default('').notNull(),
  description: text('description').notNull(),
  incidentDate: text('incident_date').notNull(),
  isAnonymous: boolean('is_anonymous').default(false).notNull(),
  contactPreference: text('contact_preference').default('email').notNull(),
  contactValue: text('contact_value').default('').notNull(),
  privacyConsent: boolean('privacy_consent').default(true).notNull(),
  status: text('status').default('submitted').notNull(),
  adminResponse: text('admin_response').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reportAttachments = pgTable('report_attachments', {
  id: serial('id').primaryKey(),
  reportId: integer('report_id')
    .references(() => reports.id)
    .notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  storageKey: text('storage_key').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .references(() => serviceRequests.id)
    .notNull(),
  userUid: text('user_uid').default('').notNull(),
  provider: text('provider').notNull(),
  amountNpr: integer('amount_npr').notNull(),
  transactionRef: text('transaction_ref').notNull(),
  status: text('status').default('pending_merchant_config').notNull(),
  receiptNo: text('receipt_no').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  messageEn: text('message_en').notNull(),
  messageNe: text('message_ne').notNull(),
  type: text('type').default('system').notNull(),
  isRead: boolean('is_read').default(false).notNull(),
  linkUrl: text('link_url').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').default('').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  ticketType: text('ticket_type').default('contact').notNull(),
  status: text('status').default('open').notNull(),
  adminReply: text('admin_reply').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const verificationRecords = pgTable('verification_records', {
  id: serial('id').primaryKey(),
  entityType: text('entity_type').notNull(),
  entityId: integer('entity_id').notNull(),
  status: text('status').notNull(),
  verifiedByUid: text('verified_by_uid').default('').notNull(),
  sourceUrl: text('source_url').default('').notNull(),
  notes: text('notes').default('').notNull(),
  verifiedAt: timestamp('verified_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').default('').notNull(),
  actorEmail: text('actor_email').default('').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').default('').notNull(),
  details: text('details').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const consentRecords = pgTable('consent_records', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  referenceNo: text('reference_no').default('').notNull(),
  consentType: text('consent_type').notNull(),
  consentVersion: text('consent_version').default('v1.0').notNull(),
  accepted: boolean('accepted').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  brandNameEn: text('brand_name_en').default('NagrikSewa').notNull(),
  brandNameNe: text('brand_name_ne').default('नागरिक सेवा').notNull(),
  domainName: text('domain_name').default('NagrikSewa.com').notNull(),
  taglineEn: text('tagline_en').default('Your Trusted Digital Service Partner.').notNull(),
  taglineNe: text('tagline_ne').default('हरेक नागरिकको डिजिटल साथी।').notNull(),
  phone: text('phone').default('+977-01-5970000').notNull(),
  phoneLabelEn: text('phone_label_en').default('Help Desk').notNull(),
  email: text('email').default('support@nagriksewa.com').notNull(),
  workingHoursEn: text('working_hours_en').default('Sun–Fri, 09:30–17:30 NPT').notNull(),
  workingHoursNe: text('working_hours_ne').default('आइत–शुक्र, बिहान ९:३०–साँझ ५:३०').notNull(),
  officeAddressEn: text('office_address_en').default('Kathmandu, Nepal').notNull(),
  officeAddressNe: text('office_address_ne').default('काठमाडौं, नेपाल').notNull(),
  headerTopBarBgColor: text('header_top_bar_bg_color').default('#102A43').notNull(),
  headerBgColor: text('header_bg_color').default('#FFFFFF').notNull(),
  headerTextColor: text('header_text_color').default('#102A43').notNull(),
  footerBgColor: text('footer_bg_color').default('#102A43').notNull(),
  footerBottomBgColor: text('footer_bottom_bg_color').default('#0B1E30').notNull(),
  footerTextColor: text('footer_text_color').default('#FFFFFF').notNull(),
  logoBgColor: text('logo_bg_color').default('#102A43').notNull(),
  logoAccentColor: text('logo_accent_color').default('#159447').notNull(),
  logoHighlightColor: text('logo_highlight_color').default('#2385D1').notNull(),
  primaryColor: text('primary_color').default('#159447').notNull(),
  secondaryColor: text('secondary_color').default('#102A43').notNull(),
  heroHeadlineEn: text('hero_headline_en').default('All Essential Services, One Digital Platform.').notNull(),
  heroHeadlineNe: text('hero_headline_ne').default('सम्पूर्ण सेवाहरू, एउटै डिजिटल प्लेटफर्ममा।').notNull(),
  heroSubheadlineEn: text('hero_subheadline_en')
    .default(
      'Find government and private services, understand application procedures, prepare documents and access reliable service information across Nepal.'
    )
    .notNull(),
  heroSubheadlineNe: text('hero_subheadline_ne')
    .default(
      'नेपालभरका सरकारी तथा निजी सेवाहरू खोज्नुहोस्, आवेदन प्रक्रिया बुझ्नुहोस्, कागजात तयार गर्नुहोस् र विश्वसनीय जानकारी प्राप्त गर्नुहोस्।'
    )
    .notNull(),
  disclaimerBannerEn: text('disclaimer_banner_en')
    .default(
      'NagrikSewa.com is a private, independent digital citizen service assistance and information platform. It is NOT an official website of the Government of Nepal and never issues official certificates or approvals.'
    )
    .notNull(),
  disclaimerBannerNe: text('disclaimer_banner_ne')
    .default(
      'NagrikSewa.com एक स्वतन्त्र निजी डिजिटल नागरिक सेवा सहायता तथा सूचना प्लेटफर्म हो। यो नेपाल सरकारको आधिकारिक वेबसाइट होइन र आधिकारिक प्रमाणपत्र जारी गर्दैन।'
    )
    .notNull(),
  aboutSummaryEn: text('about_summary_en')
    .default(
      'NagrikSewa.com is a private, independent digital citizen assistance and public information platform built for Nepal. Our mission is to make verified public and private service procedures, office directories across all 7 provinces and 77 districts, and transparent document preparation support accessible to every citizen in both Nepali and English.'
    )
    .notNull(),
  aboutSummaryNe: text('about_summary_ne')
    .default(
      'NagrikSewa.com नेपालका नागरिकहरूका लागि निर्मित एक स्वतन्त्र, निजी डिजिटल सेवा सहायता तथा सार्वजनिक सूचना प्लेटफर्म हो। ७ प्रदेश र ७७ जिल्लाका सेवा प्रक्रिया, कार्यालय विवरण तथा कागजात तयारी सहायता नेपाली र अंग्रेजी दुवै भाषामा सहज उपलब्ध गराउनु हाम्रो उद्देश्य हो।'
    )
    .notNull(),
  footerDescriptionEn: text('footer_description_en')
    .default(
      'Nationwide bilingual citizen guidance, office directory, document preparation, and public reporting.'
    )
    .notNull(),
  footerDescriptionNe: text('footer_description_ne')
    .default(
      'देशव्यापी द्विभाषिक नागरिक मार्गदर्शन, कार्यालय निर्देशिका, कागजात तयारी तथा सार्वजनिक रिपोर्टिङ।'
    )
    .notNull(),
  defaultYoutubeUrl: text('default_youtube_url').default('https://www.youtube.com/@nagriksewaonline').notNull(),
  youtubeButtonLabelEn: text('youtube_button_label_en').default('Watch Video Guide').notNull(),
  youtubeButtonLabelNe: text('youtube_button_label_ne').default('भिडियो गाइड हेर्नुहोस्').notNull(),
  socialLinksJson: text('social_links_json').default('').notNull(),
  facebookBotEnabled: boolean('facebook_bot_enabled').default(true).notNull(),
  facebookBotPageUrl: text('facebook_bot_page_url')
    .default('https://www.facebook.com/SarlahiMalangwa')
    .notNull(),
  facebookBotLastSyncedAt: text('facebook_bot_last_synced_at').default('').notNull(),
  permissionsJson: text('permissions_json')
    .default(
      '{"admin":{"editSiteSettings":true,"manageServices":true,"manageOffices":true,"manageContent":true,"manageRequests":true,"manageUsers":true,"manageAssistanceTypes":true,"manageCommunity":true,"manageDatabase":true},"content_editor":{"editSiteSettings":true,"manageServices":true,"manageOffices":true,"manageContent":true,"manageRequests":true,"manageUsers":false,"manageAssistanceTypes":true,"manageCommunity":true,"manageDatabase":false},"service_operator":{"editSiteSettings":false,"manageServices":true,"manageOffices":true,"manageContent":true,"manageRequests":true,"manageUsers":false,"manageAssistanceTypes":true,"manageCommunity":true,"manageDatabase":false}}'
    )
    .notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const communityTopics = pgTable('community_topics', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bookingOfferings = pgTable('booking_offerings', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  division: text('division').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en').default('').notNull(),
  summaryNe: text('summary_ne').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  priceLabelEn: text('price_label_en').default('').notNull(),
  priceLabelNe: text('price_label_ne').default('').notNull(),
  baseFeeNpr: integer('base_fee_npr').default(0).notNull(),
  imageUrl: text('image_url').default('').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  esewaCode: text('esewa_code').default('').notNull(),
  highlightsJson: text('highlights_json').default('[]').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isFeaturedOnHome: boolean('is_featured_on_home').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bookingOrders = pgTable('booking_orders', {
  id: serial('id').primaryKey(),
  referenceNo: text('reference_no').notNull().unique(),
  userUid: text('user_uid').default('').notNull(),
  division: text('division').notNull(),
  offeringSlug: text('offering_slug').default('').notNull(),
  serviceTitle: text('service_title').notNull(),
  applicantName: text('applicant_name').notNull(),
  applicantPhone: text('applicant_phone').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  amountNpr: integer('amount_npr').default(0).notNull(),
  paymentProvider: text('payment_provider').default('esewa').notNull(),
  paymentStatus: text('payment_status').default('unpaid').notNull(),
  esewaRef: text('esewa_ref').default('').notNull(),
  status: text('status').default('submitted').notNull(),
  formPayloadJson: text('form_payload_json').default('{}').notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shopCategories = pgTable('shop_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  accentColor: text('accent_color').default('#159447').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const shopProducts = pgTable('shop_products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categorySlug: text('category_slug').notNull(),
  sku: text('sku').default('').notNull(),
  brand: text('brand').default('').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en').default('').notNull(),
  summaryNe: text('summary_ne').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  priceNpr: integer('price_npr').default(0).notNull(),
  originalPriceNpr: integer('original_price_npr').default(0).notNull(),
  stockQty: integer('stock_qty').default(25).notNull(),
  imageUrl: text('image_url').default('').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  sourceRefUrl: text('source_ref_url').default('').notNull(),
  variantsJson: text('variants_json').default('[]').notNull(),
  highlightsJson: text('highlights_json').default('[]').notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  showOnHome: boolean('show_on_home').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shopOrders = pgTable('shop_orders', {
  id: serial('id').primaryKey(),
  orderNo: text('order_no').notNull().unique(),
  userUid: text('user_uid').default('').notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').notNull(),
  province: text('province').default('').notNull(),
  district: text('district').default('').notNull(),
  shippingAddress: text('shipping_address').notNull(),
  itemsJson: text('items_json').default('[]').notNull(),
  subtotalNpr: integer('subtotal_npr').default(0).notNull(),
  deliveryFeeNpr: integer('delivery_fee_npr').default(0).notNull(),
  totalNpr: integer('total_npr').default(0).notNull(),
  paymentMethod: text('payment_method').default('cod').notNull(),
  paymentStatus: text('payment_status').default('unpaid').notNull(),
  paymentRef: text('payment_ref').default('').notNull(),
  orderStatus: text('order_status').default('placed').notNull(),
  customerNote: text('customer_note').default('').notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const courseCategories = pgTable('course_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  accentColor: text('accent_color').default('#159447').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categorySlug: text('category_slug').notNull(),
  code: text('code').default('').notNull(),
  instructorName: text('instructor_name').default('').notNull(),
  levelLabel: text('level_label').default('All Levels').notNull(),
  durationLabel: text('duration_label').default('12 Weeks').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en').default('').notNull(),
  summaryNe: text('summary_ne').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  priceNpr: integer('price_npr').default(0).notNull(),
  originalPriceNpr: integer('original_price_npr').default(0).notNull(),
  imageUrl: text('image_url').default('').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  pdfUrl: text('pdf_url').default('').notNull(),
  subjectsJson: text('subjects_json').default('[]').notNull(),
  highlightsJson: text('highlights_json').default('[]').notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  showOnHome: boolean('show_on_home').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const courseEnrollments = pgTable('course_enrollments', {
  id: serial('id').primaryKey(),
  enrollmentNo: text('enrollment_no').notNull().unique(),
  userUid: text('user_uid').default('').notNull(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  courseSlug: text('course_slug').notNull(),
  courseTitle: text('course_title').notNull(),
  studentName: text('student_name').notNull(),
  studentPhone: text('student_phone').notNull(),
  studentEmail: text('student_email').notNull(),
  amountNpr: integer('amount_npr').default(0).notNull(),
  paymentMethod: text('payment_method').default('esewa').notNull(),
  paymentStatus: text('payment_status').default('unpaid').notNull(),
  paymentRef: text('payment_ref').default('').notNull(),
  enrollmentStatus: text('enrollment_status').default('pending').notNull(),
  studentNote: text('student_note').default('').notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const marqueeNotices = pgTable('marquee_notices', {
  id: serial('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  serviceCategory: text('service_category').default('general').notNull(),
  linkUrl: text('link_url').default('/').notNull(),
  highlightColor: text('highlight_color').default('#159447').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wecareFacilities = pgTable('wecare_facilities', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en').default('').notNull(),
  summaryNe: text('summary_ne').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  priceNpr: integer('price_npr').default(0).notNull(),
  originalPriceNpr: integer('original_price_npr').default(0).notNull(),
  turnaroundLabel: text('turnaround_label').default('').notNull(),
  hospitalOrPartner: text('hospital_or_partner').default('Wecare4love · FastMed Network').notNull(),
  locationLabel: text('location_label').default('Kathmandu & Nationwide Nepal').notNull(),
  contactPhone: text('contact_phone').default('+977-01-5970000').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  highlightsJson: text('highlights_json').default('[]').notNull(),
  isFeaturedOnHome: boolean('is_featured_on_home').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wecareDoctors = pgTable('wecare_doctors', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  fullName: text('full_name').notNull(),
  specialtyEn: text('specialty_en').notNull(),
  specialtyNe: text('specialty_ne').notNull(),
  qualification: text('qualification').default('MBBS, MD').notNull(),
  nmcNumber: text('nmc_number').default('').notNull(),
  hospitalName: text('hospital_name').default('').notNull(),
  experienceYears: integer('experience_years').default(5).notNull(),
  consultationFeeNpr: integer('consultation_fee_npr').default(600).notNull(),
  telemedicineAvailable: boolean('telemedicine_available').default(true).notNull(),
  opdAvailable: boolean('opd_available').default(true).notNull(),
  availableDays: text('available_days').default('Sun–Fri').notNull(),
  availableHours: text('available_hours').default('09:00 AM – 06:00 PM').notNull(),
  avatarUrl: text('avatar_url').default('').notNull(),
  bioEn: text('bio_en').default('').notNull(),
  bioNe: text('bio_ne').default('').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wecareBloodDonors = pgTable('wecare_blood_donors', {
  id: serial('id').primaryKey(),
  entryType: text('entry_type').default('donor').notNull(),
  fullNameOrBank: text('full_name_or_bank').notNull(),
  bloodGroup: text('blood_group').notNull(),
  province: text('province').default('Bagmati Province').notNull(),
  district: text('district').default('Kathmandu').notNull(),
  cityArea: text('city_area').default('').notNull(),
  phone: text('phone').notNull(),
  availabilityStatus: text('availability_status').default('available').notNull(),
  lastDonatedDate: text('last_donated_date').default('').notNull(),
  notes: text('notes').default('').notNull(),
  userUid: text('user_uid').default('').notNull(),
  isVerified: boolean('is_verified').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wecareAmbulances = pgTable('wecare_ambulances', {
  id: serial('id').primaryKey(),
  vehicleCode: text('vehicle_code').notNull().unique(),
  providerName: text('provider_name').notNull(),
  vehicleType: text('vehicle_type').default('ALS ICU Ambulance').notNull(),
  province: text('province').default('Bagmati Province').notNull(),
  district: text('district').default('Kathmandu').notNull(),
  baseHospital: text('base_hospital').default('').notNull(),
  driverPhone: text('driver_phone').notNull(),
  baseFeeNpr: integer('base_fee_npr').default(1500).notNull(),
  isAvailable24x7: boolean('is_available_24x7').default(true).notNull(),
  status: text('status').default('available').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wecareBookings = pgTable('wecare_bookings', {
  id: serial('id').primaryKey(),
  referenceNo: text('reference_no').notNull().unique(),
  userUid: text('user_uid').default('').notNull(),
  bookingType: text('booking_type').notNull(),
  targetId: integer('target_id'),
  title: text('title').notNull(),
  patientName: text('patient_name').notNull(),
  patientPhone: text('patient_phone').notNull(),
  patientEmail: text('patient_email').default('').notNull(),
  patientAge: text('patient_age').default('').notNull(),
  patientGender: text('patient_gender').default('').notNull(),
  bloodGroup: text('blood_group').default('').notNull(),
  preferredDate: text('preferred_date').default('').notNull(),
  preferredSlot: text('preferred_slot').default('').notNull(),
  addressOrPickup: text('address_or_pickup').default('').notNull(),
  symptomsOrNotes: text('symptoms_or_notes').default('').notNull(),
  prescriptionStorageKey: text('prescription_storage_key').default('').notNull(),
  prescriptionFileName: text('prescription_file_name').default('').notNull(),
  amountNpr: integer('amount_npr').default(0).notNull(),
  paymentMethod: text('payment_method').default('esewa').notNull(),
  paymentStatus: text('payment_status').default('unpaid').notNull(),
  paymentRef: text('payment_ref').default('').notNull(),
  status: text('status').default('pending').notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wecarePatientRecords = pgTable('wecare_patient_records', {
  id: serial('id').primaryKey(),
  recordNo: text('record_no').notNull().unique(),
  userUid: text('user_uid').default('').notNull(),
  patientEmail: text('patient_email').default('').notNull(),
  patientName: text('patient_name').notNull(),
  patientPhone: text('patient_phone').default('').notNull(),
  recordType: text('record_type').default('lab_report').notNull(),
  title: text('title').notNull(),
  doctorOrLabName: text('doctor_or_lab_name').default('').notNull(),
  visitDate: text('visit_date').default('').notNull(),
  bloodPressure: text('blood_pressure').default('').notNull(),
  bloodGroup: text('blood_group').default('').notNull(),
  diagnosisSummary: text('diagnosis_summary').default('').notNull(),
  medicationsOrNotes: text('medications_or_notes').default('').notNull(),
  fileStorageKey: text('file_storage_key').default('').notNull(),
  fileName: text('file_name').default('').notNull(),
  mimeType: text('mime_type').default('').notNull(),
  fileSize: integer('file_size').default(0).notNull(),
  createdByRole: text('created_by_role').default('patient').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const heroCarouselPhotos = pgTable('hero_carousel_photos', {
  id: serial('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  subtitleEn: text('subtitle_en').default('').notNull(),
  subtitleNe: text('subtitle_ne').default('').notNull(),
  badgeEn: text('badge_en').default('').notNull(),
  badgeNe: text('badge_ne').default('').notNull(),
  imageUrl: text('image_url').notNull(),
  linkUrl: text('link_url').default('/services').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessCategories = pgTable('business_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  icon: text('icon').default('Store').notNull(),
  accentColor: text('accent_color').default('#EA580C').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const localBusinesses = pgTable('local_businesses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  ownerUid: text('owner_uid').notNull(),
  ownerName: text('owner_name').default('').notNull(),
  categorySlug: text('category_slug').notNull(),
  businessNameEn: text('business_name_en').notNull(),
  businessNameNe: text('business_name_ne').notNull(),
  taglineEn: text('tagline_en').default('').notNull(),
  taglineNe: text('tagline_ne').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  provinceId: integer('province_id'),
  districtId: integer('district_id'),
  municipalityName: text('municipality_name').default('').notNull(),
  wardNo: text('ward_no').default('').notNull(),
  streetAddress: text('street_address').notNull(),
  landmark: text('landmark').default('').notNull(),
  latitude: text('latitude').default('').notNull(),
  longitude: text('longitude').default('').notNull(),
  phone: text('phone').notNull(),
  whatsapp: text('whatsapp').default('').notNull(),
  email: text('email').default('').notNull(),
  website: text('website').default('').notNull(),
  openingHours: text('opening_hours').default('Sun–Fri, 08:00–20:00').notNull(),
  logoUrl: text('logo_url').default('').notNull(),
  coverImageUrl: text('cover_image_url').default('').notNull(),
  deliveryAvailable: boolean('delivery_available').default(false).notNull(),
  homeServiceAvailable: boolean('home_service_available').default(false).notNull(),
  isVerified: boolean('is_verified').default(false).notNull(),
  isFeaturedOnHome: boolean('is_featured_on_home').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessOfferings = pgTable('business_offerings', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .notNull()
    .references(() => localBusinesses.id, { onDelete: 'cascade' }),
  offeringType: text('offering_type').default('product').notNull(),
  categorySlug: text('category_slug').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  priceNpr: integer('price_npr').default(0).notNull(),
  originalPriceNpr: integer('original_price_npr').default(0).notNull(),
  unitLabel: text('unit_label').default('Per Item').notNull(),
  stockOrAvailability: text('stock_or_availability').default('Available').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessInquiries = pgTable('business_inquiries', {
  id: serial('id').primaryKey(),
  referenceNo: text('reference_no').notNull().unique(),
  businessId: integer('business_id')
    .notNull()
    .references(() => localBusinesses.id, { onDelete: 'cascade' }),
  offeringId: integer('offering_id'),
  userUid: text('user_uid').default('').notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').default('').notNull(),
  customerAddress: text('customer_address').default('').notNull(),
  quantity: integer('quantity').default(1).notNull(),
  message: text('message').default('').notNull(),
  status: text('status').default('pending').notNull(),
  ownerNotes: text('owner_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const directMessages = pgTable('direct_messages', {
  id: serial('id').primaryKey(),
  senderUid: text('sender_uid').notNull(),
  receiverUid: text('receiver_uid').notNull(),
  senderName: text('sender_name').default('').notNull(),
  receiverName: text('receiver_name').default('').notNull(),
  subject: text('subject').default('').notNull(),
  body: text('body').notNull(),
  contextType: text('context_type').default('direct').notNull(),
  contextId: text('context_id').default('').notNull(),
  isRead: boolean('is_read').default(false).notNull(),
  isHidden: boolean('is_hidden').default(false).notNull(),
  adminNote: text('admin_note').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const localServiceCategories = pgTable('local_service_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameNe: text('name_ne').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  icon: text('icon').default('Wrench').notNull(),
  accentColor: text('accent_color').default('#1877F2').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const localServices = pgTable('local_services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  ownerUid: text('owner_uid').notNull(),
  providerName: text('provider_name').default('').notNull(),
  categorySlug: text('category_slug').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  taglineEn: text('tagline_en').default('').notNull(),
  taglineNe: text('tagline_ne').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  descriptionNe: text('description_ne').default('').notNull(),
  priceNpr: integer('price_npr').default(0).notNull(),
  unitLabel: text('unit_label').default('Per Visit').notNull(),
  availabilityLabel: text('availability_label').default('Available Today').notNull(),
  provinceId: integer('province_id'),
  districtId: integer('district_id'),
  municipalityName: text('municipality_name').default('').notNull(),
  streetAddress: text('street_address').notNull(),
  phone: text('phone').notNull(),
  whatsapp: text('whatsapp').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  latitude: text('latitude').default('').notNull(),
  longitude: text('longitude').default('').notNull(),
  isVerified: boolean('is_verified').default(false).notNull(),
  isFeatured: boolean('is_featured').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(10).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const provincesRelations = relations(provinces, ({ many }) => ({
  districts: many(districts),
  offices: many(offices),
}));

export const districtsRelations = relations(districts, ({ one, many }) => ({
  province: one(provinces, {
    fields: [districts.provinceId],
    references: [provinces.id],
  }),
  municipalities: many(municipalities),
}));

export const municipalitiesRelations = relations(municipalities, ({ one, many }) => ({
  district: one(districts, {
    fields: [municipalities.districtId],
    references: [districts.id],
  }),
  wards: many(wards),
}));

export const serviceCategoriesRelations = relations(serviceCategories, ({ many }) => ({
  services: many(services),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  category: one(serviceCategories, {
    fields: [services.categoryId],
    references: [serviceCategories.id],
  }),
  requirements: many(serviceRequirements),
  sources: many(serviceSources),
}));

export const serviceRequirementsRelations = relations(serviceRequirements, ({ one }) => ({
  service: one(services, {
    fields: [serviceRequirements.serviceId],
    references: [services.id],
  }),
}));

export const serviceSourcesRelations = relations(serviceSources, ({ one }) => ({
  service: one(services, {
    fields: [serviceSources.serviceId],
    references: [services.id],
  }),
}));

export const serviceRequestsRelations = relations(serviceRequests, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [serviceRequests.userId],
    references: [profiles.id],
  }),
  documents: many(applicationDocuments),
  payments: many(payments),
}));

export const applicationDocumentsRelations = relations(applicationDocuments, ({ one }) => ({
  request: one(serviceRequests, {
    fields: [applicationDocuments.requestId],
    references: [serviceRequests.id],
  }),
}));

export const reportsRelations = relations(reports, ({ many }) => ({
  attachments: many(reportAttachments),
}));

export const reportAttachmentsRelations = relations(reportAttachments, ({ one }) => ({
  report: one(reports, {
    fields: [reportAttachments.reportId],
    references: [reports.id],
  }),
}));
