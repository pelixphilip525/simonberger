import Link from "next/link";
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/files";
import { getArchive } from "@/lib/archive";
import { PageHero } from "@/components/ui";
import { ProgressiveImage } from "@/components/progressive-image";

export const revalidate = 60;
export const preferredRegion = "sin1";
export const metadata = { title: "Collections" };

function getPublishedCollections() {
  return cached("catalog:collections", 30_000, () =>
    prisma.collection.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" } }),
  );
}

export default async function CollectionsPage() {
  const collections = await getPublishedCollections();
  const installation = getArchive().find((entry) => entry.kind === "public")?.images[0]?.src;
  return (
    <div className="collections-page mx-auto max-w-page px-page-x py-6">
      <PageHero kicker="Collections" title="Curated Collections" text="Portraits, sculptures, installations, and editioned works when the studio publishes them." />
      <div className="mx-auto grid max-w-[1100px] gap-6 md:grid-cols-2">
        {collections.map((collection) => {
          const src = collection.coverKey ? mediaUrl(collection.coverKey) : collection.slug === "installations" ? installation : null;
          return (
            <Link
              key={collection.id}
              href={`/collections/${collection.slug}`}
              prefetch={false}
              className="group relative aspect-[4/5] w-full overflow-hidden bg-sand"
            >
              {src && (
                <ProgressiveImage
                  src={src}
                  alt={collection.title}
                  className="absolute inset-0 h-full w-full object-cover object-center transition duration-700 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent p-8 pt-20">
                <span className="block font-serif text-4xl text-white">{collection.title}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
