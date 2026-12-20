export function FeedSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="fintech-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--bg-subtle)]" />
              <div className="space-y-1.5">
                <div className="h-4 w-36 rounded bg-[var(--bg-subtle)]" />
                <div className="h-3 w-24 rounded bg-[var(--bg-subtle)]" />
              </div>
            </div>
            <div className="h-6 w-28 rounded-full bg-[var(--bg-subtle)]" />
          </div>
          <div className="h-3.5 w-full rounded bg-[var(--bg-subtle)]" />
        </div>
      ))}
    </div>
  );
}

export function ReportSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="fintech-card rounded-xl p-6 space-y-4">
        <div className="h-6 w-64 rounded bg-[var(--bg-subtle)]" />
        <div className="h-24 w-full rounded-lg bg-[var(--bg-subtle)]" />
      </div>
      {[1, 2, 3, 4].map((p) => (
        <div key={p} className="fintech-card rounded-xl p-6 space-y-4">
          <div className="h-5 w-56 rounded bg-[var(--bg-subtle)]" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="h-16 rounded-lg bg-[var(--bg-subtle)]" />
            <div className="h-16 rounded-lg bg-[var(--bg-subtle)]" />
            <div className="h-16 rounded-lg bg-[var(--bg-subtle)]" />
            <div className="h-16 rounded-lg bg-[var(--bg-subtle)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
