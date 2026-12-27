import Link from "next/link";
import {
  AlertTriangle,
  Flame,
  LockOpen,
  PieChart,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

const GUIDES = [
  {
    id: "rug-pulls",
    icon: AlertTriangle,
    accent: "text-[#ff3b5c]",
    border: "border-[#ff3b5c]/30",
    bg: "bg-[#ff3b5c]/10",
    badge: "CRITICAL RISK",
    title: "How to Spot Solana Rug Pulls Fast",
    summary:
      "Most rugs leave clear footprints before the dump: recycled socials, freshly registered domains, and creator wallets tied to dead launches.",
    checklist: [
      "Check Section 03 (Dev Wallet History) for prior dead launches or >50% rug rate.",
      "Watch for recycled X handles, Telegram links, or domains reused across mints.",
      "Verify whether the X account recently changed usernames before launch.",
      "Avoid copycat tickers launched after an earlier, higher-liquidity original.",
    ],
  },
  {
    id: "mint-freeze-authority",
    icon: LockOpen,
    accent: "text-[#ffb020]",
    border: "border-[#ffb020]/30",
    bg: "bg-[#ffb020]/10",
    badge: "CONTRACT SAFETY",
    title: "Mint & Freeze Authority Explained",
    summary:
      "If either authority remains active on an SPL token, the deployer can unilaterally print unlimited supply or freeze buyer wallets so they cannot sell.",
    checklist: [
      "Mint Authority = Active → Hard fail (score capped at ≤ 15/100).",
      "Freeze Authority = Active → Honeypot risk; wallets can be blacklisted.",
      "Immutable Metadata prevents bait-and-switch name, ticker, or logo edits.",
      "Missing or unindexed authority data is never treated as safe (0 pts awarded).",
    ],
  },
  {
    id: "holder-concentration",
    icon: PieChart,
    accent: "text-[#ffb020]",
    border: "border-[#ffb020]/30",
    bg: "bg-[#ffb020]/10",
    badge: "DISTRIBUTION",
    title: "Top 10 Holder Concentration & Bundles",
    summary:
      "A clean chart means little if 10 wallets or a coordinated Block-0 Jito bundle control enough supply to wipe out the pool in one candle.",
    checklist: [
      "Exclude liquidity pools (Raydium/PumpSwap) and burn addresses from holder math.",
      "Healthy distribution: Top 10 non-LP wallets hold under 25% of supply.",
      "Block-0 / Jito bundle share ≥ 15% triggers an insider concentration deduction.",
      "Creator holding ≥ 5% increases sudden sell-pressure risk.",
    ],
  },
  {
    id: "lp-burns",
    icon: Flame,
    accent: "text-[#00ff88]",
    border: "border-[#00ff88]/30",
    bg: "bg-[#00ff88]/10",
    badge: "LIQUIDITY",
    title: "LP Burns & Liquidity Locks",
    summary:
      "Burned or locked LP tokens stop the deployer from withdrawing pool liquidity overnight. Always pair LP lock status with actual USD depth.",
    checklist: [
      "99–100% burned LP means pool tokens cannot be redeemed by the deployer.",
      "Thin liquidity (< $10K) causes severe slippage even with burned LP.",
      "Vol/Liq ratio > 10x often signals wash trading or micro-bot churn.",
      "Verify live pool depth directly on DEX Screener before entering.",
    ],
  },
];

export default function GuidesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="vamp-card rounded-2xl p-5 sm:p-7 space-y-3">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-data font-bold uppercase tracking-wider bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          Solana Safety Playbook
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Quick Forensic Guides
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Short, scannable checks to spot rug pulls, authority traps, bundled
          supply, and unsafe liquidity in under 60 seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GUIDES.map((guide) => {
          const Icon = guide.icon;
          return (
            <article
              key={guide.id}
              id={guide.id}
              className="vamp-card rounded-2xl p-5 space-y-4 min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${guide.bg} ${guide.border}`}
                >
                  <Icon className={`w-5 h-5 ${guide.accent}`} />
                </div>
                <span
                  className={`text-[10px] font-mono-data font-bold px-2.5 py-0.5 rounded-full border ${guide.bg} ${guide.accent} ${guide.border}`}
                >
                  {guide.badge}
                </span>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  {guide.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {guide.summary}
                </p>
              </div>

              <ul className="space-y-2 border-t vamp-divider pt-3">
                {guide.checklist.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-[var(--text-primary)] leading-relaxed"
                  >
                    <span className="font-mono-data text-[10px] text-[#00ff88] mt-0.5 shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <div className="vamp-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Ready to verify a Solana mint?
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Paste any Base58 contract address in the scanner for a live 4-section audit.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00ff88] text-[#0b0e11] text-xs font-extrabold hover:opacity-90 transition-opacity shrink-0"
        >
          Open Scanner
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
