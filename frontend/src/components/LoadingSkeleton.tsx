export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="Maʼlumotlar yuklanmoqda"
    >
      <div className="h-32 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 rounded-2xl bg-white border border-slate-200/80 animate-pulse"
        />
      ))}
    </div>
  );
}
