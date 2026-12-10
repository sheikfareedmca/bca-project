export function CardSkeletons({ count = 6 }) {
  return (
    <div className="row g-4">
      {Array.from({ length: count }).map((_, index) => (
        <div className="col-md-6 col-lg-4" key={index}>
          <div className="skeleton skeleton-card" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="p-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div className="d-flex gap-3 align-items-center mb-3" key={index}>
          <div className="skeleton" style={{ width: 46, height: 36 }} />
          <div className="flex-grow-1">
            <div className="skeleton skeleton-line" style={{ width: '55%' }} />
            <div className="skeleton skeleton-line" style={{ width: '35%', height: 9 }} />
          </div>
          <div className="skeleton" style={{ width: 82, height: 26, borderRadius: 99 }} />
        </div>
      ))}
    </div>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="d-flex align-items-center justify-content-center gap-3 py-5">
      <span className="spinner-border spinner-border-sm" style={{ color: '#a8842b' }} role="status" />
      <span className="text-muted small">{label}…</span>
    </div>
  );
}
