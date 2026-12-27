import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Roadmap — Future Plans & Multi-Chain Expansion | VAMPFinder",
  description:
    "Explore the VAMPFinder roadmap: live Solana SPL forensics, community growth and potential $VAMP token plans, and future multi-chain expansion to Base, Ethereum, BNB Chain, and Sui.",
};

const PHASES = [
  {
    phase: "PHASE 01",
    status: "LIVE",
    badgeClass: "bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/30",
    icon: CheckCircle2,
    iconColor: "text-[#00ff88]",
    title: "Solana SPL Forensic Scanner & Core Terminal",
    summary:
      "The live foundation powering fast pre-buy token audits on Solana with resilient infrastructure and clear risk signals.",
    items: [
      "4-section Solana SPL forensic report (People & Faces, Social Proofs & X Renames, Dev Wallet History, Duplicacy & Order Flow).",
      "Automatic RPC failover (primary to backup on timeout/429/5xx) with 90-second in-memory caching keyed by contract address.",
      "Live real-token board and Recently Scanned ticker powered by localStorage ($BONK, $WIF, $POPCAT, $JUP, plus any scanned mint).",
      "Direct trade and chart links (Jupiter, DexScreener, Pump.fun) with 1-tap Share Verdict + Trade Link.",
      "Five in-depth SEO safety guides covering rug pulls, authorities, holder concentration, LP burns, and recycled dev wallets.",
    ],
  },
  {
    phase: "PHASE 02",
    status: "UPCOMING",
    badgeClass: "bg-[#ffb020]/10 text-[#ffb020] border-[#ffb020]/30",
    icon: Users,
    iconColor: "text-[#ffb020]",
    title: "Community Growth & Potential $VAMP Token Launch",
    summary:
      "Expanding the community around transparent on-chain forensics while evaluating a utility-focused community token.",
    items: [
      "Community-driven watchlists, verified attribution updates, and faster public reporting workflows.",
      "Any potential $VAMP token launch will be announced strictly through official VAMPFinder channels—never trust unofficial mints or DMs.",
      "Planned utility will focus on the scanner community (zero fake Contract Address, zero premature hype, and full transparency on supply and permissions).",
    ],
  },
  {
    phase: "PHASE 03",
    status: "EXPANSION",
    badgeClass: "bg-[#1a1f2b] text-[#cbd5e1] border-[#232936]",
    icon: Layers,
    iconColor: "text-[#cbd5e1]",
    title: "Multi-Chain Forensics & Deeper Cluster Tracking",
    summary:
      "Bringing the same visibility-first, subtract-on-spam forensic framework beyond Solana into major EVM and Move ecosystems.",
    items: [
      "Planned multi-chain forensic support for Base, Ethereum, BNB Chain, and Sui.",
      "Deeper cross-wallet funding cluster analysis and multi-hop Block-0 bundle detection.",
      "Expanded social identity tracking and archived X username rename verification.",
    ],
  },
];

export default function RoadmapPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 overflow-x-hidden">
      <section className="vamp-card rounded-2xl p-5 sm:p-8 space-y-3 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-data font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30">
          <Compass className="w-3.5 h-3.5" />
          Product Roadmap
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Building the Standard for Meme Coin Forensics
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          From live Solana SPL scanning today to community growth and
          multi-chain expansion across Base, Ethereum, BNB Chain, and Sui.
        </p>
      </section>

      <div className="space-y-4">
        {PHASES.map((item) => {
          const Icon = item.icon;
          return (
            <section
              key={item.phase}
              className="vamp-card rounded-2xl p-5 sm:p-7 space-y-4 min-w-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-5 h-5 shrink-0 ${item.iconColor}`} />
                  <span className="font-mono-data text-xs font-bold text-[var(--text-muted)]">
                    {item.phase}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-mono-data font-bold px-2.5 py-0.5 rounded-full border ${item.badgeClass}`}
                >
                  {item.status}
                </span>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <ul className="space-y-2 border-t vamp-divider pt-4">
                {item.items.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed"
                  >
                    <span className="font-mono-data text-[10px] text-[#00ff88] mt-1 shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="vamp-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-[var(--text-muted)]">
          Always double-check any announcement against official VAMPFinder channels.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#00ff88] text-[#0b0e11] text-xs font-extrabold hover:opacity-90 transition-opacity shrink-0"
        >
          Back to Scanner
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
