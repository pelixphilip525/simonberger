/** Placeholder artwork cards while catalog JSON arrives — layout first, photos later. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="artwork-gallery" aria-busy="true" aria-label="Loading works">
      <div className="artwork-grid">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="artwork-card page-transition-skeleton__card" aria-hidden>
            <div className="artwork-card__media">
              <div className="page-transition-skeleton__media" style={{ aspectRatio: "1 / 1", borderRadius: 8 }} />
            </div>
            <div className="artwork-card__body">
              <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
              <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
              <span className="page-transition-skeleton__line" style={{ width: "70%", marginTop: 14 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
