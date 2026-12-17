export function SkeletonBlock() {
  return (
    <div role="status" className="grid gap-section">
      <span className="sr-only">Loading service health…</span>
      <div className="panel bg-skeleton min-h-12" />
      <div className="cards grid grid-cols-2 lg:grid-cols-4 gap-section">
        {Array.from({ length: 4 }, (_, i) => (
          <div className="panel bg-skeleton min-h-30" key={i} />
        ))}
      </div>
      <div className="panel bg-skeleton min-h-108" />
    </div>
  );
}
