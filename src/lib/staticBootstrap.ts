import type {
  BookingOfferingItem,
  BusinessCategoryItem,
  BusinessOfferingItem,
  CommunityTopicItem,
  District,
  HeroCarouselPhotoItem,
  InstitutionItem,
  LocalBusinessItem,
  MarqueeNoticeItem,
  Municipality,
  NewsItem,
  OfficeItem,
  Province,
  ServiceCategory,
  ServiceItem,
  ShopCategoryItem,
  ShopProductItem,
  SiteSettings,
} from '../context/DataContext';
import type { MentorCard } from '../pages/MentorsCommunityPage';
import type { CommunityPostItem } from '../components/CommunityFeedSection';
import {
  NEPAL_PROVINCES,
  SEED_CATEGORIES,
  SEED_INSTITUTIONS,
  SEED_NEWS,
  SEED_OFFICES,
  SEED_SERVICES,
} from '../db/seedData';
import { SEED_BUSINESS_CATEGORIES, SEED_LOCAL_BUSINESSES } from '../db/businessSeedData';
import {
  KEY_MUNICIPALITIES,
  SEED_BOOKING_OFFERINGS,
  SEED_COMMUNITY_TOPICS,
  SEED_HERO_CAROUSEL_PHOTOS,
  SEED_MARQUEE_NOTICES,
  SEED_SHOP_CATEGORIES,
  SEED_SHOP_PRODUCTS,
  STARTER_COMMUNITY_POSTS,
  STARTER_PARTNERS,
} from '../db/catalogSeedData';

export interface StaticBootstrapPayload {
  provinces: Province[];
  districts: District[];
  municipalities: Municipality[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  offices: OfficeItem[];
  institutions: InstitutionItem[];
  news: NewsItem[];
  bookingOfferings: BookingOfferingItem[];
  communityTopics: CommunityTopicItem[];
  shopCategories: ShopCategoryItem[];
  shopProducts: ShopProductItem[];
  marqueeNotices: MarqueeNoticeItem[];
  heroCarouselPhotos: HeroCarouselPhotoItem[];
  businessCategories: BusinessCategoryItem[];
  localBusinesses: LocalBusinessItem[];
  businessOfferings: BusinessOfferingItem[];
  siteSettings?: Partial<SiteSettings>;
}

let cachedPayload: StaticBootstrapPayload | null = null;

function buildStaticPayload(): StaticBootstrapPayload {
  const provinces: Province[] = [];
  const districts: District[] = [];
  const provinceCodeToId = new Map<string, number>();
  const districtNameToId = new Map<string, number>();
  const districtIdToProvId = new Map<number, number>();

  NEPAL_PROVINCES.forEach((prov, pIdx) => {
    const provId = pIdx + 1;
    provinceCodeToId.set(prov.code, provId);
    provinces.push({
      id: provId,
      code: prov.code,
      nameEn: prov.nameEn,
      nameNe: prov.nameNe,
      capitalEn: prov.capitalEn,
      capitalNe: prov.capitalNe,
      districtCount: prov.districts.length,
    });
    prov.districts.forEach((dist) => {
      const distId = districts.length + 1;
      districtNameToId.set(dist.nameEn.toLowerCase(), distId);
      districtIdToProvId.set(distId, provId);
      districts.push({
        id: distId,
        provinceId: provId,
        nameEn: dist.nameEn,
        nameNe: dist.nameNe,
        headquartersEn: dist.hqEn,
        headquartersNe: dist.hqNe,
      });
    });
  });

  const municipalities: Municipality[] = [];
  const muniNameToId = new Map<string, number>();
  KEY_MUNICIPALITIES.forEach((m) => {
    const distId = districtNameToId.get(m.district.toLowerCase());
    if (!distId) return;
    const id = municipalities.length + 1;
    muniNameToId.set(m.nameEn, id);
    municipalities.push({
      id,
      districtId: distId,
      nameEn: m.nameEn,
      nameNe: m.nameNe,
      type: m.type,
      wardCount: m.wardCount,
    });
  });

  const categories: ServiceCategory[] = SEED_CATEGORIES.map((c, idx) => ({
    id: idx + 1,
    slug: c.slug,
    nameEn: c.nameEn,
    nameNe: c.nameNe,
    descriptionEn: c.descriptionEn,
    descriptionNe: c.descriptionNe,
    section: c.section,
    icon: c.icon,
    sortOrder: c.sortOrder,
  }));
  const catSlugToId = new Map(categories.map((c) => [c.slug, c.id]));

  const services: ServiceItem[] = SEED_SERVICES.map((s, idx) => ({
    id: idx + 1,
    slug: s.slug,
    categoryId: catSlugToId.get(s.categorySlug) ?? 1,
    titleEn: s.titleEn,
    titleNe: s.titleNe,
    summaryEn: s.summaryEn,
    summaryNe: s.summaryNe,
    descriptionEn: s.descriptionEn,
    descriptionNe: s.descriptionNe,
    authorityEn: s.authorityEn,
    authorityNe: s.authorityNe,
    eligibilityEn: s.eligibilityEn,
    eligibilityNe: s.eligibilityNe,
    stepsJson: s.stepsJson,
    faqJson: s.faqJson,
    officialUrl: s.officialUrl,
    imageUrl: (s as { imageUrl?: string }).imageUrl || '',
    youtubeUrl: (s as { youtubeUrl?: string }).youtubeUrl || '',
    govFeeEn: s.govFeeEn,
    govFeeNe: s.govFeeNe,
    assistanceFeeNpr: s.assistanceFeeNpr,
    processingTimeEn: s.processingTimeEn,
    processingTimeNe: s.processingTimeNe,
    contactInfo: s.contactInfo,
    verificationStatus: s.verificationStatus,
    lastVerifiedDate: s.lastVerifiedDate,
    isPopular: s.isPopular,
    isFeatured: s.isFeatured,
  }));

  const offices: OfficeItem[] = SEED_OFFICES.map((off, idx) => ({
    id: idx + 1,
    slug: off.slug,
    nameEn: off.nameEn,
    nameNe: off.nameNe,
    officeType: off.officeType,
    provinceId: provinceCodeToId.get(off.provinceCode) ?? null,
    districtId: districtNameToId.get(off.districtNameEn.toLowerCase()) ?? null,
    municipalityId:
      off.slug === 'kathmandu-metropolitan-city'
        ? muniNameToId.get('Kathmandu Metropolitan City') ?? null
        : null,
    addressEn: off.addressEn,
    addressNe: off.addressNe,
    phone: off.phone,
    email: off.email,
    website: off.website,
    openingHoursEn: off.openingHoursEn,
    openingHoursNe: off.openingHoursNe,
    servicesOfferedEn: off.servicesOfferedEn,
    servicesOfferedNe: off.servicesOfferedNe,
    verificationStatus: off.verificationStatus,
    isSample: off.isSample,
    lastVerifiedAt: '2026-12-01',
  }));

  const institutions: InstitutionItem[] = SEED_INSTITUTIONS.map((inst, idx) => ({
    id: idx + 1,
    slug: inst.slug,
    nameEn: inst.nameEn,
    nameNe: inst.nameNe,
    sector: inst.sector,
    descriptionEn: inst.descriptionEn,
    descriptionNe: inst.descriptionNe,
    provinceId: provinceCodeToId.get(inst.provinceCode) ?? null,
    districtId: districtNameToId.get(inst.districtNameEn.toLowerCase()) ?? null,
    addressEn: inst.addressEn,
    addressNe: inst.addressNe,
    website: inst.website,
    contactPhone: inst.contactPhone,
    contactEmail: inst.contactEmail,
    availableServicesEn: inst.availableServicesEn,
    availableServicesNe: inst.availableServicesNe,
    applicationUrl: inst.applicationUrl,
    openingHours: inst.openingHours,
    verificationStatus: inst.verificationStatus,
  }));

  const news: NewsItem[] = SEED_NEWS.map((n, idx) => ({
    id: idx + 1,
    slug: n.slug,
    titleEn: n.titleEn,
    titleNe: n.titleNe,
    summaryEn: n.summaryEn,
    summaryNe: n.summaryNe,
    bodyEn: n.bodyEn,
    bodyNe: n.bodyNe,
    category: n.category,
    sourceName: n.sourceName,
    sourceUrl: n.sourceUrl,
    imageUrl: n.imageUrl || '',
    videoUrl: (n as { videoUrl?: string }).videoUrl || '',
    publishedDate: n.publishedDate,
    nepaliDate: n.nepaliDate,
    verificationStatus: n.verificationStatus,
    isHighlight: Boolean((n as { isHighlight?: boolean }).isHighlight),
  }));

  const bookingOfferings: BookingOfferingItem[] = SEED_BOOKING_OFFERINGS.map((b, idx) => ({
    id: idx + 1,
    ...b,
  }));

  const communityTopics: CommunityTopicItem[] = SEED_COMMUNITY_TOPICS.map((tp, idx) => ({
    id: idx + 1,
    ...tp,
  }));

  const shopCategories: ShopCategoryItem[] = SEED_SHOP_CATEGORIES.map((sc, idx) => ({
    id: idx + 1,
    ...sc,
  }));

  const shopProducts: ShopProductItem[] = SEED_SHOP_PRODUCTS.map((sp, idx) => {
    const { sourceRefUrl: _omitSourceRefUrl, ...publicShopProduct } = sp as typeof sp & {
      sourceRefUrl?: string;
    };
    return {
      id: idx + 1,
      ...publicShopProduct,
    };
  });

  const marqueeNotices: MarqueeNoticeItem[] = [
    ...SEED_MARQUEE_NOTICES.map((m, idx) => ({ id: idx + 1, ...m })),
    {
      id: SEED_MARQUEE_NOTICES.length + 1,
      titleEn:
        'Business Near Me: Create Your Local Shop or Service Profile & List Products & Prices Across All 77 Districts',
      titleNe:
        'नजिकैको व्यवसाय (Business Near Me): आफ्नो स्थानीय पसल वा सेवा प्रोफाइल बनाई सामान र मूल्य सूचीबद्ध गर्नुहोस्',
      serviceCategory: 'business_near_me',
      linkUrl: '/business-near-me',
      highlightColor: '#EA580C',
      sortOrder: 19,
      isActive: true,
    },
  ];

  const heroCarouselPhotos: HeroCarouselPhotoItem[] = SEED_HERO_CAROUSEL_PHOTOS.map((h, idx) => ({
    id: idx + 1,
    ...h,
  }));

  const businessCategories: BusinessCategoryItem[] = SEED_BUSINESS_CATEGORIES.map((bc, idx) => ({
    id: idx + 1,
    ...bc,
  }));

  const slugDistrictHint: Record<string, string> = {
    'hamro-organic-mart-kathmandu': 'kathmandu',
    'techfix-nepal-lalitpur': 'lalitpur',
    'himalayan-harvest-cafe-pokhara': 'kaski',
    'everest-ev-auto-workshop-butwal': 'rupandehi',
    'mithila-print-cyber-sarlahi': 'sarlahi',
    'koshi-boutique-fashion-biratnagar': 'morang',
    'santosh-mistan-bandar-sarlahi': 'sarlahi',
  };

  const localBusinesses: LocalBusinessItem[] = [];
  const businessOfferings: BusinessOfferingItem[] = [];

  SEED_LOCAL_BUSINESSES.forEach((biz, bIdx) => {
    const businessId = bIdx + 1;
    const distName = slugDistrictHint[biz.slug] || '';
    const distId = districtNameToId.get(distName) ?? null;
    const provId = distId ? districtIdToProvId.get(distId) ?? null : null;
    const { offerings, ...bizFields } = biz;

    localBusinesses.push({
      id: businessId,
      ...bizFields,
      provinceId: provId,
      districtId: distId,
      isActive: true,
    });

    if (Array.isArray(offerings)) {
      offerings.forEach((off, oIdx) => {
        businessOfferings.push({
          id: businessOfferings.length + 1,
          businessId,
          offeringType: off.offeringType,
          categorySlug: biz.categorySlug,
          titleEn: off.titleEn,
          titleNe: off.titleNe,
          descriptionEn: off.descriptionEn,
          descriptionNe: off.descriptionNe,
          priceNpr: off.priceNpr,
          originalPriceNpr: off.originalPriceNpr,
          unitLabel: off.unitLabel,
          stockOrAvailability: off.stockOrAvailability,
          imageUrl: off.imageUrl,
          isFeatured: off.isFeatured,
          isActive: true,
          sortOrder: oIdx + 1,
        });
      });
    }
  });

  return {
    provinces,
    districts,
    municipalities,
    categories,
    services,
    offices,
    institutions,
    news,
    bookingOfferings,
    communityTopics,
    shopCategories,
    shopProducts,
    marqueeNotices,
    heroCarouselPhotos,
    businessCategories,
    localBusinesses,
    businessOfferings,
  };
}

export function getStaticBootstrapData(): StaticBootstrapPayload {
  if (!cachedPayload) {
    cachedPayload = buildStaticPayload();
  }
  return cachedPayload;
}

export function getStaticServiceBySlug(slug: string) {
  const data = getStaticBootstrapData();
  const service = data.services.find((s) => s.slug === slug) || null;
  if (!service) return null;
  const rawSeed = SEED_SERVICES.find((s) => s.slug === slug);
  const category = data.categories.find((c) => c.id === service.categoryId) || null;
  const requirements = (rawSeed?.requirements || []).map((r, idx) => ({
    id: idx + 1,
    titleEn: r.titleEn,
    titleNe: r.titleNe,
    isMandatory: r.isMandatory,
    notesEn: r.notesEn,
    notesNe: r.notesNe,
  }));
  const sources = (rawSeed?.sources || []).map((src, idx) => ({
    id: idx + 1,
    sourceName: src.sourceName,
    sourceUrl: src.sourceUrl,
    checkedAt: src.checkedAt,
  }));
  return { service, category, requirements, sources };
}

export function getStaticPartners(query = ''): MentorCard[] {
  const q = query.trim().toLowerCase();
  const list: MentorCard[] = STARTER_PARTNERS.map((p, idx) => ({
    id: idx + 1,
    uid: p.uid,
    fullName: p.fullName,
    phone: p.phone || '',
    gender: p.gender || '',
    headline: p.headline,
    bio: p.bio,
    expertise: p.expertise,
    occupationType: p.occupationType,
    occupationSummary: p.partnerPosition,
    address: p.address,
    location: p.address,
    officeName: p.officeName,
    officeAddress: p.officeAddress,
    partnerPosition: p.partnerPosition,
    clientsFound: p.clientsFound,
    workDoneCount: p.workDoneCount,
    isPartnerFeatured: p.isPartnerFeatured,
    isMentor: p.isMentor,
    avatarUrl: p.avatarUrl,
    role: p.role,
    followersCount: 24 + idx * 7,
    followingCount: 4,
    postsCount: STARTER_COMMUNITY_POSTS.filter((sp) => sp.authorUid === p.uid).length,
    repliesCount: p.uid === 'mentor:passport-nid' ? 1 : 0,
    isFollowing: false,
    createdAt: '2026-12-01T00:00:00.000Z',
  }));
  if (!q) return list;
  return list.filter((m) =>
    `${m.fullName} ${m.headline} ${m.expertise} ${m.officeName || ''} ${m.officeAddress || ''} ${m.address || ''}`
      .toLowerCase()
      .includes(q)
  );
}

export function getStaticPartnerByUid(uid: string): MentorCard | null {
  return getStaticPartners().find((p) => p.uid === uid) || null;
}

export function getStaticCommunityPosts(filters?: {
  scope?: string;
  topic?: string;
  authorUid?: string;
  q?: string;
}): CommunityPostItem[] {
  const partnerByUid = new Map(STARTER_PARTNERS.map((p) => [p.uid, p]));
  const replyAuthor = partnerByUid.get('mentor:passport-nid');

  const base: CommunityPostItem[] = STARTER_COMMUNITY_POSTS.map((sp, idx) => {
    const author = partnerByUid.get(sp.authorUid);
    const comments =
      sp.postType === 'question'
        ? [
            {
              id: 1,
              postId: idx + 1,
              authorUid: 'mentor:passport-nid',
              authorName: replyAuthor?.fullName || 'Prakriti Shrestha',
              authorHeadline: replyAuthor?.headline || '',
              authorIsMentor: true,
              authorAvatarUrl: replyAuthor?.avatarUrl || '',
              content:
                'Yes! You do not need the physical plastic card to apply for an e-Passport. Your official 10-digit NIN number printed on your NID biometric enrollment slip is sufficient—just make sure your name spelling and BS/AD date of birth match your citizenship certificate exactly.',
              isMentorReply: true,
              createdAt: '2026-12-01T10:30:00.000Z',
            },
          ]
        : [];
    return {
      id: idx + 1,
      authorUid: sp.authorUid,
      authorName: author?.fullName || 'NagrikSewa Partner',
      authorHeadline: author?.headline || '',
      authorExpertise: author?.expertise || '',
      authorPosition: author?.partnerPosition || '',
      authorOfficeName: author?.officeName || '',
      authorOfficeAddress: author?.officeAddress || '',
      authorAddress: author?.address || '',
      authorIsPartnerFeatured: Boolean(author?.isPartnerFeatured),
      authorIsMentor: true,
      authorAvatarUrl: author?.avatarUrl || '',
      authorRole: author?.role || 'customer',
      postType: sp.postType,
      title: sp.title,
      content: sp.content,
      topic: sp.topic,
      imageUrl: sp.imageUrl,
      videoUrl: sp.videoUrl,
      isPinned: sp.isPinned,
      createdAt: '2026-12-01T09:00:00.000Z',
      likesCount: 12 + idx * 5,
      isLikedByMe: false,
      isFollowingAuthor: false,
      comments,
    };
  });

  return base.filter((post) => {
    if (filters?.scope === 'questions' && post.postType !== 'question') return false;
    if (filters?.topic && filters.topic !== 'All' && post.topic !== filters.topic) return false;
    if (filters?.authorUid && post.authorUid !== filters.authorUid) return false;
    if (filters?.q) {
      const q = filters.q.toLowerCase();
      const hay = `${post.title} ${post.content} ${post.topic} ${post.authorName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
