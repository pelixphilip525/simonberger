import Link from "next/link";
import { notFound } from "next/navigation";
import { archiveBySlug } from "@/lib/archive";
import { Icon } from "@/components/icons";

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
    <div className="mx-auto max-w-page px-page-x py-12 sm:py-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-2 text-[13px] text-[#62645F]">
          <li>
            <Link href="/" className="transition-colors hover:text-[#103F38]">
              Home
            </Link>
          </li>
          <li aria-hidden className="flex items-center">
            <Icon name="chevronRight" className="h-3 w-3" />
          </li>
          <li>
            <Link href="/exhibitions" className="transition-colors hover:text-[#103F38]">
              Exhibitions
            </Link>
          </li>
          <li aria-hidden className="flex items-center">
            <Icon name="chevronRight" className="h-3 w-3" />
          </li>
          <li>
            <span aria-current="page" className="font-medium text-[#103F38]">
              {entry.title}
            </span>
          </li>
        </ol>
      </nav>

      {/* Editorial Exhibition Header */}
      <header className="mb-12 border-b border-[#DEDAD4] pb-8">
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-medium uppercase tracking-[2.2px] text-[#103F38]">
            Exhibition
          </span>
          <span className="h-px w-20 bg-[#DEDAD4]" aria-hidden />
        </div>
        <h1 className="mt-3.5 font-serif text-[clamp(34px,4.2vw,56px)] font-medium leading-[1.1] tracking-[-0.02em] text-[#171917]">
          {entry.title}
        </h1>
        {entry.note && (
          <p className="mt-3 max-w-2xl text-[15px] leading-[1.7] text-[#62645F]">{entry.note}</p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3 text-[12.5px] text-[#62645F]">
          {entry.year && (
            <span className="rounded-full border border-[#DEDAD4] bg-[#FAF7F3] px-3 py-1 font-medium text-[#171917]">
              {entry.year}
            </span>
          )}
          <span className="rounded-full border border-[#DEDAD4] bg-[#FAF7F3] px-3 py-1">
            {entry.images.length} {entry.images.length === 1 ? "photograph" : "photographs"}
          </span>
          {entry.credit && (
            <span className="rounded-full border border-[#DEDAD4] bg-[#FAF7F3] px-3 py-1">
              Credit: {entry.credit}
            </span>
          )}
        </div>
      </header>

      {/* Curated Editorial Plate Layout (alternating full-bleed hero plates & spaced 2-up pairs) */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-10">
        {entry.images.map((image, idx) => {
          const isWidePlate = entry.images.length === 1 || idx % 3 === 0;
          const plateNum = String(idx + 1).padStart(2, "0");

          return (
            <figure
              key={image.src}
              className={`group overflow-hidden rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-3 sm:p-4 ${
                isWidePlate ? "md:col-span-2" : ""
              }`}
            >
              <div className="overflow-hidden rounded-[10px] bg-[#EAE6E1]">
                <img
                  src={image.src}
                  alt={image.alt}
                  className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02] ${
                    isWidePlate ? "max-h-[680px] aspect-[16/10]" : "aspect-[4/3]"
                  }`}
                />
              </div>

              <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-[#62645F]">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#103F38]">
                  Plate {plateNum}
                </span>
                <span className="truncate">{image.credit || image.alt}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Footer Back Navigation */}
      <div className="mt-14 border-t border-[#DEDAD4] pt-8">
        <Link
          href="/exhibitions"
          className="inline-flex items-center gap-2 text-[14px] font-medium text-[#103F38] underline-offset-4 transition-colors hover:text-[#185349] hover:underline"
        >
          <span aria-hidden>←</span>
          <span>Back to all exhibitions</span>
        </Link>
      </div>
    </div>
  );
}
