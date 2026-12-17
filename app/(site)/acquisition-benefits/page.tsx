import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { effectivePromotionStatus } from "@/lib/acquisition-benefits";
import { Icon } from "@/components/icons";
import { PageHero } from "@/components/ui";
import {
  PREFERENTIAL_OFFERS,
  PREFERENTIAL_OFFER_BY_TYPE,
  offerAction,
} from "@/lib/preferential-offers";

export const dynamic = "force-dynamic";
export const metadata = { title: "Acquisition Benefits" };

export default async function AcquisitionBenefitsPage() {
  const session = await getSession();
  const now = new Date();
  const promos = await prisma.promotion.findMany({
    orderBy: [{ priority: "desc" }, { name: "asc" }],
  });

  const featuredTypes = new Set(PREFERENTIAL_OFFERS.map((offer) => offer.promotionType));
  const featured = PREFERENTIAL_OFFERS.map((offer) => promos.find((promo) => promo.promotionType === offer.promotionType)).filter(
    (promo): promo is (typeof promos)[number] => Boolean(promo),
  );
  const remaining = promos.filter((promo) => !featuredTypes.has(promo.promotionType));
  const ordered = [...featured, ...remaining];

  let personal: {
    firstAcquisitionEligible: boolean;
    streakDays: number;
    entitlements: number;
  } | null = null;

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
    personal = {
      firstAcquisitionEligible: paidCount === 0,
      streakDays: streak?.consecutiveDays ?? 0,
      entitlements,
    };
  }

  return (
    <div className="page-shell py-[var(--section-y)]">
      <PageHero
        kicker="Acquisition Benefits"
        title="Privileges Designed for Collectors"
        text="Thoughtfully considered opportunities to begin, deepen, and personalize your collection — without a complicated membership."
      />

      {personal ? (
        <div className="acq-page__personal">
          <p>
            {personal.firstAcquisitionEligible
              ? "You may be eligible for the First Acquisition privilege when published."
              : "Welcome back — your collection history is recognized."}
          </p>
          <p>
            Seven Days of Art streak: {personal.streakDays} day{personal.streakDays === 1 ? "" : "s"}. Active rewards:{" "}
            {personal.entitlements}.
          </p>
          <Link href="/account/benefits" className="text-sm font-semibold text-[#103F38]">
            View My Benefits →
          </Link>
        </div>
      ) : (
        <p className="acq-page__signin">
          <Link href="/login?next=/acquisition-benefits" className="font-semibold text-[#103F38]">
            Sign in
          </Link>{" "}
          to see personalized eligibility. Public offers never invent discounts for guests.
        </p>
      )}

      <div className="acq-page__grid">
        {ordered.map((promo) => {
          const effective = effectivePromotionStatus(promo.status, now, promo.startAt, promo.endAt);
          const live = effective === "ACTIVE";
          const offer = PREFERENTIAL_OFFER_BY_TYPE[promo.promotionType];
          const action = live && offer ? offerAction(offer, Boolean(session)) : null;
          return (
            <article key={promo.id} className={`acq-page__card ${live ? "is-live" : ""}`}>
              <p className="acq-page__status">{live ? "Available" : promo.status === "DRAFT" ? "Coming soon" : effective}</p>
              <h2 className="acq-page__title">{offer?.title || promo.customerTitle || promo.name}</h2>
              <p className="acq-page__text">{offer?.description || promo.customerDescription || promo.description}</p>
              {promo.discountType === "PERCENT" && promo.discountValue > 0 ? (
                <p className="acq-page__value">{promo.discountValue}% when eligible</p>
              ) : null}
              {action ? (
                <Link href={action.href} className="acq-page__card-action">
                  {action.buttonText}
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="acq-page__actions">
        <Link href="/works" className="cm-btn cm-btn--primary">
          Explore Works
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
        <Link href="/commissions" className="cm-btn cm-btn--ghost">
          Commission an Artwork
        </Link>
      </div>
    </div>
  );
}
