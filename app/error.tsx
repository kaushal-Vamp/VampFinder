"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-5">
      <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
        Something interrupted the forensic desk
      </h2>
      <p className="text-sm text-[var(--text-secondary)]">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--text-primary)] text-[var(--bg-primary)] cursor-pointer"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="px-4 py-2 rounded-full text-xs font-medium border editorial-divider text-[var(--text-secondary)]"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
