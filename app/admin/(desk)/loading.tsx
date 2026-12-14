export default function AdminDeskLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-live="polite">
      <header className="space-y-3">
        <div className="h-3 w-28 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
        <div className="h-10 w-56 max-w-full rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
        <div className="h-4 w-full max-w-xl rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="rounded-[14px] border border-[#DEDAD4] bg-[#FAF7F3] p-5">
            <div className="h-3 w-20 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
            <div className="mt-4 h-8 w-16 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
            <div className="mt-3 h-3 w-28 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3]">
        <div className="border-b border-[#DEDAD4] px-6 py-4">
          <div className="h-3.5 w-32 rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
        </div>
        <div className="divide-y divide-[#DEDAD4]">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex items-center gap-4 px-6 py-4">
              <div className="h-12 w-12 shrink-0 rounded-[8px] bg-[#EAE6E1] motion-safe:animate-pulse" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-40 max-w-full rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
                <div className="h-3 w-64 max-w-full rounded bg-[#EAE6E1] motion-safe:animate-pulse" />
              </div>
              <div className="h-8 w-20 rounded-[8px] bg-[#EAE6E1] motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading studio desk</span>
    </div>
  );
}
