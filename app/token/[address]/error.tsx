"use client";

import Link from "next/link";

export default function TokenError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="max-w-2xl mx-auto px-6 py-16 text-center space-y-4">
      <h2 className="font-editorial text-2xl font-semibold">
        Unable to load forensic report
      </h2>
      <p className="text-sm text-[var(--text-secondary)]">
        {error.message || "Upstream data providers may be temporarily unreachable."}
      </p>
      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--text-primary)] text-[var(--bg-primary)] cursor-pointer"
        >
          Retry
        </button>
        <Link
          href="/"
          className="px-4 py-2 rounded-full text-xs font-medium border editorial-divider"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
