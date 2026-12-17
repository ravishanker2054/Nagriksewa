import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  batchGroupMembers,
  batchGroups,
  bookingOfferings,
  businessCategories,
  businessOfferings,
  communityPosts,
  communityTopics,
  districts,
  heroCarouselPhotos,
  institutions,
  localBusinesses,
  localServiceCategories,
  localServices,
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
  wards,
} from './schema.ts';
import {
  SEED_BUSINESS_CATEGORIES,
  SEED_LOCAL_BUSINESSES,
} from './businessSeedData.ts';
import {
  SEED_LOCAL_SERVICE_CATEGORIES,
  SEED_LOCAL_SERVICES,
} from './localServiceSeedData.ts';
import {
  NEPAL_PROVINCES,
  SEED_CATEGORIES,
  SEED_INSTITUTIONS,
  SEED_NEWS,
  SEED_OFFICES,
  SEED_ROLES,
  SEED_SERVICES,
} from './seedData.ts';
import {
  KEY_MUNICIPALITIES,
  SEED_BOOKING_OFFERINGS,
  SEED_COMMUNITY_TOPICS,
  SEED_HERO_CAROUSEL_PHOTOS,
  SEED_MARQUEE_NOTICES,
  SEED_OCCUPATIONAL_BATCH_GROUPS,
  SEED_SHOP_CATEGORIES,
  SEED_SHOP_PRODUCTS,
  STARTER_BATCH_POSTS,
  STARTER_COMMUNITY_POSTS,
  STARTER_PARTNERS,
} from './catalogSeedData.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const [
    provCount,
    bizCount,
    santoshCount,
    shopCount,
    newShopCatsCount,
    legacyShopProductsCount,
    newCuratedProductsCount,
    heroCount,
    marqueeCount,
    sloganMarqueeCount,
    govMarqueeCount,
    partnerReadyCount,
    highlightNewsCount,
    localSvcCount,
    occBatchCount,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(provinces),
    db.select({ count: sql<number>`count(*)::int` }).from(localBusinesses),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(localBusinesses)
      .where(eq(localBusinesses.slug, 'santosh-mistan-bandar-sarlahi')),
    db.select({ count: sql<number>`count(*)::int` }).from(shopProducts),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(shopCategories)
      .where(
        sql`${shopCategories.slug} IN ('glasses-eyewear','jackets-outerwear','readymade-jewellery','gifts-for-friends','baby-gifts','anniversary-gifts','birthday-gifts','office-decoration')`
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(shopProducts)
      .where(
        sql`${shopProducts.slug} LIKE 'fk-%' OR ${shopProducts.slug} IN ('himalayan-celebration-gift-hamper','customized-brass-tea-light-gift-set','wooden-montessori-shape-toy','organic-cotton-baby-swaddle','digital-ir-thermometer','handwoven-cotton-dhaka-shirt','brass-pooja-diya-set','vegan-leather-tote-handbag','pure-pashmina-winter-shawl','digital-air-fryer-4l','stainless-electric-kettle-2l','vitamin-c-radiance-serum','ceramide-hydrating-cream','anc-wireless-earbuds-pro','compact-gan-65w-charger','himalayan-wildflower-honey-jar','ilam-orthodox-green-tea-box')`
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(shopProducts)
      .where(sql`${shopProducts.slug} LIKE 'ns-%'`),
    db.select({ count: sql<number>`count(*)::int` }).from(heroCarouselPhotos),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(eq(marqueeNotices.serviceCategory, 'business_near_me')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(eq(marqueeNotices.serviceCategory, 'nagrik_slogan')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(marqueeNotices)
      .where(sql`${marqueeNotices.serviceCategory} = 'gov_services' AND ${marqueeNotices.linkUrl} = '/services'`),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(profiles)
      .where(
        sql`${profiles.uid} IN ('partner:civil-guide','mentor:passport-nid','mentor:business-tax','mentor:student-counselor','partner:legal-property','partner:digital-travel') AND ${profiles.officeName} <> ''`
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(news)
      .where(eq(news.isHighlight, true)),
    db.select({ count: sql<number>`count(*)::int` }).from(localServices),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(batchGroups)
      .where(
        sql`${batchGroups.slug} IN ('gov-civil-employees-batch','business-traders-batch','students-campus-batch','engineers-it-professionals-batch','health-medical-society-batch','legal-tax-advisors-batch')`
      ),
  ]);

  if (
    (provCount[0]?.count ?? 0) > 0 &&
    (bizCount[0]?.count ?? 0) >= SEED_LOCAL_BUSINESSES.length &&
    (santoshCount[0]?.count ?? 0) > 0 &&
    (shopCount[0]?.count ?? 0) > 0 &&
    (newShopCatsCount[0]?.count ?? 0) >= 8 &&
    (legacyShopProductsCount[0]?.count ?? 0) === 0 &&
    (newCuratedProductsCount[0]?.count ?? 0) > 0 &&
    (heroCount[0]?.count ?? 0) > 0 &&
    (marqueeCount[0]?.count ?? 0) > 0 &&
    (sloganMarqueeCount[0]?.count ?? 0) >= 9 &&
    (govMarqueeCount[0]?.count ?? 0) >= 4 &&
    (partnerReadyCount[0]?.count ?? 0) >= 6 &&
    (highlightNewsCount[0]?.count ?? 0) > 0 &&
    (localSvcCount[0]?.count ?? 0) > 0 &&
    (occBatchCount[0]?.count ?? 0) >= SEED_OCCUPATIONAL_BATCH_GROUPS.length
  ) {
    return;
  }

  const existingSettings = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(siteSettings);
  if ((existingSettings[0]?.count ?? 0) === 0) {
    await db.insert(siteSettings).values({});
  } else {
    await db
      .update(siteSettings)
      .set({ defaultYoutubeUrl: 'https://www.youtube.com/@nagriksewaonline' })
      .where(eq(siteSettings.defaultYoutubeUrl, 'https://www.youtube.com/@NagrikSewa'));
  }

  // Ensure all seeded marquee notices (slogans + service directory names) are present
  const existingMarqueeRows = await db.select({ titleNe: marqueeNotices.titleNe }).from(marqueeNotices);
  const existingMarqueeNeSet = new Set(existingMarqueeRows.map((r) => r.titleNe.trim()));
  for (const mNotice of SEED_MARQUEE_NOTICES) {
    if (!existingMarqueeNeSet.has(mNotice.titleNe.trim())) {
      await db.insert(marqueeNotices).values(mNotice);
      existingMarqueeNeSet.add(mNotice.titleNe.trim());
    }
  }

  // Ensure seeded news items carry their visual covers and default highlight flags when migrating from older DBs
  for (const item of SEED_NEWS) {
    if (item.imageUrl) {
      await db
        .update(news)
        .set({ imageUrl: item.imageUrl })
        .where(sql`${news.slug} = ${item.slug} AND ${news.imageUrl} = ''`);
    }
    if ((highlightNewsCount[0]?.count ?? 0) === 0 && item.isHighlight) {
      await db
        .update(news)
        .set({ isHighlight: true })
        .where(eq(news.slug, item.slug));
    }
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

  // Keep all existing shop categories and add any newly configured categories
  for (const sc of SEED_SHOP_CATEGORIES) {
    await db
      .insert(shopCategories)
      .values(sc)
      .onConflictDoNothing({ target: shopCategories.slug });
  }

  // Remove old seeded products when migrating to the fresh 50-item fashion & wellness catalog
  if ((legacyShopProductsCount[0]?.count ?? 0) > 0 || (newCuratedProductsCount[0]?.count ?? 0) === 0) {
    await db.delete(shopProducts);
    for (const sp of SEED_SHOP_PRODUCTS) {
      await db
        .insert(shopProducts)
        .values(sp)
        .onConflictDoNothing({ target: shopProducts.slug });
    }
  }

  // Ensure all starter Partners exist and have full office/progress fields populated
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
    if (m.phone) {
      await db
        .update(profiles)
        .set({ phone: m.phone })
        .where(sql`${profiles.uid} = ${m.uid} AND ${profiles.phone} = ''`);
    }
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
  } else {
    const existingOfficialPosts = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(communityPosts)
      .where(eq(communityPosts.authorUid, 'partner:nagriksewa-official'));
    if ((existingOfficialPosts[0]?.count ?? 0) === 0) {
      for (const sp of STARTER_COMMUNITY_POSTS.filter((p) => p.authorUid === 'partner:nagriksewa-official')) {
        await db.insert(communityPosts).values(sp);
      }
    }
  }

  // Ensure Occupational Batch Groups & Starter Batch Posts exist idempotently
  for (const bg of SEED_OCCUPATIONAL_BATCH_GROUPS) {
    const { starterMemberUids, ...bgFields } = bg;
    await db
      .insert(batchGroups)
      .values(bgFields)
      .onConflictDoNothing({ target: batchGroups.slug });

    const [groupRow] = await db
      .select()
      .from(batchGroups)
      .where(eq(batchGroups.slug, bg.slug))
      .limit(1);
    if (!groupRow) continue;

    const existingMemRows = await db
      .select({ userUid: batchGroupMembers.userUid })
      .from(batchGroupMembers)
      .where(eq(batchGroupMembers.groupId, groupRow.id));
    const memSet = new Set(existingMemRows.map((m) => m.userUid));
    for (const mUid of Array.from(new Set([bg.creatorUid, ...starterMemberUids]))) {
      if (!memSet.has(mUid)) {
        await db.insert(batchGroupMembers).values({
          groupId: groupRow.id,
          userUid: mUid,
          role: mUid === bg.creatorUid ? 'owner' : 'member',
          addedByUid: bg.creatorUid,
          status: 'active',
        });
        memSet.add(mUid);
      }
    }

    const existingGroupPostCount = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(communityPosts)
      .where(eq(communityPosts.batchGroupId, groupRow.id));
    if ((existingGroupPostCount[0]?.count ?? 0) === 0) {
      for (const bp of STARTER_BATCH_POSTS.filter((p) => p.batchSlug === bg.slug)) {
        await db.insert(communityPosts).values({
          authorUid: bp.authorUid,
          postType: bp.postType,
          topic: bp.topic,
          title: bp.title,
          content: bp.content,
          imageUrl: bp.imageUrl,
          videoUrl: '',
          audience: 'public',
          batchGroupId: groupRow.id,
          isPinned: bp.isPinned,
        });
      }
    }
  }

  // Seed Live Notice Marquee lines if empty (and backfill nagrik_slogan notices if absent)
  const existingMarquee = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(marqueeNotices);
  if ((existingMarquee[0]?.count ?? 0) === 0) {
    for (const notice of SEED_MARQUEE_NOTICES) {
      await db.insert(marqueeNotices).values(notice);
    }
  } else {
    const existingRows = await db.select({ titleNe: marqueeNotices.titleNe }).from(marqueeNotices);
    const existingTitles = new Set(existingRows.map((r) => r.titleNe));
    for (const notice of SEED_MARQUEE_NOTICES) {
      if (notice.serviceCategory === 'nagrik_slogan' && !existingTitles.has(notice.titleNe)) {
        await db.insert(marqueeNotices).values(notice);
      }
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

  // Seed Business Near Me Storefronts & Offerings idempotently (ensures Santosh Mistan Bandar & new starter storefronts exist)
  const existingBizSlugsRows = await db
    .select({ slug: localBusinesses.slug })
    .from(localBusinesses);
  const existingBizSlugSet = new Set(existingBizSlugsRows.map((b) => b.slug));
  const missingStarterBusinesses = SEED_LOCAL_BUSINESSES.filter(
    (b) => !existingBizSlugSet.has(b.slug)
  );
  if (missingStarterBusinesses.length > 0) {
    const allDist = await db.select().from(districts);
    const distByName = new Map(allDist.map((d) => [d.nameEn.toLowerCase(), d]));
    const slugDistrictHint: Record<string, string> = {
      'hamro-organic-mart-kathmandu': 'kathmandu',
      'techfix-nepal-lalitpur': 'lalitpur',
      'himalayan-harvest-cafe-pokhara': 'kaski',
      'everest-ev-auto-workshop-butwal': 'rupandehi',
      'mithila-print-cyber-sarlahi': 'sarlahi',
      'koshi-boutique-fashion-biratnagar': 'morang',
      'santosh-mistan-bandar-sarlahi': 'sarlahi',
    };

    for (const biz of missingStarterBusinesses) {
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

  // Seed Local Service Categories & Local Service Providers (Cameraman, Scorpio, EV Gadi, Electrician, Plumber, etc.)
  const existingLocalSvcCats = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(localServiceCategories);
  if ((existingLocalSvcCats[0]?.count ?? 0) === 0) {
    for (const cat of SEED_LOCAL_SERVICE_CATEGORIES) {
      await db
        .insert(localServiceCategories)
        .values(cat)
        .onConflictDoNothing({ target: localServiceCategories.slug });
    }
  }

  const existingLocalServicesCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(localServices);
  if ((existingLocalServicesCount[0]?.count ?? 0) === 0) {
    const allDistForSvc = await db.select().from(districts);
    const distMapByName = new Map(allDistForSvc.map((d) => [d.nameEn.toLowerCase(), d]));
    for (const svc of SEED_LOCAL_SERVICES) {
      const dist = distMapByName.get(svc.districtNameHint.toLowerCase());
      const { districtNameHint: _hint, ...svcFields } = svc;
      await db
        .insert(localServices)
        .values({
          ...svcFields,
          provinceId: dist ? dist.provinceId : null,
          districtId: dist ? dist.id : null,
        })
        .onConflictDoNothing({ target: localServices.slug });
    }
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
