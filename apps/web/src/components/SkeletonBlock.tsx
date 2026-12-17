export function SkeletonBlock() {
  return (
    <div role="status" className="skeleton">
      <span className="sr-only">Loading service health…</span>
      <div className="panel" />
      <div className="cards grid">
        {Array.from({ length: 4 }, (_, i) => (
          <div className="panel" key={i} />
        ))}
      </div>
      <div className="panel" />
    </div>
  );
}
