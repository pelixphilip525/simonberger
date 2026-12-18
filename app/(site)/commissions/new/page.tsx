import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { toDraft } from "@/lib/commissions";
import { mediaUrl } from "@/lib/files";
import { getActivePricingRules } from "@/lib/commission-pricing";
import { Icon } from "@/components/icons";
import { CommissionWizard } from "@/components/commission-wizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your Portrait in Glass — Bespoke Commission" };

export default async function NewCommissionPage() {
  const session = await getSession();
  const settings = await getSettings();

  // Saved drafts are only recalled for registered collectors — guests always start fresh.
  const draftWhere = session
    ? { status: "DRAFT" as const, userId: session.id }
    : { status: "DRAFT" as const, id: "__none__" };

  const [existing, draftCount, options, addresses, portraitWork, sculptureWork, pricingRules] = await Promise.all([
    session
      ? prisma.commission.findFirst({
          where: draftWhere,
          include: { uploads: { orderBy: { createdAt: "asc" } } },
          orderBy: { updatedAt: "desc" },
        })
      : Promise.resolve(null),
    session ? prisma.commission.count({ where: draftWhere }) : Promise.resolve(0),
    prisma.commissionOption.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    session
      ? prisma.address.findMany({ where: { userId: session.id }, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
    prisma.product.findFirst({
      where: { published: true, category: { slug: "portraits" } },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findFirst({
      where: { published: true, category: { slug: "sculptures" } },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
      orderBy: { sortOrder: "asc" },
    }),
    getActivePricingRules(),
  ]);

  const artworkImages: Record<string, string> = {
    "framed portrait": portraitWork?.images[0]?.storageKey
      ? mediaUrl(portraitWork.images[0].storageKey)
      : "/images/commissions/inspiration.webp",
    "glass sculpture": sculptureWork?.images[0]?.storageKey
      ? mediaUrl(sculptureWork.images[0].storageKey)
      : "/images/commissions/composition.webp",
    "glass panel": "/images/commissions/proposal.webp",
    "installation or special project": "/images/commissions/realization.webp",
  };

  const userPrefill = session
    ? { name: session.name, email: session.email, phone: session.phone || "" }
    : null;

  const savedAddresses = addresses.map((addr) => ({
    id: addr.id,
    fullName: addr.fullName,
    phone: addr.phone || "",
    line1: addr.line1,
    line2: addr.line2 || "",
    city: addr.city,
    region: addr.region || "",
    postal: addr.postal || "",
    country: addr.country,
  }));

  return (
    <div className="cm-page page-shell">
      <nav className="cm-breadcrumb" aria-label="Breadcrumb">
        <ol className="cm-breadcrumb__list">
          <li>
            <Link href="/" className="cm-breadcrumb__link">
              Home
            </Link>
          </li>
          <li className="cm-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <Link href="/commissions" className="cm-breadcrumb__link">
              Commissions
            </Link>
          </li>
          <li className="cm-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <span className="cm-breadcrumb__current" aria-current="page">
              New Commission
            </span>
          </li>
        </ol>
      </nav>

      <header className="cm-hero">
        <p className="cm-hero__kicker">
          <span>Bespoke Commissions</span>
          <span className="cm-hero__rule" aria-hidden />
        </p>
        <h1 className="cm-hero__title">Your Portrait in Glass</h1>
        <p className="cm-hero__lede">A personal vision, transformed into a singular work of art.</p>
        <p className="cm-hero__desc">
          {session
            ? "Create your commission brief at your own pace. You can save your progress and return to it while it remains a draft."
            : "Create your commission brief at your own pace. Sign in or create an account to save a draft and continue it later."}
        </p>
      </header>

      <CommissionWizard
        initial={null}
        availableDraft={existing ? toDraft(existing) : null}
        draftCount={draftCount}
        options={options}
        chargeRateCard={settings.commissions.chargeRateCard}
        userPrefill={userPrefill}
        savedAddresses={savedAddresses}
        artworkImages={artworkImages}
        pricingRules={pricingRules}
      />
    </div>
  );
}
