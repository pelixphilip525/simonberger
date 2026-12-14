import { PageHero } from "@/components/ui";

const intro =
  "Original glass portraits, sculptures, and panels from the studio archive. Listed works can be purchased directly; use Customize to tailor an existing piece.";

export default function WorksLoading() {
  return (
    <div className="works-page mx-auto max-w-page px-page-x" aria-busy="true">
      <PageHero kicker="Collection" title="Works" text={intro} />
      <div className="works-filter works-filter--loading" aria-hidden />
      <div className="page-transition-skeleton__grid" aria-hidden>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="page-transition-skeleton__card">
            <div className="page-transition-skeleton__media" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading works</span>
    </div>
  );
}
