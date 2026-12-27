import Link from "next/link";
import {
  Activity,
  ArrowRight,
  GitBranch,
  History,
  ShieldCheck,
  Users,
} from "lucide-react";

const CHECKS = [
  {
    number: "01",
    icon: Users,
    title: "People & Faces",
    description:
      "Surfaces publicly attributed contributors, role labels, verification status, and the deploying Creator Wallet funding profile—flagging anonymous teams when zero real people are linked.",
  },
  {
    number: "02",
    icon: History,
    title: "Social Proofs & X Renames",
    description:
      "Inspects all 8 official social channels, flags links recycled from previously scanned tokens, checks website domain registration age via RDAP, and exposes X (Twitter) username rename checks.",
  },
  {
    number: "03",
    icon: GitBranch,
    title: "Dev Wallet History",
    description:
      "Checks whether the creator wallet has launched prior tokens, calculates survival vs. dead/rug rates when records exist, and queries live Solana RPC signature history for wallet age and activity.",
  },
  {
    number: "04",
    icon: Activity,
    title: "Duplicacy & Order Flow",
    description:
      "Compares launch timestamps across matching tickers to separate earliest originals from copycats, evaluates DEX Screener boost visibility, tracks 5m–24h volume, buy pressure, and micro-bot churn.",
  },
];

const ROADMAP = ["Base", "Ethereum", "BNB Chain", "Sui"];

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 overflow-x-hidden">
      {/* Intro */}
      <section className="vamp-card rounded-2xl p-5 sm:p-8 space-y-4 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-data font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          About VAMPFinder
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          On-Chain Forensics Built for Fast Pre-Buy Verification
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          VAMPFinder is a Solana token forensic terminal designed to help traders
          spot rug pulls, recycled social identities, copycat launches, and
          suspicious wallet clusters in seconds—before committing capital.
          Instead of burying risk signals across five different tabs, every scan
          produces one scannable 4-section verdict backed by live public data.
        </p>
      </section>

      {/* 4 Forensic Checks */}
      <section className="space-y-3">
        <h2 className="text-xs font-mono-data font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
          The 4 Forensic Checks
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHECKS.map((check) => {
            const Icon = check.icon;
            return (
              <div
                key={check.number}
                className="vamp-card rounded-2xl p-5 space-y-2.5 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-data text-xs font-bold text-[#00ff88]">
                    CHECK {check.number}
                  </span>
                  <Icon className="w-4 h-4 text-[#00ff88] shrink-0" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {check.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {check.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Built by Kaushal (VAMP) */}
      <section className="vamp-card rounded-2xl p-5 sm:p-7 space-y-3 min-w-0">
        <span className="text-[10px] font-mono-data font-bold uppercase tracking-wider text-[#00ff88]">
          Builder Profile
        </span>
        <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
          Built by Kaushal (VAMP)
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          An independent Solana builder focused on on-chain forensics, risk
          checks, and protecting Solana traders from recycled rugs, copycat
          launches, and suspicious wallet clusters.
        </p>
      </section>

      {/* Multi-Chain Roadmap */}
      <section className="vamp-card rounded-2xl p-5 sm:p-7 space-y-4 min-w-0">
        <div className="space-y-1.5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Multi-Chain Expansion Roadmap
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            VAMPFinder currently scans Solana SPL tokens live. Support for the
            following ecosystems is planned for future releases:
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ROADMAP.map((chain) => (
            <span
              key={chain}
              className="px-3 py-1 rounded-full text-xs font-mono-data font-bold vamp-inner text-[var(--text-secondary)]"
            >
              {chain}
            </span>
          ))}
        </div>
        <div className="pt-2 flex flex-wrap gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00ff88] text-[#0b0e11] text-xs font-extrabold hover:opacity-90 transition-opacity"
          >
            Open Scanner
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/guides"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl vamp-inner text-xs font-bold text-[var(--text-primary)] hover:border-[#00ff88]/50 transition-colors"
          >
            Read Safety Guides
          </Link>
        </div>
      </section>
    </div>
  );
}
