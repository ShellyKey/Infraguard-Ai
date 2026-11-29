export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl p-5 ${className}`}
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div className="skeleton h-3.5 w-1/3 mb-4 rounded" />
      <div className="skeleton h-8 w-1/2 mb-3 rounded" />
      <div className="skeleton h-2.5 w-2/3 rounded" />
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div className="h-12" style={{ background: 'var(--bg-elevated)' }} />
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex gap-4 px-5 py-3.5"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div className="skeleton h-5 w-16 rounded-full" />
          <div className="skeleton h-4 w-20 rounded" />
          <div className="skeleton h-4 flex-1 rounded" />
          <div className="skeleton h-4 w-32 rounded" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonGauge({ size = 200 }: { size?: number }) {
  return (
    <div
      className="skeleton rounded-full"
      style={{ width: size, height: size }}
    />
  );
}
