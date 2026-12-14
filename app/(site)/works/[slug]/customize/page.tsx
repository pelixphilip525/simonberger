import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession, readGuestKey } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { toDraft } from "@/lib/commissions";
import { mediaUrl } from "@/lib/files";
import { formatDimensions } from "@/lib/utils";
import { getActivePricingRules } from "@/lib/commission-pricing";
import { Icon } from "@/components/icons";
import { CommissionWizard } from "@/components/commission-wizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customize this work" };

export default async function CustomizeWorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  const guest = await readGuestKey();
  const settings = await getSettings();

  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
  if (!product) notFound();

  const [draftRows, options, addresses, pricingRules] = await Promise.all([
    prisma.commission.findMany({
      where: {
        status: "DRAFT",
        ...(session ? { userId: session.id } : guest ? { guestKey: guest } : { id: "__none__" }),
      },
      include: { uploads: { orderBy: { createdAt: "asc" } } },
      orderBy: { updatedAt: "desc" },
      take: 12,
    }),
    prisma.commissionOption.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    session
      ? prisma.address.findMany({ where: { userId: session.id }, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
    getActivePricingRules(),
  ]);

  const draft =
    draftRows.find((row) => {
      const config = (row.configuration || {}) as Record<string, string>;
      return config.sourceProductId === product.id || config.sourceProductSlug === product.slug;
    }) || null;

  const image = product.images[0];
  const sourceWork = {
    id: product.id,
    slug: product.slug,
    title: product.title,
    category: product.category.name,
    material: product.material,
    dimensions: formatDimensions(product),
    priceCents: product.priceCents,
    image: image ? mediaUrl(image.storageKey) : null,
  };

  const artworkImages: Record<string, string> = {
    "framed portrait": sourceWork.image || "/images/commissions/inspiration.jpg",
    "glass sculpture": sourceWork.image || "/images/commissions/composition.jpg",
    "glass panel": sourceWork.image || "/images/commissions/proposal.jpg",
    "installation or special project": sourceWork.image || "/images/commissions/realization.jpg",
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
            <Link href="/works" className="cm-breadcrumb__link">
              Works
            </Link>
          </li>
          <li className="cm-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <Link href={`/works/${product.slug}`} className="cm-breadcrumb__link">
              {product.title}
            </Link>
          </li>
          <li className="cm-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <span className="cm-breadcrumb__current" aria-current="page">
              Customize
            </span>
          </li>
        </ol>
      </nav>

      <header className="cm-hero">
        <p className="cm-hero__kicker">
          <span>Customize an existing work</span>
          <span className="cm-hero__rule" aria-hidden />
        </p>
        <h1 className="cm-hero__title">Tailor {product.title}</h1>
        <p className="cm-hero__lede">
          Request adaptations to this catalogue piece — not a brand-new commission from scratch.
        </p>
        <p className="cm-hero__desc">
          Follow the same studio brief steps as Commission a Work. The difference: every step is about modifying{" "}
          {product.title} to your requirements.
        </p>
      </header>

      <CommissionWizard
        initial={null}
        availableDraft={draft ? toDraft(draft) : null}
        draftCount={draftRows.length}
        options={options}
        chargeRateCard={settings.commissions.chargeRateCard}
        userPrefill={userPrefill}
        savedAddresses={savedAddresses}
        artworkImages={artworkImages}
        pricingRules={pricingRules}
        sourceWork={sourceWork}
      />
    </div>
  );
}
