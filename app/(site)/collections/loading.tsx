import { PageHero } from "@/components/ui";

export default function CollectionsLoading() {
  return (
    <div className="collections-page mx-auto max-w-page px-page-x py-6" aria-busy="true">
      <PageHero
        kicker="Collections"
        title="Curated Collections"
        text="Portraits, sculptures, installations, and editioned works when the studio publishes them."
      />
      <div className="page-transition-skeleton__grid mx-auto max-w-[1100px] md:!grid-cols-2" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="page-transition-skeleton__card">
            <div className="page-transition-skeleton__media" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading collections</span>
    </div>
  );
}
