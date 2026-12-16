/**
 * Seed all 14 acquisition programs as DRAFT (no live discounts until admin publishes).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PROGRAMS = [
  {
    promotionType: "CHRISTMAS_ACQUISITION",
    slug: "christmas-acquisition-2026",
    name: "Christmas Acquisition Event",
    customerTitle: "Extraordinary Art. Exceptional Christmas.",
    customerDescription:
      "Celebrate the festive season with up to 40% off selected original glass artworks. Discover a meaningful gift for someone special or bring an extraordinary artistic expression into your own space. Take advantage of this limited-time opportunity to acquire a remarkable work of art at an exceptional price.",
    description: "Seasonal campaign with per-artwork discount percentages.",
    discountType: "PERCENT",
    discountValue: 40,
    startAt: new Date("2026-12-15T00:00:00.000Z"),
    endAt: new Date("2026-12-31T23:59:59.999Z"),
    showAnnouncement: true,
    announcementMessage: "Christmas Exclusive — Up to 40% Off Selected Artworks.",
    announcementHref: "/works",
    benefitRules: {},
    eligibilityRules: { requiresProductList: true },
  },
  {
    promotionType: "FIRST_ACQUISITION",
    slug: "first-acquisition",
    name: "First Acquisition Privilege",
    customerTitle: "Begin Your Collection with Something Extraordinary",
    customerDescription:
      "Enjoy 30% off your first eligible purchase, together with complimentary shipping. Discover the remarkable beauty of Simon Berger's glass artworks and experience the pleasure of owning an original piece. Your journey into contemporary glass art begins with an exceptional welcome.",
    discountType: "PERCENT",
    discountValue: 30,
    showHomepage: true,
    benefitRules: { complimentaryShipping: true, scope: "ENTIRE_ORDER" },
    eligibilityRules: { requiresAuth: true, requiresNoPaidOrders: true },
  },
  {
    promotionType: "MULTI_ARTWORK_ACQUISITION",
    slug: "multi-artwork-acquisition",
    name: "Multi-Artwork Acquisition Benefits",
    customerTitle: "The More You Collect, the More You Receive",
    customerDescription:
      "Acquire two or more eligible artworks to enjoy complimentary call reservations, approved customization fee waivers and priority delivery consideration. Purchase three or more eligible artworks to unlock a 10% collection discount alongside these additional privileges. Build your own remarkable collection with greater creative freedom and exceptional purchasing value.",
    discountType: "PERCENT",
    discountValue: 10,
    showHomepage: true,
    benefitRules: {
      serviceBenefitsAt: 2,
      quantityDiscountAt: 3,
      complimentaryCall: true,
      customizationWaiver: true,
      priorityDelivery: true,
    },
    eligibilityRules: {},
  },
  {
    promotionType: "SEVEN_DAY_CHECKIN",
    slug: "seven-days-of-art",
    name: "Seven Days of Art",
    customerTitle: "Seven Days. One Exceptional Reward.",
    customerDescription:
      "Visit our website while signed in for seven consecutive days to unlock a 5% discount on eligible artworks. Enjoy your special acquisition reward exclusively on the seventh day. Whether you use your discount or not, you can begin another seven-day journey to earn the reward again.",
    discountType: "PERCENT",
    discountValue: 5,
    showHomepage: true,
    benefitRules: { requiredDays: 7 },
    eligibilityRules: { requiresAuth: true },
  },
  {
    promotionType: "ART_AMBASSADOR",
    slug: "art-ambassador",
    name: "Art Ambassador Program",
    customerTitle: "Share Your Passion. Unlock Exceptional Benefits.",
    customerDescription:
      "Introduce others to the extraordinary world of Simon Berger's glass art and help connect new collectors with our studio. Through genuine referrals, purchases, call reservations and commission orders, you can qualify for an exclusive 10% acquisition discount, subject to studio approval. Share your passion for contemporary art and be rewarded for your meaningful contribution.",
    discountType: "PERCENT",
    discountValue: 10,
    benefitRules: {},
    eligibilityRules: { requiresAmbassadorApproval: true },
  },
  {
    promotionType: "SECOND_ACQUISITION",
    slug: "second-acquisition",
    name: "Second Acquisition Reward",
    customerTitle: "Continue Your Journey of Collecting Art",
    customerDescription:
      "Enjoy 15% off your second eligible purchase within 60 days of your first acquisition. Expand your personal collection with another distinctive artwork that complements your space and artistic taste. Let your appreciation for glass art grow into something even more meaningful.",
    discountType: "PERCENT",
    discountValue: 15,
    benefitRules: { validityDays: 60 },
    eligibilityRules: { requiresPriorPaidOrder: true },
  },
  {
    promotionType: "WISHLIST_OFFER",
    slug: "wishlist-acquisition-offer",
    name: "Wishlist Acquisition Offer",
    customerTitle: "A Work You've Been Admiring",
    customerDescription: "Personalized 5–10% offers on saved artworks, issued by the studio.",
    discountType: "PERCENT",
    discountValue: 8,
    benefitRules: { adminIssued: true },
    eligibilityRules: {},
  },
  {
    promotionType: "CURATED_COLLECTION",
    slug: "curated-collection-package",
    name: "Curated Collection Package",
    customerTitle: "Curated Collection",
    customerDescription: "10–15% off approved complementary artwork packages.",
    discountType: "PERCENT",
    discountValue: 12,
    benefitRules: {},
    eligibilityRules: {},
  },
  {
    promotionType: "CART_RECOVERY",
    slug: "cart-recovery-offer",
    name: "Cart Recovery Offer",
    customerTitle: "Complete Your Acquisition",
    customerDescription: "5% off an eligible abandoned shopping bag.",
    discountType: "PERCENT",
    discountValue: 5,
    benefitRules: { waitHours: 24, cooldownDays: 30 },
    eligibilityRules: { requiresAuth: true },
  },
  {
    promotionType: "BIRTHDAY_PRIVILEGE",
    slug: "birthday-acquisition",
    name: "Birthday Acquisition Privilege",
    customerTitle: "Celebrate with Art",
    customerDescription: "10% off during your birthday period.",
    discountType: "PERCENT",
    discountValue: 10,
    benefitRules: { windowDays: 7 },
    eligibilityRules: { requiresBirthday: true },
  },
  {
    promotionType: "NEW_RELEASE_PRIVILEGE",
    slug: "new-release-privilege",
    name: "New Release Privilege",
    customerTitle: "New Release",
    customerDescription: "10% introductory price for 72 hours after release.",
    discountType: "PERCENT",
    discountValue: 10,
    benefitRules: { durationHours: 72 },
    eligibilityRules: { requiresProductList: true },
  },
  {
    promotionType: "ARTWORK_RESERVATION",
    slug: "artwork-reservation",
    name: "Complimentary Artwork Reservation",
    customerTitle: "Reserve This Artwork",
    customerDescription: "Complimentary 48-hour reservation for eligible works.",
    discountType: "NONE",
    discountValue: 0,
    benefitRules: { hours: 48, maxActivePerCustomer: 1 },
    eligibilityRules: { requiresAuth: true },
  },
  {
    promotionType: "COMMISSION_UPGRADE",
    slug: "commission-upgrade",
    name: "Complimentary Commission Upgrade",
    customerTitle: "Commission Upgrade",
    customerDescription: "One complimentary approved customization upgrade.",
    discountType: "NONE",
    discountValue: 0,
    benefitRules: {},
    eligibilityRules: {},
  },
  {
    promotionType: "ARTWORK_COMMISSION_PRIVILEGE",
    slug: "artwork-commission-privilege",
    name: "Artwork & Commission Privilege",
    customerTitle: "Collect Art. Create Your Own.",
    customerDescription: "10% off an eligible personal commission after purchasing an artwork.",
    discountType: "PERCENT",
    discountValue: 10,
    benefitRules: { validityDays: 90 },
    eligibilityRules: { requiresPriorPaidArtworkOrder: true },
  },
] as const;

async function main() {
  await prisma.promotionSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });

  for (const [index, program] of PROGRAMS.entries()) {
    const description =
      "description" in program ? String(program.description) : program.customerDescription;
    await prisma.promotion.upsert({
      where: { slug: program.slug },
      create: {
        promotionType: program.promotionType,
        slug: program.slug,
        name: program.name,
        customerTitle: program.customerTitle,
        customerDescription: program.customerDescription,
        description,
        discountType: program.discountType,
        discountValue: program.discountValue,
        startAt: "startAt" in program ? program.startAt : undefined,
        endAt: "endAt" in program ? program.endAt : undefined,
        showAnnouncement: "showAnnouncement" in program ? program.showAnnouncement : false,
        showHomepage: "showHomepage" in program ? program.showHomepage : true,
        announcementMessage: "announcementMessage" in program ? program.announcementMessage : "",
        announcementHref: "announcementHref" in program ? program.announcementHref : null,
        benefitRules: program.benefitRules,
        eligibilityRules: program.eligibilityRules,
        status: "DRAFT",
        priority: PROGRAMS.length - index,
        timezone: "Europe/Zurich",
        stackingPolicy: "BEST_MONETARY",
        createdBy: "seed",
      },
      update: {
        name: program.name,
        customerTitle: program.customerTitle,
        customerDescription: program.customerDescription,
        description,
        discountType: program.discountType,
        discountValue: program.discountValue,
        benefitRules: program.benefitRules,
        eligibilityRules: program.eligibilityRules,
        // Do not overwrite status — admin may have published.
      },
    });
    console.log(`upserted ${program.slug}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
