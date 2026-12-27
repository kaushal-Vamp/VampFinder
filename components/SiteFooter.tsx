import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t vamp-divider bg-[var(--bg-card)] mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
          <ShieldAlert className="w-4 h-4 text-[#00ff88] shrink-0" />
          <span>VAMPFinder · Solana Token Forensic Terminal</span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[var(--text-secondary)]"
        >
          <Link href="/" className="hover:text-[#00ff88] transition-colors">
            Scanner
          </Link>
          <Link href="/stream" className="hover:text-[#00ff88] transition-colors">
            Live Stream
          </Link>
          <Link href="/guides" className="hover:text-[#00ff88] transition-colors">
            Guides
          </Link>
          <Link href="/methodology" className="hover:text-[#00ff88] transition-colors">
            Methodology
          </Link>
          <Link href="/about" className="hover:text-[#00ff88] transition-colors">
            About
          </Link>
          <Link href="/disclaimer" className="hover:text-[#00ff88] transition-colors">
            Disclaimer
          </Link>
        </nav>
      </div>
    </footer>
  );
}
