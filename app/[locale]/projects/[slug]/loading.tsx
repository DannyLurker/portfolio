export default function Loading() {
  return (
    <div className="folio flex-1" aria-busy="true">
      <div className="case-study motion-safe:animate-pulse" aria-hidden="true">
        <div className="h-11 w-32 rounded bg-[#edf1f6]" />
        <div className="case-study-header">
          <div className="mb-4 h-5 w-36 rounded bg-[#edf1f6]" />
          <div className="h-12 w-4/5 rounded bg-[#edf1f6] md:h-24" />
          <div className="mt-5 h-6 w-3/4 rounded bg-[#edf1f6]" />
          <div className="mt-2 h-6 w-1/2 rounded bg-[#edf1f6]" />
        </div>
        <div className="aspect-video bg-[#edf1f6]" />
      </div>
    </div>
  );
}
