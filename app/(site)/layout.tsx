import nextDynamic from "next/dynamic";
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
import { RoutePrefetcher } from "@/components/route-prefetcher";
import { RouteProgress } from "@/components/route-progress";
import type { Metadata } from "next";

const Modals = nextDynamic(() => import("@/components/modals").then((mod) => mod.Modals));

/** Public chrome is cacheable. Account identity is loaded by the client from a private API. */
export const revalidate = 60;
export const preferredRegion = "sin1";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = `${settings.brand.name} ${settings.brand.studio}`;
  return {
    title: { default: title, template: `%s · ${settings.brand.name}` },
    description: settings.homepage.heroText.replace(/\s+/g, " "),
    openGraph: {
      title,
      description: settings.homepage.heroText.replace(/\s+/g, " "),
      images: [{ url: "/media/archive/WORKS/Jupiter_web.webp?v=20261222", alt: "Jupiter, a glass portrait" }],
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, announcement] = await Promise.all([
    getSettings(),
    getCachedAnnouncement().catch(() => null),
  ]);
  return (
    <Providers user={null}>
      <ResponsiveProvider>
        <LoadingGateProvider>
          <RouteProgress />
          <RoutePrefetcher />
          <AnnouncementBar initial={announcement} />
          <Header brand={settings.brand} />
          <main id="content" className="overflow-x-clip">
            {children}
          </main>
          <Footer brand={settings.brand} contact={settings.contact} social={settings.social} blurb={settings.homepage.footerText} />
          <Modals />
          <UserLiveSync />
          <UserVisitTracker enabled />
        </LoadingGateProvider>
      </ResponsiveProvider>
    </Providers>
  );
}
