import Link from "next/link";
import { AlertTriangle, ShieldAlert } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t vamp-divider bg-[var(--bg-card)] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#4ADE80]" />
              <span className="font-extrabold text-sm text-[var(--text-primary)]">
                About Our Website — VAMPFinder
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              VAMPFinder is a Solana token forensic terminal surfacing people &amp;
              faces behind the coin, X username rename checks, creator wallet prior
              launches, ticker duplicacy, and DEX order-flow telemetry.
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Future multi-chain roadmap: Base, Ethereum, BNB Chain, and Sui.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Navigation
            </p>
            <ul className="grid grid-cols-2 gap-1.5 text-xs text-[var(--text-secondary)]">
              <li>
                <Link href="/" className="hover:text-[#4ADE80] transition-colors">
                  Scanner Home (/)
                </Link>
              </li>
              <li>
                <Link href="/stream" className="hover:text-[#00ff88] transition-colors">
                  Live Scanned Stream
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-[#00ff88] transition-colors">
                  Safety Guides
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#00ff88] transition-colors">
                  About VAMPFinder
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="hover:text-[#4ADE80] transition-colors">
                  Scoring &amp; Methodology
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-[#4ADE80] transition-colors">
                  Disclaimer &amp; Data
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#F59E0B]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Available Data Only — No Guarantee</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              VAMPFinder only displays public data available at scan time with no
              guarantee of accuracy, completeness, liquidity safety, or future token
              performance. Nothing here is financial advice.
            </p>
          </div>
        </div>

        <div className="border-t vamp-divider pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>VAMPFinder · Solana Token Forensic Terminal</span>
          <span className="font-mono-data">SQLite Local Store: vampfinder.db · $0 Public APIs</span>
        </div>
      </div>
    </footer>
  );
}
