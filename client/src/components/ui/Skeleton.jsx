// Loading placeholders. They copy the shape of the real content, so the page does not jump when data arrives.
export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-control bg-sunken ${className}`}
    />
  );
}

export function SkeletonLines({ lines = 3, className = '' }) {
  return (
    <div aria-hidden="true" className={`space-y-2.5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

// A card-shaped block, used for trip cards and side panels
export function SkeletonCard({ className = 'h-36' }) {
  return <Skeleton className={`rounded-card ${className}`} />;
}

// Rows like the itinerary, expense and settle lists
export function SkeletonList({ rows = 4 }) {
  return (
    <div
      aria-hidden="true"
      className="divide-y divide-line rounded-card border border-line bg-surface"
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div role="status" aria-label="Loading trip">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-4 h-8 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-48 max-w-full" />
      <Skeleton className="mt-8 h-9 w-full max-w-sm" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <SkeletonList rows={3} />
        <SkeletonCard className="hidden h-96 lg:block" />
      </div>
    </div>
  );
}
