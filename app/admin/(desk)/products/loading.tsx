export default function ProductsLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] box-border" aria-busy="true" aria-label="Loading works catalogue">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-3">
          <div className="h-3 w-36 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
          <div className="h-12 w-44 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-[48px] w-full rounded-[10px] bg-[#EAE6E1] motion-safe:animate-pulse sm:w-[280px]" />
          <div className="h-[48px] w-[160px] rounded-[10px] bg-[#EAE6E1] motion-safe:animate-pulse" />
          <div className="h-[48px] w-[144px] rounded-[10px] bg-[#EAE6E1] motion-safe:animate-pulse" />
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3]">
        <div className="flex min-h-[54px] items-center border-b border-[#DEDAD4] px-6 py-4">
          <div className="h-3.5 w-24 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
        </div>
        <div className="divide-y divide-[#DEDAD4]">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="grid min-h-[96px] grid-cols-[72px_1fr_auto] items-center gap-5 px-6 py-3 lg:grid-cols-[minmax(220px,1.6fr)_minmax(130px,0.9fr)_minmax(150px,1fr)_minmax(140px,0.85fr)_92px_44px]"
            >
              <div className="flex items-center gap-4">
                <div className="h-[72px] w-[72px] shrink-0 rounded-[8px] bg-[#EAE6E1] motion-safe:animate-pulse" />
                <div className="h-6 w-32 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
              </div>
              <div className="hidden h-4 w-24 rounded bg-[#EAE6E1] motion-safe:animate-pulse lg:block" />
              <div className="hidden h-4 w-28 rounded bg-[#EAE6E1] motion-safe:animate-pulse lg:block" />
              <div className="hidden h-7 w-28 rounded-full bg-[#EAE6E1] motion-safe:animate-pulse lg:block" />
              <div className="h-[42px] w-[92px] rounded-[8px] bg-[#EAE6E1] motion-safe:animate-pulse" />
              <div className="hidden h-[44px] w-[44px] rounded-[8px] bg-[#EAE6E1] motion-safe:animate-pulse lg:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
