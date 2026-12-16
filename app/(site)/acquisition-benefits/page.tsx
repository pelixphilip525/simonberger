import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { effectivePromotionStatus } from "@/lib/acquisition-benefits";
import { BENEFIT_CARD_BY_TYPE, BENEFIT_CARD_CONFIG } from "@/lib/acquisition-benefit-cards";
import { PREFERENTIAL_OFFER_BY_TYPE, offerAction } from "@/lib/preferential-offers";
import {
  BenefitsHero,
  CollectionCallToAction,
  FeaturedBenefitCard,
  PersonalizedBenefitsBanner,
  SecondaryBenefitCard,
  toBenefitCardModel,
} from "@/components/acquisition-benefits-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Acquisition Benefits" };

export default async function AcquisitionBenefitsPage() {
  const session = await getSession();
  const signedIn = Boolean(session);
  const now = new Date();
  const promos = await prisma.promotion.findMany({
    orderBy: [{ priority: "desc" }, { name: "asc" }],
  });
  const byType = new Map(promos.map((promo) => [promo.promotionType, promo]));

  let firstAcquisitionEligible = false;
  let streakDays = 0;
  let entitlementCount = 0;
  if (session) {
    const [paidCount, streak, entitlements] = await Promise.all([
      prisma.order.count({ where: { userId: session.id, paymentStatus: "PAID" } }),
      prisma.checkInStreakCycle.findFirst({
        where: { userId: session.id, status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
      }),
      prisma.customerEntitlement.count({
        where: { userId: session.id, status: { in: ["AVAILABLE", "RESERVED"] } },
      }),
    ]);
    firstAcquisitionEligible = paidCount === 0;
    streakDays = streak?.consecutiveDays ?? 0;
    entitlementCount = entitlements;
  }

  const firstPromo = byType.get("FIRST_ACQUISITION");
  const firstAcquisitionLive = firstPromo
    ? effectivePromotionStatus(firstPromo.status, now, firstPromo.startAt, firstPromo.endAt) === "ACTIVE"
    : false;

  const cards = BENEFIT_CARD_CONFIG.flatMap((config) => {
    const promo = byType.get(config.promotionType);
    if (!promo) {
      return [
        toBenefitCardModel({
          id: config.promotionType,
          config,
          effective: "DRAFT",
          storedStatus: "DRAFT",
          discountType: "NONE",
          discountValue: 0,
          signedIn,
          href: null,
        }),
      ];
    }
    const effective = effectivePromotionStatus(promo.status, now, promo.startAt, promo.endAt);
    const offer = PREFERENTIAL_OFFER_BY_TYPE[promo.promotionType];
    const action = offer ? offerAction(offer, signedIn) : null;
    const rules =
      promo.benefitRules && typeof promo.benefitRules === "object" && !Array.isArray(promo.benefitRules)
        ? (promo.benefitRules as { complimentaryShipping?: boolean })
        : {};
    return [
      toBenefitCardModel({
        id: promo.id,
        config: BENEFIT_CARD_BY_TYPE[config.promotionType],
        effective,
        storedStatus: promo.status,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        signedIn,
        href: action?.href || null,
          complimentaryShipping: Boolean(rules.complimentaryShipping),
          conditions: promo.customerDescription || promo.description || null,
        progressNote:
          session && promo.promotionType === "SEVEN_DAY_CHECKIN"
            ? `Your current streak is ${streakDays} consecutive day${streakDays === 1 ? "" : "s"}.`
            : null,
      }),
    ];
  });

  const featured = cards.filter((card) => card.config.kind === "featured");
  const secondary = cards.filter((card) => card.config.kind === "secondary");

  return (
    <div className="acq-benefit-page">
      <BenefitsHero />
      <div className="acq-benefit-shell">
        <PersonalizedBenefitsBanner
          signedIn={signedIn}
          firstAcquisitionEligible={firstAcquisitionEligible}
          firstAcquisitionLive={firstAcquisitionLive}
          streakDays={streakDays}
          entitlementCount={entitlementCount}
        />
        <section className="acq-feature-grid" aria-label="Featured acquisition benefits">
          {featured.map((card) => (
            <FeaturedBenefitCard key={card.id} card={card} />
          ))}
        </section>
        <section className="acq-more" aria-labelledby="acq-more-title">
          <h2 id="acq-more-title">More privileges to look forward to</h2>
          <p>
            {secondary.some((card) => card.statusKey === "available")
              ? "Additional collector privileges are shown with their current availability."
              : "Future benefits are not currently available."}
          </p>
          <div className="acq-secondary-grid">
            {secondary.map((card) => (
              <SecondaryBenefitCard key={card.id} card={card} />
            ))}
          </div>
        </section>
        <CollectionCallToAction />
      </div>
    </div>
  );
}
