import Link from "next/link";
import { Icon } from "@/components/icons";
import {
  benefitDiscountLabel,
  benefitStatusLabel,
  featuredBenefitDescription,
  secondaryBenefitLabel,
  type BenefitCardConfig,
} from "@/lib/acquisition-benefit-cards";

export type BenefitCardModel = {
  id: string;
  config: BenefitCardConfig;
  statusKey: "available" | "soon" | "paused";
  statusLabel: string;
  discount: { lead?: string; value: string; suffix: string } | null;
  description: string;
  conditions: string | null;
  href: string | null;
  actionLabel: string | null;
  progressNote: string | null;
};

export function BenefitStatus({ statusKey, label }: { statusKey: string; label: string }) {
  return <p className={`acq-status acq-status--${statusKey}`}>{label}</p>;
}

export function BenefitDiscountBadge({
  discount,
  theme,
}: {
  discount: { lead?: string; value: string; suffix: string };
  theme: BenefitCardConfig["theme"];
}) {
  return (
    <p className="acq-pill" style={{ background: theme.pillBg, color: theme.pillColor }}>
      {discount.lead ? <span className="acq-pill__lead">{discount.lead}</span> : null}
      <strong>{discount.value}</strong>
      {discount.suffix ? (
        discount.suffix.includes(" + ") ? (
          <>
            <span>{discount.suffix.split(" + ")[0]}</span>
            <span className="acq-pill__note">+ {discount.suffix.split(" + ").slice(1).join(" + ")}</span>
          </>
        ) : (
          <span>{discount.suffix}</span>
        )
      ) : null}
    </p>
  );
}

function BenefitTitle({ title, lines }: { title: string; lines?: string[] }) {
  if (!lines?.length) return <>{title}</>;
  return (
    <>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </>
  );
}

export function BenefitArtworkImage({
  src,
  alt,
  priority = false,
}: {
  src: string;
  alt: string;
  priority?: boolean;
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}

export function FeaturedBenefitCard({ card }: { card: BenefitCardModel }) {
  const { config } = card;
  return (
    <article
      className={`acq-feature acq-feature--${config.promotionType.toLowerCase()}`}
      style={{ ["--acq-wash" as string]: config.theme.wash }}
    >
      <div className="acq-feature__copy">
        <BenefitStatus statusKey={card.statusKey} label={card.statusLabel} />
        <div className="acq-feature__heading">
          <span className="acq-feature__icon" style={{ background: config.theme.iconBg, color: config.theme.iconColor }} aria-hidden>
            <Icon name={config.theme.icon} className="acq-feature__glyph" />
          </span>
          <h2>
            <BenefitTitle title={config.title} lines={config.titleLines} />
          </h2>
        </div>
        {card.discount ? <BenefitDiscountBadge discount={card.discount} theme={config.theme} /> : null}
        <p className="acq-feature__text">{card.description}</p>
        {card.progressNote ? <p className="acq-feature__progress">{card.progressNote}</p> : null}
        {card.conditions ? (
          <details className="acq-feature__conditions">
            <summary>
              <Icon name="chevronDown" className="acq-feature__chevron" />
              Full conditions
            </summary>
            <p>{card.conditions}</p>
          </details>
        ) : null}
        {card.href && card.actionLabel ? (
          <Link href={card.href} className="acq-feature__action">
            {card.actionLabel}
            <Icon name="arrowRight" className="acq-feature__arrow" />
          </Link>
        ) : null}
      </div>
      <div className="acq-feature__media">
        <BenefitArtworkImage src={config.image} alt={config.imageAlt} />
      </div>
    </article>
  );
}

export function SecondaryBenefitCard({ card }: { card: BenefitCardModel }) {
  const { config } = card;
  return (
    <article className={`acq-secondary acq-secondary--${config.promotionType.toLowerCase()}`}>
      <BenefitStatus statusKey={card.statusKey} label={card.statusLabel} />
      <div className="acq-secondary__heading">
        <span className="acq-secondary__icon" style={{ background: config.theme.iconBg, color: config.theme.iconColor }} aria-hidden>
          <Icon name={config.theme.icon} className="acq-secondary__glyph" />
        </span>
        <div>
          <h3>
            <BenefitTitle title={config.title} lines={config.titleLines} />
          </h3>
          <p className="acq-secondary__label" style={{ background: config.theme.pillBg, color: config.theme.pillColor }}>
            {card.description}
          </p>
        </div>
      </div>
      <div className="acq-secondary__media" style={{ background: config.theme.wash }}>
        <BenefitArtworkImage src={config.image} alt={config.imageAlt} />
      </div>
    </article>
  );
}

export function BenefitsHero() {
  return (
    <section className="acq-hero" aria-labelledby="acq-hero-title">
      <BenefitArtworkImage
        src="/acquisition-benefits/00-hero.webp"
        alt="A turquoise Half-Sphere glass sculpture by Simon Berger on an ivory pedestal"
        priority
      />
      <div className="acq-hero__veil" aria-hidden />
      <div className="acq-benefit-shell acq-hero__inner">
        <div className="acq-hero__copy">
          <p className="acq-hero__eyebrow">
            <span>Exceptional acquisition opportunities</span>
          </p>
          <h1 id="acq-hero-title">More Reasons to Make It Yours.</h1>
          <p className="acq-hero__lede">
            Discover thoughtfully considered privileges designed to bring extraordinary art closer to you.
          </p>
        </div>
      </div>
    </section>
  );
}

export function PersonalizedBenefitsBanner({
  signedIn,
  firstAcquisitionEligible,
  firstAcquisitionLive,
  streakDays,
  entitlementCount,
}: {
  signedIn: boolean;
  firstAcquisitionEligible: boolean;
  firstAcquisitionLive: boolean;
  streakDays: number;
  entitlementCount: number;
}) {
  return (
    <section className="acq-personal" aria-labelledby="acq-personal-title">
      <span className="acq-personal__icon" aria-hidden>
        <Icon name="userRound" className="acq-personal__glyph" />
      </span>
      <div className="acq-personal__copy">
        <h2 id="acq-personal-title">{signedIn ? "Your collector benefits" : "Explore your personal benefits"}</h2>
        {signedIn ? (
          <p>
            {firstAcquisitionLive
              ? firstAcquisitionEligible
                ? "Your account has no completed acquisition, so the first-acquisition privilege may apply when you purchase."
                : "Your account already has a completed acquisition, so the first-acquisition privilege is not available."
              : "The first-acquisition privilege is not currently published."}{" "}
            Seven Days of Art streak: {streakDays} day{streakDays === 1 ? "" : "s"}. Active rewards: {entitlementCount}.
          </p>
        ) : (
          <p>Sign in to view available collector benefits, tailored offers, and updates.</p>
        )}
      </div>
      <Link href={signedIn ? "/account/benefits" : "/login?next=/acquisition-benefits"} className="acq-personal__cta">
        {signedIn ? "View my benefits" : "Sign in"}
      </Link>
    </section>
  );
}

export function CollectionCallToAction() {
  return (
    <section className="acq-cta" aria-labelledby="acq-cta-title">
      <h2 id="acq-cta-title">Find the work that speaks to you</h2>
      <span className="acq-cta__rule" aria-hidden />
      <div className="acq-cta__actions">
        <Link href="/works" className="acq-cta__primary">
          Explore works
          <Icon name="arrowRight" className="acq-cta__arrow" />
        </Link>
        <Link href="/commissions" className="acq-cta__secondary">
          Commission an artwork
        </Link>
      </div>
    </section>
  );
}

export function toBenefitCardModel(input: {
  id: string;
  config: BenefitCardConfig;
  effective: string;
  storedStatus: string;
  discountType: string;
  discountValue: number;
  signedIn: boolean;
  href: string | null;
  complimentaryShipping?: boolean;
  progressNote?: string | null;
  conditions?: string | null;
}): BenefitCardModel {
  const status = benefitStatusLabel(input.effective, input.storedStatus);
  const live = input.effective === "ACTIVE";
  const actionLabel = live
    ? !input.signedIn && input.config.guestActionLabel
      ? input.config.guestActionLabel
      : input.config.actionLabel || null
    : null;
  const statusKey = status.key as BenefitCardModel["statusKey"];
  const description =
    input.config.kind === "featured"
      ? featuredBenefitDescription(
          input.config.promotionType,
          input.discountValue,
          input.config.description,
          Boolean(input.complimentaryShipping),
        )
      : secondaryBenefitLabel(
          input.config.promotionType,
          statusKey,
          input.discountType,
          input.discountValue,
          input.config.description,
        );
  return {
    id: input.id,
    config: input.config,
    statusKey,
    statusLabel: status.label,
    discount: benefitDiscountLabel(
      input.config.promotionType,
      input.discountType,
      input.discountValue,
      Boolean(input.complimentaryShipping),
    ),
    description,
    conditions: input.conditions || null,
    href: live && actionLabel ? input.href : null,
    actionLabel: live ? actionLabel : null,
    progressNote: input.progressNote || null,
  };
}
