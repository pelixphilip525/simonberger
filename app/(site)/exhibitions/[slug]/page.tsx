import { notFound } from "next/navigation";
import { archiveBySlug } from "@/lib/archive";
import { PageHero } from "@/components/ui";

export function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return params.then(async ({ slug }) => {
    const entry = archiveBySlug(slug);
    return { title: entry?.title || "Archive" };
  });
}

export default async function ExhibitionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = archiveBySlug(slug);
  if (!entry || entry.kind !== "exhibition") notFound();
  return (
    <div className="mx-auto max-w-page px-page-x py-12">
      <PageHero kicker="Exhibition" title={entry.title} text={entry.note} />
      {entry.credit && <p className="-mt-2 mb-8 text-sm text-stone">Photograph credit: {entry.credit}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {entry.images.map((image) => (
          <figure key={image.src}>
            <img src={image.src} alt={image.alt} className="w-full object-cover" />
            {image.credit && <figcaption className="mt-2 text-xs text-stone">{image.credit}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}
