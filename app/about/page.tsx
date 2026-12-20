import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="vamp-card rounded-xl p-6 sm:p-8 space-y-5">
        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30">
          About VAMPFinder
        </span>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          Solana Token Forensics Built for Fast Pre-Buy Verification
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          VAMPFinder organizes public on-chain, social, creator-wallet, and DEX
          order-flow signals into a strict 4-section forensic report so traders can
          spot recycled identities, X username renames, copycat launches, and
          coordinated Block-0 bundles before committing capital.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="rounded-xl vamp-inner p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-[#4ADE80]">
              01 · People &amp; Faces Behind the Coin
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Surfaces publicly attributed contributors, role labels, verification
              badges, and the Creator Wallet funding profile.
            </p>
          </div>
          <div className="rounded-xl vamp-inner p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-[#4ADE80]">
              02 · Social Proofs &amp; X Rename Check
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Checks all 8 social channels, detects links recycled from prior coins in{" "}
              <code className="font-mono-data">vampfinder.db</code>, and flags X
              username rename history and fresh RDAP domains.
            </p>
          </div>
          <div className="rounded-xl vamp-inner p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-[#4ADE80]">
              03 · Dev Wallet Prior-Launch History
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Verifies whether the creator wallet has launched tokens before, computes
              Creator Rug Rate %, and falls back to Solana RPC signature checks.
            </p>
          </div>
          <div className="rounded-xl vamp-inner p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-[#4ADE80]">
              04 · Token Duplicacy &amp; Order Flow
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Compares launch timestamps across matching tickers (Original vs. Copycat),
              inspects DEX Screener boost visibility, and measures buy pressure and
              micro-bot churn.
            </p>
          </div>
        </div>

        <div className="rounded-xl border vamp-divider bg-[var(--bg-canvas)] p-4 space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Multi-Chain Expansion Roadmap
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            VAMPFinder currently scans Solana SPL tokens live. Support for Base,
            Ethereum, BNB Chain, and Sui is planned for future releases.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2 rounded-lg bg-[#4ADE80] text-[#0E1014] text-xs font-extrabold"
          >
            Open VAMPFinder Terminal
          </Link>
        </div>
      </div>
    </div>
  );
}
