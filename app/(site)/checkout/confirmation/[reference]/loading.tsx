export default function ConfirmationLoading() {
  return (
    <div className="min-h-[70vh] bg-[#F5F0EB]" aria-busy="true" aria-label="Loading order details">
      <div className="mx-auto box-border w-full max-w-[1120px] px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pt-12">
        <div className="mx-auto w-full max-w-[1040px] animate-pulse">
          <div className="flex flex-col items-center">
            <div className="h-3 w-40 rounded bg-[#E4DFD8]" />
            <div className="mt-5 h-12 w-72 max-w-full rounded bg-[#E4DFD8]" />
            <div className="mt-4 h-4 w-96 max-w-full rounded bg-[#EAE6E1]" />
          </div>

          <div className="mt-9 grid grid-cols-1 gap-3 lg:grid-cols-7">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={index} className="h-[108px] rounded-[12px] border border-[#DEDAD4] bg-[#F0EDE7]" />
            ))}
          </div>

          <div className="mt-8 flex min-h-[144px] items-center gap-6 rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3] p-6">
            <div className="h-[112px] w-[112px] shrink-0 rounded-[10px] bg-[#EAE6E1]" />
            <div className="flex-1 space-y-3">
              <div className="h-8 w-48 rounded bg-[#E4DFD8]" />
              <div className="h-4 w-32 rounded bg-[#EAE6E1]" />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-12 border-b border-[#DEDAD4] bg-transparent" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
