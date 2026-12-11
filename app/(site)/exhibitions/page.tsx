import Link from "next/link";
import { getArchive } from "@/lib/archive";
import { Icon } from "@/components/icons";

export const metadata = { title: "Exhibitions" };

export default function ExhibitionsPage() {
  const entries = getArchive().filter((entry) => entry.kind === "exhibition");
  const [featured, ...rest] = entries;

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
            <span aria-current="page" className="font-medium text-[#103F38]">
              Exhibitions
            </span>
          </li>
        </ol>
      </nav>

      {/* Editorial Header */}
      <header className="mb-12 max-w-2xl">
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-medium uppercase tracking-[2.2px] text-[#103F38]">
            Exhibition Archive
          </span>
          <span className="h-px w-20 bg-[#DEDAD4]" aria-hidden />
        </div>
        <h1 className="mt-3.5 font-serif text-[clamp(36px,4.5vw,60px)] font-medium leading-[1.08] tracking-[-0.02em] text-[#171917]">
          Exhibitions
        </h1>
        <p className="mt-3 text-[15px] leading-[1.7] text-[#62645F]">
          Selected solo presentations, institutional installations, and gallery exhibitions. Venues are named only when recorded in the archival photograph.
        </p>
      </header>

      {/* Featured Lead Exhibition */}
      {featured && (
        <section className="mb-12">
          <Link
            href={`/exhibitions/${featured.slug}`}
            className="group grid overflow-hidden rounded-[18px] border border-[#DEDAD4] bg-[#FAF7F3] transition-all duration-300 hover:border-[#103F38]/40 hover:shadow-[0_14px_34px_rgba(23,25,23,0.06)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
          >
            <div className="p-3 sm:p-4">
              <div className="overflow-hidden rounded-[12px] bg-[#EAE6E1]">
                <img
                  src={featured.images[0]?.src}
                  alt={featured.images[0]?.alt || featured.title}
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#103F38]">
                  <span>Featured Exhibition</span>
                  {featured.year && (
                    <>
                      <span aria-hidden className="text-[#DEDAD4]">·</span>
                      <span className="text-[#62645F]">{featured.year}</span>
                    </>
                  )}
                </div>
                <h2 className="mt-3 font-serif text-[clamp(28px,3vw,40px)] font-medium leading-[1.15] text-[#171917] transition-colors group-hover:text-[#103F38]">
                  {featured.title}
                </h2>
                {featured.note && (
                  <p className="mt-3 text-[14.5px] leading-[1.7] text-[#62645F]">{featured.note}</p>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#DEDAD4] pt-5">
                <div className="text-[12.5px] text-[#62645F]">
                  {[featured.credit, `${featured.images.length} ${featured.images.length === 1 ? "photograph" : "photographs"}`]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#103F38] transition-transform duration-200 group-hover:translate-x-1">
                  <span>Explore Exhibition</span>
                  <Icon name="arrowRight" className="h-4 w-4" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Curated Gallery Grid */}
      {rest.length > 0 && (
        <section aria-label="More exhibitions">
          <div className="grid gap-8 md:grid-cols-2 lg:gap-10 xl:grid-cols-3">
            {rest.map((entry) => (
              <Link
                key={entry.slug}
                href={`/exhibitions/${entry.slug}`}
                className="group flex flex-col overflow-hidden rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#103F38]/40 hover:shadow-[0_12px_28px_rgba(23,25,23,0.06)]"
              >
                <div className="relative overflow-hidden rounded-[11px] bg-[#EAE6E1]">
                  <img
                    src={entry.images[0]?.src}
                    alt={entry.images[0]?.alt || entry.title}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <span className="absolute bottom-3 right-3 rounded-full bg-[#171917]/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                    {entry.images.length} {entry.images.length === 1 ? "photo" : "photos"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between px-1.5 pt-4 pb-1">
                  <div>
                    {entry.year && (
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62645F]">
                        {entry.year}
                      </p>
                    )}
                    <h2 className="mt-1 font-serif text-[24px] font-medium leading-[1.2] text-[#171917] transition-colors group-hover:text-[#103F38]">
                      {entry.title}
                    </h2>
                    {entry.credit && (
                      <p className="mt-1.5 text-[12.5px] text-[#62645F]">{entry.credit}</p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#DEDAD4]/80 pt-3.5 text-[12.5px] font-medium text-[#103F38]">
                    <span>View exhibition</span>
                    <Icon
                      name="arrowRight"
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
