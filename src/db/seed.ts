import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assistanceTypes,
  bookingOfferings,
  businessCategories,
  businessOfferings,
  communityPosts,
  communityTopics,
  courseCategories,
  courses,
  districts,
  heroCarouselPhotos,
  institutions,
  localBusinesses,
  marqueeNotices,
  municipalities,
  news,
  offices,
  postComments,
  profiles,
  provinces,
  roles,
  serviceCategories,
  serviceRequirements,
  services,
  serviceSources,
  shopCategories,
  shopProducts,
  siteSettings,
  vacancies,
  wards,
  wecareAmbulances,
  wecareBloodDonors,
  wecareDoctors,
  wecareFacilities,
} from './schema.ts';
import {
  SEED_COURSE_CATEGORIES,
  SEED_COURSES,
} from './academySeedData.ts';
import {
  SEED_MARQUEE_NOTICES,
  SEED_WECARE_AMBULANCES,
  SEED_WECARE_BLOOD_DONORS,
  SEED_WECARE_DOCTORS,
  SEED_WECARE_FACILITIES,
} from './wecareSeedData.ts';
import {
  SEED_BUSINESS_CATEGORIES,
  SEED_LOCAL_BUSINESSES,
} from './businessSeedData.ts';
import {
  NEPAL_PROVINCES,
  SEED_CATEGORIES,
  SEED_INSTITUTIONS,
  SEED_NEWS,
  SEED_OFFICES,
  SEED_ROLES,
  SEED_SERVICES,
  SEED_VACANCIES,
} from './seedData.ts';
import {
  KEY_MUNICIPALITIES,
  SEED_ASSISTANCE_TYPES,
  SEED_BOOKING_OFFERINGS,
  SEED_COMMUNITY_TOPICS,
  SEED_HERO_CAROUSEL_PHOTOS,
  SEED_SHOP_CATEGORIES,
  SEED_SHOP_PRODUCTS,
  STARTER_COMMUNITY_POSTS,
  STARTER_PARTNERS,
} from './catalogSeedData.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  // Fast-path: if core tables and starter partners are already seeded, skip redundant sequential backfills
  const [
    provCount,
    bizCount,
    heroCount,
    marqueeCount,
    coursesCount,
    partnerReadyCount,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(provinces),
    db.select({ count: sql<number>`count(*)::int` }).from(localBusinesses),
    db.select({ count: sql<number>`count(*)::int` }).from(heroCarouselPhotos),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(eq(marqueeNotices.serviceCategory, 'business_near_me')),
    db.select({ count: sql<number>`count(*)::int` }).from(courses),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(profiles)
      .where(
        sql`${profiles.uid} IN ('mentor:loksewa-guide','mentor:passport-nid','mentor:business-tax','mentor:student-counselor','partner:legal-property','partner:digital-travel') AND ${profiles.officeName} <> ''`
      ),
  ]);

  if (
    (provCount[0]?.count ?? 0) > 0 &&
    (bizCount[0]?.count ?? 0) > 0 &&
    (heroCount[0]?.count ?? 0) > 0 &&
    (marqueeCount[0]?.count ?? 0) > 0 &&
    (coursesCount[0]?.count ?? 0) > 0 &&
    (partnerReadyCount[0]?.count ?? 0) >= 6
  ) {
    return;
  }

  const existingSettings = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(siteSettings);
  if ((existingSettings[0]?.count ?? 0) === 0) {
    await db.insert(siteSettings).values({});
  }

  const existingAssistanceTypes = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(assistanceTypes);
  if ((existingAssistanceTypes[0]?.count ?? 0) === 0) {
    for (const at of SEED_ASSISTANCE_TYPES) {
      await db
        .insert(assistanceTypes)
        .values(at)
        .onConflictDoNothing({ target: assistanceTypes.code });
    }
  }

  // Ensure seeded news items carry their visual covers when migrating from older DBs
  for (const item of SEED_NEWS) {
    if (item.imageUrl) {
      await db
        .update(news)
        .set({ imageUrl: item.imageUrl })
        .where(sql`${news.slug} = ${item.slug} AND ${news.imageUrl} = ''`);
    }
  }

  // Ensure all seeded vacancies exist and older rows carry rich metadata/images
  for (const vac of SEED_VACANCIES) {
    await db
      .insert(vacancies)
      .values({
        slug: vac.slug,
        titleEn: vac.titleEn,
        titleNe: vac.titleNe,
        organizationEn: vac.organizationEn,
        organizationNe: vac.organizationNe,
        category: vac.category,
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
        qualificationEn: vac.qualificationEn,
        qualificationNe: vac.qualificationNe,
        locationEn: vac.locationEn,
        locationNe: vac.locationNe,
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        salary: vac.salary,
        deadline: vac.deadline,
        publishedDate: vac.publishedDate,
        officialNoticeUrl: vac.officialNoticeUrl,
        applicationUrl: vac.applicationUrl,
        imageUrl: vac.imageUrl || '',
        videoUrl: vac.videoUrl || '',
        contactEmail: vac.contactEmail || '',
        contactPhone: vac.contactPhone || '',
        postedByRole: 'admin',
        postedByName: 'NagrikSewa Verified Desk',
        verificationStatus: vac.verificationStatus,
        isActive: true,
        isFeaturedOnHome: true,
      })
      .onConflictDoNothing({ target: vacancies.slug });

    await db
      .update(vacancies)
      .set({
        imageUrl: vac.imageUrl || '',
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
      })
      .where(sql`${vacancies.slug} = ${vac.slug} AND (${vacancies.imageUrl} = '' OR ${vacancies.descriptionEn} = '')`);
  }

  const existingTopics = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityTopics);
  if ((existingTopics[0]?.count ?? 0) === 0) {
    for (const tp of SEED_COMMUNITY_TOPICS) {
      await db
        .insert(communityTopics)
        .values({ ...tp, isActive: true })
        .onConflictDoNothing({ target: communityTopics.slug });
    }
  }

  const existingOfferings = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookingOfferings);
  if ((existingOfferings[0]?.count ?? 0) === 0) {
    for (const off of SEED_BOOKING_OFFERINGS) {
      await db
        .insert(bookingOfferings)
        .values(off)
        .onConflictDoNothing({ target: bookingOfferings.slug });
    }
  }

  // Seed e-commerce categories & products if none exist yet
  const existingShopCategories = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(shopCategories);
  if ((existingShopCategories[0]?.count ?? 0) === 0) {
    for (const sc of SEED_SHOP_CATEGORIES) {
      await db
        .insert(shopCategories)
        .values(sc)
        .onConflictDoNothing({ target: shopCategories.slug });
    }
  }

  const existingShopProducts = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(shopProducts);
  if ((existingShopProducts[0]?.count ?? 0) === 0) {
    for (const sp of SEED_SHOP_PRODUCTS) {
      await db
        .insert(shopProducts)
        .values(sp)
        .onConflictDoNothing({ target: shopProducts.slug });
    }
  }

  // Seed Education Course Academy Categories & Courses
  const existingCourseCats = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(courseCategories);
  if ((existingCourseCats[0]?.count ?? 0) === 0) {
    for (const cat of SEED_COURSE_CATEGORIES) {
      await db
        .insert(courseCategories)
        .values(cat)
        .onConflictDoNothing({ target: courseCategories.slug });
    }
  }

  const existingCourses = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(courses);
  if ((existingCourses[0]?.count ?? 0) === 0) {
    for (const c of SEED_COURSES) {
      await db
        .insert(courses)
        .values(c)
        .onConflictDoNothing({ target: courses.slug });
    }
  }

  // Ensure all 6 starter Partners exist and have full office/progress fields populated
  for (const m of STARTER_PARTNERS) {
    await db
      .insert(profiles)
      .values(m)
      .onConflictDoNothing({ target: profiles.uid });
    await db
      .update(profiles)
      .set({
        officeName: m.officeName,
        officeAddress: m.officeAddress,
        partnerPosition: m.partnerPosition,
        headline: m.headline,
        avatarUrl: m.avatarUrl,
        clientsFound: m.clientsFound,
        commissionFeeNpr: m.commissionFeeNpr,
        workDoneCount: m.workDoneCount,
        isPartnerFeatured: m.isPartnerFeatured,
      })
      .where(sql`${profiles.uid} = ${m.uid} AND ${profiles.officeName} = ''`);
  }

  // Seed starter mentor profiles & community Q&A/posts if none exist yet
  const existingCommunityPosts = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityPosts);
  if ((existingCommunityPosts[0]?.count ?? 0) === 0) {
    for (const sp of STARTER_COMMUNITY_POSTS) {
      const [createdPost] = await db.insert(communityPosts).values(sp).returning();
      if (createdPost && sp.postType === 'question') {
        await db.insert(postComments).values({
          postId: createdPost.id,
          authorUid: 'mentor:passport-nid',
          content:
            'Yes! You do not need the physical plastic card to apply for an e-Passport. Your official 10-digit NIN number printed on your NID biometric enrollment slip is sufficient—just make sure your name spelling and BS/AD date of birth match your citizenship certificate exactly.',
          isMentorReply: true,
        });
      }
    }
  }

  // Seed Live Notice Marquee lines if empty (and backfill vacancies marquee notice if absent)
  const existingMarquee = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(marqueeNotices);
  if ((existingMarquee[0]?.count ?? 0) === 0) {
    for (const notice of SEED_MARQUEE_NOTICES) {
      await db.insert(marqueeNotices).values(notice);
    }
  } else {
    const existingVacMarquee = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(eq(marqueeNotices.serviceCategory, 'vacancies'));
    if ((existingVacMarquee[0]?.count ?? 0) === 0) {
      const vacNotice = SEED_MARQUEE_NOTICES.find((n) => n.serviceCategory === 'vacancies');
      if (vacNotice) {
        await db.insert(marqueeNotices).values(vacNotice);
      }
    }
  }

  // Seed Wecare4love Facilities if empty
  const existingWecareFacilities = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareFacilities);
  if ((existingWecareFacilities[0]?.count ?? 0) === 0) {
    for (const fac of SEED_WECARE_FACILITIES) {
      await db
        .insert(wecareFacilities)
        .values(fac)
        .onConflictDoNothing({ target: wecareFacilities.slug });
    }
  }

  // Seed Wecare4love Doctors if empty
  const existingWecareDoctors = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareDoctors);
  if ((existingWecareDoctors[0]?.count ?? 0) === 0) {
    for (const doc of SEED_WECARE_DOCTORS) {
      await db
        .insert(wecareDoctors)
        .values(doc)
        .onConflictDoNothing({ target: wecareDoctors.slug });
    }
  }

  // Seed Wecare4love Blood Donors & Blood Banks if empty
  const existingBloodDonors = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareBloodDonors);
  if ((existingBloodDonors[0]?.count ?? 0) === 0) {
    for (const bd of SEED_WECARE_BLOOD_DONORS) {
      await db.insert(wecareBloodDonors).values(bd);
    }
  }

  // Seed Wecare4love Ambulances if empty
  const existingAmbulances = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wecareAmbulances);
  if ((existingAmbulances[0]?.count ?? 0) === 0) {
    for (const amb of SEED_WECARE_AMBULANCES) {
      await db
        .insert(wecareAmbulances)
        .values(amb)
        .onConflictDoNothing({ target: wecareAmbulances.vehicleCode });
    }
  }

  // Seed Hero Carousel Photos (>10 fixed-shape service & promotional poster cards) if empty
  const existingHeroPhotos = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(heroCarouselPhotos);
  if ((existingHeroPhotos[0]?.count ?? 0) === 0) {
    for (const photo of SEED_HERO_CAROUSEL_PHOTOS) {
      await db.insert(heroCarouselPhotos).values(photo);
    }
  }

  // Seed Business Near Me Categories if empty
  const existingBizCats = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(businessCategories);
  if ((existingBizCats[0]?.count ?? 0) === 0) {
    for (const cat of SEED_BUSINESS_CATEGORIES) {
      await db
        .insert(businessCategories)
        .values(cat)
        .onConflictDoNothing({ target: businessCategories.slug });
    }
  }

  // Seed Business Near Me Storefronts & Offerings if empty
  const existingBiz = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(localBusinesses);
  if ((existingBiz[0]?.count ?? 0) === 0) {
    const allDist = await db.select().from(districts);
    const distByName = new Map(allDist.map((d) => [d.nameEn.toLowerCase(), d]));
    const slugDistrictHint: Record<string, string> = {
      'hamro-organic-mart-kathmandu': 'kathmandu',
      'techfix-nepal-lalitpur': 'lalitpur',
      'himalayan-harvest-cafe-pokhara': 'kaski',
      'everest-ev-auto-workshop-butwal': 'rupandehi',
      'mithila-print-cyber-sarlahi': 'sarlahi',
      'koshi-boutique-fashion-biratnagar': 'morang',
    };

    for (const biz of SEED_LOCAL_BUSINESSES) {
      const distName = slugDistrictHint[biz.slug] || '';
      const dist = distByName.get(distName);
      const { offerings, ...bizFields } = biz;
      const [insertedBiz] = await db
        .insert(localBusinesses)
        .values({
          ...bizFields,
          provinceId: dist ? dist.provinceId : null,
          districtId: dist ? dist.id : null,
        })
        .onConflictDoNothing({ target: localBusinesses.slug })
        .returning();

      if (insertedBiz && Array.isArray(offerings)) {
        for (let idx = 0; idx < offerings.length; idx++) {
          const off = offerings[idx];
          await db.insert(businessOfferings).values({
            businessId: insertedBiz.id,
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
            sortOrder: idx + 1,
          });
        }
      }
    }
  }

  // Backfill Business Near Me marquee notice if missing
  const existingBizMarquee = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(marqueeNotices)
    .where(eq(marqueeNotices.serviceCategory, 'business_near_me'));
  if ((existingBizMarquee[0]?.count ?? 0) === 0) {
    await db.insert(marqueeNotices).values({
      titleEn: 'Business Near Me: Create Your Local Shop or Service Profile & List Products & Prices Across All 77 Districts',
      titleNe: 'नजिकैको व्यवसाय (Business Near Me): आफ्नो स्थानीय पसल वा सेवा प्रोफाइल बनाई सामान र मूल्य सूचीबद्ध गर्नुहोस्',
      serviceCategory: 'business_near_me',
      linkUrl: '/business-near-me',
      highlightColor: '#EA580C',
      sortOrder: 10,
      isActive: true,
    });
  }

  const existingProvinces = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(provinces);
  if ((existingProvinces[0]?.count ?? 0) > 0) {
    return;
  }

  for (const r of SEED_ROLES) {
    await db
      .insert(roles)
      .values(r)
      .onConflictDoNothing({ target: roles.code });
  }

  const provinceMap = new Map<string, number>();
  const districtMap = new Map<string, number>();

  for (const prov of NEPAL_PROVINCES) {
    const [insertedProv] = await db
      .insert(provinces)
      .values({
        code: prov.code,
        nameEn: prov.nameEn,
        nameNe: prov.nameNe,
        capitalEn: prov.capitalEn,
        capitalNe: prov.capitalNe,
        districtCount: prov.districts.length,
      })
      .onConflictDoNothing({ target: provinces.code })
      .returning();

    const provId =
      insertedProv?.id ??
      (
        await db
          .select()
          .from(provinces)
          .where(eq(provinces.code, prov.code))
          .limit(1)
      )[0].id;
    provinceMap.set(prov.code, provId);

    for (const dist of prov.districts) {
      const [insertedDist] = await db
        .insert(districts)
        .values({
          provinceId: provId,
          nameEn: dist.nameEn,
          nameNe: dist.nameNe,
          headquartersEn: dist.hqEn,
          headquartersNe: dist.hqNe,
        })
        .returning();
      districtMap.set(dist.nameEn, insertedDist.id);
    }
  }

  const municipalityMap = new Map<string, number>();
  for (const m of KEY_MUNICIPALITIES) {
    const distId = districtMap.get(m.district);
    if (!distId) continue;
    const [insertedMuni] = await db
      .insert(municipalities)
      .values({
        districtId: distId,
        nameEn: m.nameEn,
        nameNe: m.nameNe,
        type: m.type,
        wardCount: m.wardCount,
      })
      .returning();
    municipalityMap.set(m.nameEn, insertedMuni.id);

    for (let w = 1; w <= Math.min(3, m.wardCount); w++) {
      await db.insert(wards).values({
        municipalityId: insertedMuni.id,
        wardNumber: w,
        officeAddressEn: `Ward No. ${w} Office, ${m.nameEn}`,
        officeAddressNe: `वडा नं. ${w} कार्यालय, ${m.nameNe}`,
      });
    }
  }

  const categoryMap = new Map<string, number>();
  for (const cat of SEED_CATEGORIES) {
    const [insertedCat] = await db
      .insert(serviceCategories)
      .values(cat)
      .onConflictDoNothing({ target: serviceCategories.slug })
      .returning();
    const catId =
      insertedCat?.id ??
      (
        await db
          .select()
          .from(serviceCategories)
          .where(eq(serviceCategories.slug, cat.slug))
          .limit(1)
      )[0].id;
    categoryMap.set(cat.slug, catId);
  }

  for (const svc of SEED_SERVICES) {
    const catId = categoryMap.get(svc.categorySlug);
    if (!catId) continue;
    const [insertedSvc] = await db
      .insert(services)
      .values({
        slug: svc.slug,
        categoryId: catId,
        titleEn: svc.titleEn,
        titleNe: svc.titleNe,
        summaryEn: svc.summaryEn,
        summaryNe: svc.summaryNe,
        descriptionEn: svc.descriptionEn,
        descriptionNe: svc.descriptionNe,
        authorityEn: svc.authorityEn,
        authorityNe: svc.authorityNe,
        eligibilityEn: svc.eligibilityEn,
        eligibilityNe: svc.eligibilityNe,
        stepsJson: svc.stepsJson,
        faqJson: svc.faqJson,
        officialUrl: svc.officialUrl,
        govFeeEn: svc.govFeeEn,
        govFeeNe: svc.govFeeNe,
        assistanceFeeNpr: svc.assistanceFeeNpr,
        processingTimeEn: svc.processingTimeEn,
        processingTimeNe: svc.processingTimeNe,
        contactInfo: svc.contactInfo,
        verificationStatus: svc.verificationStatus,
        lastVerifiedDate: svc.lastVerifiedDate,
        isPopular: svc.isPopular,
        isFeatured: svc.isFeatured,
      })
      .onConflictDoNothing({ target: services.slug })
      .returning();

    if (insertedSvc) {
      for (const req of svc.requirements) {
        await db.insert(serviceRequirements).values({
          serviceId: insertedSvc.id,
          titleEn: req.titleEn,
          titleNe: req.titleNe,
          isMandatory: req.isMandatory,
          notesEn: req.notesEn,
          notesNe: req.notesNe,
        });
      }
      for (const src of svc.sources) {
        await db.insert(serviceSources).values({
          serviceId: insertedSvc.id,
          sourceName: src.sourceName,
          sourceUrl: src.sourceUrl,
          checkedAt: src.checkedAt,
        });
      }
    }
  }

  for (const off of SEED_OFFICES) {
    await db
      .insert(offices)
      .values({
        slug: off.slug,
        nameEn: off.nameEn,
        nameNe: off.nameNe,
        officeType: off.officeType,
        provinceId: provinceMap.get(off.provinceCode) ?? null,
        districtId: districtMap.get(off.districtNameEn) ?? null,
        municipalityId:
          off.slug === 'kathmandu-metropolitan-city'
            ? municipalityMap.get('Kathmandu Metropolitan City') ?? null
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
      })
      .onConflictDoNothing({ target: offices.slug });
  }

  for (const inst of SEED_INSTITUTIONS) {
    await db
      .insert(institutions)
      .values({
        slug: inst.slug,
        nameEn: inst.nameEn,
        nameNe: inst.nameNe,
        sector: inst.sector,
        descriptionEn: inst.descriptionEn,
        descriptionNe: inst.descriptionNe,
        provinceId: provinceMap.get(inst.provinceCode) ?? null,
        districtId: districtMap.get(inst.districtNameEn) ?? null,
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
      })
      .onConflictDoNothing({ target: institutions.slug });
  }

  for (const vac of SEED_VACANCIES) {
    await db
      .insert(vacancies)
      .values({
        slug: vac.slug,
        titleEn: vac.titleEn,
        titleNe: vac.titleNe,
        organizationEn: vac.organizationEn,
        organizationNe: vac.organizationNe,
        category: vac.category,
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
        qualificationEn: vac.qualificationEn,
        qualificationNe: vac.qualificationNe,
        locationEn: vac.locationEn,
        locationNe: vac.locationNe,
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        salary: vac.salary,
        deadline: vac.deadline,
        publishedDate: vac.publishedDate,
        officialNoticeUrl: vac.officialNoticeUrl,
        applicationUrl: vac.applicationUrl,
        imageUrl: vac.imageUrl || '',
        videoUrl: vac.videoUrl || '',
        contactEmail: vac.contactEmail || '',
        contactPhone: vac.contactPhone || '',
        postedByRole: 'admin',
        postedByName: 'NagrikSewa Verified Desk',
        verificationStatus: vac.verificationStatus,
        isActive: true,
        isFeaturedOnHome: true,
      })
      .onConflictDoNothing({ target: vacancies.slug });

    // Ensure earlier seeded vacancies also receive rich image & description defaults if blank
    await db
      .update(vacancies)
      .set({
        imageUrl: vac.imageUrl || '',
        descriptionEn: vac.descriptionEn || '',
        descriptionNe: vac.descriptionNe || '',
        employmentType: vac.employmentType || 'Full Time',
        experienceLevel: vac.experienceLevel || '',
        openingsCount: vac.openingsCount || 1,
      })
      .where(sql`${vacancies.slug} = ${vac.slug} AND (${vacancies.imageUrl} = '' OR ${vacancies.descriptionEn} = '')`);
  }

  for (const item of SEED_NEWS) {
    await db
      .insert(news)
      .values(item)
      .onConflictDoNothing({ target: news.slug });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
