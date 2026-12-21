import nextDynamic from "next/dynamic";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getCachedAnnouncement } from "@/lib/acquisition-benefits";
import { Providers } from "@/components/providers";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { AnnouncementBar } from "@/components/announcement-bar";
import { UserLiveSync } from "@/components/user-live-sync";
import { UserVisitTracker } from "@/components/user-visit-tracker";
import { LoadingGateProvider } from "@/components/loading-gate";
import { ResponsiveProvider } from "@/components/responsive-provider";
import type { Metadata } from "next";

const Modals = nextDynamic(() => import("@/components/modals").then((mod) => mod.Modals));

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = `${settings.brand.name} ${settings.brand.studio}`;
  return {
    title: { default: title, template: `%s · ${settings.brand.name}` },
    description: settings.homepage.heroText.replace(/\s+/g, " "),
    openGraph: {
      title,
      description: settings.homepage.heroText.replace(/\s+/g, " "),
      images: [{ url: "/media/archive/WORKS/Jupiter_web.webp", alt: "Jupiter, a glass portrait" }],
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [session, settings, announcement] = await Promise.all([
    getSession(),
    getSettings(),
    getCachedAnnouncement().catch(() => null),
  ]);
  const user = session
    ? {
        id: session.id,
        email: session.email,
        name: session.name,
        role: session.role,
        phone: session.phone,
        avatarUrl: session.avatarUrl,
        emailVerified: session.emailVerified,
      }
    : null;
  return (
    <Providers user={user}>
      <ResponsiveProvider>
        <LoadingGateProvider>
          <AnnouncementBar initial={announcement} />
          <Header brand={settings.brand} />
          <main id="content" className="overflow-x-clip">
            {children}
          </main>
          <Footer brand={settings.brand} contact={settings.contact} social={settings.social} blurb={settings.homepage.footerText} />
          <Modals />
          <UserLiveSync enabled={Boolean(user)} />
          <UserVisitTracker enabled />
        </LoadingGateProvider>
      </ResponsiveProvider>
    </Providers>
  );
}
