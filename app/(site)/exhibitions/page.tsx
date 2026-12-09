import Link from "next/link";
import { getArchive } from "@/lib/archive";
import { PageHero } from "@/components/ui";

export const metadata = { title: "Exhibitions" };

export default function ExhibitionsPage() {
  const entries = getArchive().filter((entry) => entry.kind === "exhibition");
  return (
    <div className="mx-auto max-w-page px-page-x py-12">
      <PageHero kicker="Archive" title="Exhibitions" text="Venues are named only when the photograph’s filename records them." />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => (
          <Link key={entry.slug} href={`/exhibitions/${entry.slug}`} className="block">
            <img src={entry.images[0]?.src} alt={entry.images[0]?.alt || entry.title} className="aspect-[4/3] w-full object-cover" />
            <h2 className="mt-3 font-serif text-2xl">{entry.title}</h2>
            <p className="text-xs text-stone">{[entry.year, entry.credit, `${entry.images.length} photographs`].filter(Boolean).join(" · ")}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
