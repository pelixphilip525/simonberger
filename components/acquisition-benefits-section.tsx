import Link from "next/link";
import { Icon } from "@/components/icons";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/cache";
import { effectivePromotionStatus } from "@/lib/acquisition-benefits";

const TYPE_ICON: Record<string, string> = {
  CHRISTMAS_ACQUISITION: "gift",
  FIRST_ACQUISITION: "shoppingBag",
  MULTI_ARTWORK_ACQUISITION: "galleryHorizontal",
  SEVEN_DAY_CHECKIN: "calendarCheck",
  ART_AMBASSADOR: "handshake",
  SECOND_ACQUISITION: "repeat",
  WISHLIST_OFFER: "heart",
  CURATED_COLLECTION: "layers",
  CART_RECOVERY: "shoppingCart",
  BIRTHDAY_PRIVILEGE: "cake",
  NEW_RELEASE_PRIVILEGE: "sparkles",
  ARTWORK_RESERVATION: "calendarClock",
  COMMISSION_UPGRADE: "frame",
  ARTWORK_COMMISSION_PRIVILEGE: "pen",
};

export async function AcquisitionBenefitsSection() {
  const now = new Date();
  const promos = await cached("promo:home-section", 20_000, () =>
    prisma.promotion.findMany({
      where: { showHomepage: true, status: { in: ["ACTIVE", "SCHEDULED"] } },
      orderBy: [{ priority: "desc" }, { name: "asc" }],
    }),
  );
  const cards = promos
    .filter((p) => effectivePromotionStatus(p.status, now, p.startAt, p.endAt) === "ACTIVE")
    .slice(0, 4);

  if (!cards.length) return null;

  return (
    <section className="acq-home home-band home-band--ivory">
      <div className="acq-home__inner">
        <p className="acq-home__kicker">Exceptional Acquisition Opportunities</p>
        <h2 className="acq-home__title">More Reasons to Make It Yours.</h2>
        <p className="acq-home__lede">
          Discover thoughtfully considered privileges designed to bring extraordinary art closer to you.
        </p>
        <div className="acq-home__grid">
          {cards.map((card) => (
            <article key={card.id} className="acq-home__card">
              <span className="acq-home__icon" aria-hidden>
                <Icon name={TYPE_ICON[card.promotionType] || "gift"} className="h-6 w-6" />
              </span>
              <h3 className="acq-home__card-title">{card.customerTitle || card.name}</h3>
              {card.discountType === "PERCENT" && card.discountValue > 0 ? (
                <p className="acq-home__discount">
                  {card.promotionType === "CHRISTMAS_ACQUISITION" ? "Up to " : ""}
                  {card.discountValue}%
                </p>
              ) : null}
              <p className="acq-home__card-text">{card.customerDescription || card.description}</p>
              <Link href="/acquisition-benefits" prefetch={false} className="acq-home__cta">
                Learn more
                <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>
        <div className="acq-home__footer">
          <Link href="/acquisition-benefits" prefetch={false} className="acq-home__all">
            Discover All Acquisition Benefits
          </Link>
        </div>
      </div>
    </section>
  );
}
