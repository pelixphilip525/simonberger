"use client";

type AccountSkeletonKind =
  | "overview"
  | "benefits"
  | "balance"
  | "profile"
  | "addresses"
  | "calls"
  | "commissions"
  | "orders";

const ACCOUNT_PAGES: Record<string, { kind: AccountSkeletonKind; kicker?: string; title?: string; lede?: string; italic?: boolean }> = {
  "/account": {
    kind: "overview",
    kicker: "My Account",
    lede: "Manage your commissions, consultations, and personal details in one place.",
  },
  "/account/benefits": {
    kind: "benefits",
    title: "My Benefits",
    lede: "Personalized acquisition privileges based on your account activity. Monetary offers only apply when a campaign is published and you qualify.",
  },
  "/account/balance": { kind: "balance" },
  "/account/profile": {
    kind: "profile",
    kicker: "Account",
    title: "Profile",
    lede: "Keep your personal information up to date.",
    italic: true,
  },
  "/account/addresses": {
    kind: "addresses",
    kicker: "Account",
    title: "Addresses",
    lede: "Manage delivery destinations for future artwork shipments.",
  },
  "/account/calls": {
    kind: "calls",
    kicker: "Private Consultations",
    title: "Scheduled Calls",
    lede: "Track your private studio consultations, download calendar invites, or join confirmed calls.",
  },
  "/account/commissions": {
    kind: "commissions",
    kicker: "Account",
    title: "Commissions",
    lede: "Review your bespoke commission briefs and drafts.",
  },
  "/account/orders": {
    kind: "orders",
    kicker: "My Account",
    title: "Orders",
  },
};

function pageFor(pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/account";
  if (ACCOUNT_PAGES[path]) return ACCOUNT_PAGES[path];
  const match = Object.keys(ACCOUNT_PAGES)
    .filter((key) => key !== "/account" && path.startsWith(`${key}/`))
    .sort((a, b) => b.length - a.length)[0];
  return match ? ACCOUNT_PAGES[match] : ACCOUNT_PAGES["/account"];
}

function Block({ className = "" }: { className?: string }) {
  return <span className={`account-page-skeleton__block ${className}`.trim()} aria-hidden />;
}

function AccountHeader({
  kicker,
  title,
  lede,
  italic,
}: {
  kicker?: string;
  title?: string;
  lede?: string;
  italic?: boolean;
}) {
  return (
    <header className="account-header">
      {kicker ? (
        <p className="account-header__kicker">
          <span>{kicker}</span>
          <span className="account-header__rule" aria-hidden />
        </p>
      ) : null}
      {title ? <h1 className="account-header__title">{title}</h1> : <Block className="account-page-skeleton__title" />}
      {lede ? (
        <p className={italic ? "account-header__lede" : "account-header__subtitle"}>{lede}</p>
      ) : (
        <Block className="account-page-skeleton__lede" />
      )}
    </header>
  );
}

function FieldGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="account-page-skeleton__fields" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="account-page-skeleton__field">
          <Block className="account-page-skeleton__label" />
          <Block className="account-page-skeleton__input" />
        </div>
      ))}
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="account-card account-page-skeleton__card">{children}</section>;
}

function OverviewBody() {
  return (
    <>
      <div className="account-summary" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="account-stat account-page-skeleton__stat">
            <Block className="account-page-skeleton__stat-icon" />
            <div className="account-page-skeleton__stat-copy">
              <Block className="account-page-skeleton__stat-value" />
              <Block className="account-page-skeleton__stat-label" />
            </div>
          </div>
        ))}
      </div>
      <Card>
        <Block className="account-page-skeleton__card-title" />
        <div className="account-page-skeleton__rows">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="account-page-skeleton__row">
              <Block className="account-page-skeleton__row-main" />
              <Block className="account-page-skeleton__row-side" />
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

function BenefitsBody() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-hidden>
      {Array.from({ length: 4 }, (_, index) => (
        <article key={index} className="acq-benefit-card account-page-skeleton__benefit">
          <Block className="account-page-skeleton__icon" />
          <Block className="account-page-skeleton__card-title" />
          <Block className="account-page-skeleton__status" />
          <Block className="account-page-skeleton__line" />
          <Block className="account-page-skeleton__line account-page-skeleton__line--short" />
        </article>
      ))}
    </div>
  );
}

function BalanceBody() {
  return (
    <div className="space-y-8" aria-hidden>
      <section className="rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
        <Block className="account-page-skeleton__status" />
        <Block className="account-page-skeleton__amount" />
        <Block className="account-page-skeleton__line" />
        <Block className="account-page-skeleton__line account-page-skeleton__line--short" />
      </section>
      <section className="rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
        <Block className="account-page-skeleton__card-title" />
        <Block className="account-page-skeleton__line" />
        <FieldGrid count={4} />
        <Block className="account-page-skeleton__button" />
      </section>
      <section>
        <Block className="account-page-skeleton__card-title" />
        <div className="account-page-skeleton__rows">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="account-page-skeleton__row">
              <Block className="account-page-skeleton__row-main" />
              <Block className="account-page-skeleton__row-side" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ProfileBody() {
  return (
    <div className="account-profile-stack" aria-hidden>
      <Card>
        <Block className="account-page-skeleton__card-title" />
        <Block className="account-page-skeleton__line account-page-skeleton__line--short" />
        <FieldGrid count={6} />
        <Block className="account-page-skeleton__button" />
      </Card>
      <Card>
        <Block className="account-page-skeleton__card-title" />
        <Block className="account-page-skeleton__line" />
        <FieldGrid count={3} />
        <Block className="account-page-skeleton__button" />
      </Card>
    </div>
  );
}

function AddressesBody() {
  return (
    <div className="account-profile-stack" aria-hidden>
      <Card>
        <Block className="account-page-skeleton__card-title" />
        <div className="account-page-skeleton__address-grid">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="account-page-skeleton__address">
              <Block className="account-page-skeleton__line" />
              <Block className="account-page-skeleton__line" />
              <Block className="account-page-skeleton__line account-page-skeleton__line--short" />
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <Block className="account-page-skeleton__card-title" />
        <FieldGrid count={6} />
        <Block className="account-page-skeleton__button" />
      </Card>
    </div>
  );
}

function ListBody() {
  return (
    <Card>
      <div className="account-page-skeleton__rows" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="account-page-skeleton__row">
            <Block className="account-page-skeleton__row-main" />
            <Block className="account-page-skeleton__row-side" />
          </div>
        ))}
      </div>
    </Card>
  );
}

export function AccountPageSkeleton({ pathname }: { pathname: string }) {
  const page = pageFor(pathname);
  const benefits = page.kind === "benefits";

  return (
    <div className={`account-page-skeleton${benefits ? " space-y-8" : " account-overview"}`} aria-busy="true" aria-live="polite">
      {benefits ? (
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#171917]">{page.title}</h1>
          {page.lede ? <p className="mt-2 max-w-xl text-sm text-[#62645F]">{page.lede}</p> : null}
        </div>
      ) : page.kind === "balance" ? null : (
        <AccountHeader kicker={page.kicker} title={page.title} lede={page.lede} italic={page.italic} />
      )}

      {page.kind === "overview" ? <OverviewBody /> : null}
      {page.kind === "benefits" ? <BenefitsBody /> : null}
      {page.kind === "balance" ? <BalanceBody /> : null}
      {page.kind === "profile" ? <ProfileBody /> : null}
      {page.kind === "addresses" ? <AddressesBody /> : null}
      {page.kind === "calls" || page.kind === "commissions" || page.kind === "orders" ? <ListBody /> : null}

      <span className="sr-only">Loading page content</span>
    </div>
  );
}
