import Link from "next/link";
import type { Metadata } from "next";
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  History,
  LockOpen,
  PieChart,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Solana Safety Guides — Rug Pulls, Authorities, Holders & LP Burns | VAMPFinder",
  description:
    "In-depth forensic guides for Solana meme coin traders: how to spot rug pulls, mint and freeze authorities, top 10 holder concentration, LP burns, recycled dev wallets, and X renames.",
};

interface GuideArticle {
  id: string;
  number: string;
  badge: string;
  accent: string;
  border: string;
  bg: string;
  icon: typeof AlertTriangle;
  title: string;
  intro: string;
  sections: Array<{
    heading: string;
    body: string[];
  }>;
  example: {
    label: string;
    scenario: string;
  };
  checklist: string[];
}

const ARTICLES: GuideArticle[] = [
  {
    id: "how-to-spot-a-solana-rug-pull",
    number: "01",
    badge: "CRITICAL RISK",
    accent: "text-[#ff3b5c]",
    border: "border-[#ff3b5c]/30",
    bg: "bg-[#ff3b5c]/10",
    icon: AlertTriangle,
    title: "How to Spot a Solana Rug Pull Before You Buy",
    intro:
      "A Solana rug pull rarely happens out of thin air. Whether it is a sudden liquidity drain, a coordinated slow dump from early sniper wallets, or a bait-and-switch relaunch using recycled branding, nearly every rug leaves clear forensic footprints on-chain and across social metadata before the chart collapses. Learning to read those signals takes less than a minute and can save your entire bankroll.",
    sections: [
      {
        heading: "1. Understand the Three Main Types of Solana Rugs",
        body: [
          "The classic hard rug occurs when a deployer retains Mint Authority, Freeze Authority, or unlocked LP tokens. In a single transaction they either print billions of new tokens and sell into the pool, blacklist buyer wallets from selling, or pull the entire SOL liquidity reserve. Modern launchpads remove some of these permissions, so scammers have shifted heavily toward soft rugs.",
          "A soft rug—now far more common on Pump.fun and Raydium—uses a clean-looking contract to pass basic green-check scanners while insiders hold a huge portion of supply across dozens of freshly funded wallets. Once retail volume enters, insiders stagger sells into every bounce, draining liquidity slowly until the chart drops 95–99%.",
          "The third pattern is the recycled hype rug. A serial deployer buys or repurposes an older X (Twitter) account, changes the handle to match a trending narrative, spins up a brand-new domain minutes before launch, and copies the ticker of an already-popular token to trick fast buyers.",
        ],
      },
      {
        heading: "2. Always Audit the Narrative Alongside the Contract",
        body: [
          "Beginners often look only at price candles and 5-minute buy counts. Those numbers can be fabricated easily with automated micro-bot churn—multiple wallets swapping small SOL amounts back and forth to push a token into trending lists and trigger FOMO.",
          "Instead, check the people and creator wallet first. Who is publicly attached? Is the website domain older than two weeks, or was it registered 18 minutes ago? Does the X handle match a previous rugged coin in scan history? Cross-referencing narrative integrity with on-chain permissions separates real community launches from industrial-scale farming operations.",
        ],
      },
      {
        heading: "3. Watch Order Flow & Volume-to-Liquidity Anomalies",
        body: [
          "When a token with $12,000 in liquidity posts $200,000 in 24-hour volume, its Volume-to-Liquidity ratio exceeds 16x. While genuine viral runners can briefly spike high, sustained high ratios paired with balanced buy/sell counts and tiny average trade sizes are a textbook signature of volume-bot churning designed to attract copy-traders.",
          "Check the earliest launch timestamp too. If three different tokens share the exact same ticker and logo within the same afternoon, inspect which mint launched first and has the deepest organic liquidity before touching any duplicate.",
        ],
      },
    ],
    example: {
      label: "What a Classic Soft-Rug Setup Looks Like",
      scenario:
        "Ticker duplicates a trending meme, domain registered < 2 days ago via RDAP, anonymous team with zero Discord/GitHub, 22%+ Block-0 Jito bundle share, and Volume/Liquidity ratio > 12x with 1,500+ tiny swaps under $40.",
    },
    checklist: [
      "Confirm Mint and Freeze authorities are both revoked (never unverified).",
      "Inspect Creator Wallet prior launches and RPC age before trusting a fresh deployer.",
      "Compare launch timestamps to ensure you are not buying a copycat duplicate mint.",
      "Check if X, Telegram, or website links were recycled from an earlier dead coin.",
      "Look for organic buy pressure without extreme >10x Volume/Liquidity micro-bot churn.",
      "Never treat paid DEX Screener boosts or trending placement as a safety endorsement.",
    ],
  },
  {
    id: "mint-and-freeze-authority-explained",
    number: "02",
    badge: "CONTRACT SAFETY",
    accent: "text-[#ffb020]",
    border: "border-[#ffb020]/30",
    bg: "bg-[#ffb020]/10",
    icon: LockOpen,
    title: "Mint & Freeze Authority Explained on Solana",
    intro:
      "Every Solana SPL token carries two critical administrative permissions at creation: Mint Authority and Freeze Authority. Understanding both is non-negotiable for meme coin traders, because an active authority gives a single wallet absolute power over token supply or your ability to sell.",
    sections: [
      {
        heading: "1. What Is Mint Authority?",
        body: [
          "Mint Authority is the wallet permitted to create new tokens and add them to the circulating supply. On a fixed-supply meme coin, this permission should be permanently revoked (set to null on-chain) so nobody—not even the original deployer—can ever increase total supply.",
          "If Mint Authority remains active, the deployer can advertise a '1 billion supply' token, wait for buyers to push the market cap up, and then mint another 10 billion tokens straight to their wallet. Dumping those newly minted tokens into the liquidity pool instantly drains every SOL in the pool and drives the token price to near zero in one block.",
        ],
      },
      {
        heading: "2. What Is Freeze Authority?",
        body: [
          "Freeze Authority lets the controlling wallet freeze individual token accounts. In legitimate enterprise or regulated stablecoin deployments (like USDC), freeze authority is used for compliance. In anonymous meme coins, however, an active Freeze Authority is a classic honeypot mechanism.",
          "A scammer lets early buyers purchase normally so green candles appear on the chart. As soon as a buyer tries to sell—or right before a mass exit—the deployer freezes buyer token accounts. The chart looks healthy because no one can sell, trapping everyone's SOL until the deployer empties the pool.",
        ],
      },
      {
        heading: "3. Why Mutable Metadata & 'Unknown ≠ Safe' Matter",
        body: [
          "Alongside Mint and Freeze permissions, check Metadata Mutability. Mutable metadata allows the update authority to swap a coin's name, ticker, image, and external links after launch. Scammers use this to disguise a dead or flagged coin as a brand-new trending narrative without redeploying.",
          "Finally, never assume missing data means safe. When a token launches seconds ago, indexing APIs like RugCheck may return pending or incomplete responses. VAMPFinder strictly applies an 'Unknown ≠ Safe' rule: unverified authority fields earn 0 positive points until on-chain status is confirmed.",
        ],
      },
    ],
    example: {
      label: "Red-Flag Permission Combination",
      scenario:
        "Mint Authority: Active | Freeze Authority: Active | Metadata: Mutable. In VAMPFinder scoring, any active Mint or Freeze authority triggers an automatic hard cap of ≤ 15/100 (HIGH RISK / SPAM).",
    },
    checklist: [
      "Mint Authority must explicitly read Revoked (null), not Pending or Active.",
      "Freeze Authority must explicitly read Revoked to eliminate wallet-blacklist honeypot risk.",
      "Prefer Immutable Metadata so ticker, logo, and links cannot be silently altered.",
      "Treat unindexed or timed-out permission checks as unverified risk—wait for confirmation.",
      "Cross-check contract addresses character-by-character before approving any swap.",
    ],
  },
  {
    id: "top-10-holder-concentration",
    number: "03",
    badge: "DISTRIBUTION",
    accent: "text-[#ffb020]",
    border: "border-[#ffb020]/30",
    bg: "bg-[#ffb020]/10",
    icon: PieChart,
    title: "Top 10 Holder Concentration & Block-0 Bundles",
    intro:
      "Even when a contract is 100% renounced and LP is burned, the actual holders of the token determine whether a rally is sustainable or destined to implode. Holder concentration analysis measures how much supply sits in the hands of a few wallets—and whether those wallets bought together in coordinated Block-0 bundles.",
    sections: [
      {
        heading: "1. Always Exclude Liquidity Pools & Burn Addresses",
        body: [
          "Raw holder lists on block explorers often show the #1 wallet holding 20% to 60% of a token's supply. Before panicking, check who owns it. Most of the time, the largest address is the Raydium, Orca, Meteora, or PumpSwap AMM liquidity pool—or a permanent incinerator burn address.",
          "Accurate forensic scoring excludes known AMM pools and burn accounts so you see true circulating concentration across real human (or bot) wallets. A token where Raydium holds 30% and no private wallet holds over 2% is dramatically safer than one where five anonymous wallets hold 8% each.",
        ],
      },
      {
        heading: "2. What Healthy vs. Dangerous Concentration Looks Like",
        body: [
          "As a practical rule of thumb on Solana meme coins: when the Top 10 non-LP holders control under 25% of supply, the token has healthy, organic distribution. Between 25% and 40% warrants caution and smaller position sizing. Above 40% means a handful of wallets can unilaterally crash the price at any moment.",
          "Also check the Creator Wallet balance separately. If the deployer still holds 5% or more directly (not counting hidden side wallets), every announcement carries immediate sell-pressure overhang.",
        ],
      },
      {
        heading: "3. Spotting Block-0 & Jito Bundle Clusters",
        body: [
          "Experienced token farmers rarely hold 30% in one wallet because traders immediately spot it on Solscan. Instead, they use Jito bundles to buy 1%–3% each across 10 to 20 sub-wallets in the exact same slot (Block 0) as pool creation—all funded from the same parent wallet or exchange withdrawal cluster.",
          "When bundle share reaches 15% or more, insiders control the floor and can dump steadily into retail demand while appearing to be 'small separate wallets.' VAMPFinder subtracts 15 points whenever coordinated bundle share hits 15%+, and caps the score at ≤ 29 if paired with an anonymous team.",
        ],
      },
    ],
    example: {
      label: "Comparing Two Launches Side by Side",
      scenario:
        "Launch A: Top-10 non-LP = 14.2%, Creator = 0.4%, Block-0 Bundle = 0%. Launch B: Top-10 non-LP = 48.4%, Creator = 8.2%, Block-0 Bundle = 28.4% across 14 wallets funded by the same CEX hot wallet.",
    },
    checklist: [
      "Verify Top-10 concentration excludes Raydium, PumpSwap, Orca, and burn addresses.",
      "Target Top-10 non-LP share below 25% for lower single-candle dump risk.",
      "Flag any Block-0 / Jito bundle share ≥ 15% as elevated insider control.",
      "Check if the Creator Wallet still holds ≥ 5% of supply directly.",
      "Remember that distributed sub-wallets can still be controlled by one entity.",
    ],
  },
  {
    id: "how-lp-burns-work",
    number: "04",
    badge: "LIQUIDITY",
    accent: "text-[#00ff88]",
    border: "border-[#00ff88]/30",
    bg: "bg-[#00ff88]/10",
    icon: Flame,
    title: "How LP Burns & Liquidity Locks Work on Solana",
    intro:
      "Liquidity is the pool of SOL and tokens that makes trading possible on decentralized exchanges. When a deployer creates a pool, they receive LP (Liquidity Provider) tokens representing their claim on that pool. Understanding whether those LP tokens are burned, locked, or unlocked tells you if the deployer can walk away with the pool's SOL.",
    sections: [
      {
        heading: "1. Unlocked LP: The Fastest Way to Zero",
        body: [
          "If LP tokens sit unlocked in the deployer's wallet, they can call a remove-liquidity instruction at any moment and withdraw 100% of the pooled SOL plus any remaining tokens. After that happens, buyers are left holding worthless tokens that cannot be swapped on any DEX—even if Mint and Freeze authorities were revoked.",
          "Whenever LP lock/burn percentage is low (below 50%) or clearly unlocked on a newly launched pool, treat the token as extremely high risk regardless of chart momentum or social hype.",
        ],
      },
      {
        heading: "2. Burned LP vs. Time-Locked LP",
        body: [
          "Burning LP means sending the LP tokens permanently to a dead address with no private key (such as the Solana incinerator). Nobody—including the creator—can ever redeem those LP tokens or pull the initial SOL liquidity from the pool.",
          "Time-locking LP uses a smart-contract locker that freezes withdrawals until a future date. While locking is far better than unlocked LP, always check the unlock duration: a 24-hour or 7-day lock only delays a pull rather than eliminating it. A 99%–100% permanent burn is the gold standard for meme coins.",
        ],
      },
      {
        heading: "3. LP Burn Does Not Guarantee Price Safety or Depth",
        body: [
          "A common trap is assuming '100% LP Burned = Safe.' First, a deployer with a big insider bag can still sell all their tokens into a burned pool and drain the SOL reserve naturally through normal swaps. Second, USD liquidity depth still matters enormously.",
          "If a token has $500,000 market cap on only $6,000 of burned liquidity, even a single $2,000 sell causes massive slippage and a sharp crash. Look for healthy USD liquidity ($10,000+ minimum for small caps, far higher for larger valuations) and a sensible Liquidity-to-Market-Cap ratio.",
        ],
      },
    ],
    example: {
      label: "Healthy vs. Fragile Liquidity Profile",
      scenario:
        "Fragile: $6,500 liquidity on $640,000 market cap (1.0% Liq/MCap) with 12% LP locked. Healthy: $485,000 liquidity on $4.8M market cap (10.1% Liq/MCap) with 100% LP burned.",
    },
    checklist: [
      "Prefer 99%–100% permanently burned LP over short-term time locks.",
      "Check actual USD pool depth—never rely on burn percentage alone.",
      "Watch for thin Liq/MCap ratios (< 2%) that amplify slippage and volatility.",
      "Remember that burned LP still cannot stop insiders from selling token bags into the pool.",
      "Verify live pool liquidity directly on DexScreener or Jupiter before placing large orders.",
    ],
  },
  {
    id: "spotting-recycled-dev-wallets-and-x-renames",
    number: "05",
    badge: "IDENTITY FORENSICS",
    accent: "text-[#ff3b5c]",
    border: "border-[#ff3b5c]/30",
    bg: "bg-[#ff3b5c]/10",
    icon: History,
    title: "Spotting Recycled Dev Wallets & X (Twitter) Renames",
    intro:
      "Serial scammers rarely build a brand from scratch for every launch. Building an X audience, writing a website, and aging a Solana wallet takes time. Instead, they recycle assets—reusing old social handles, renaming aged X accounts, cloning websites, and launching new mints from related wallet clusters. Spotting those recycled footprints is one of the highest-edge habits in Solana trading.",
    sections: [
      {
        heading: "1. Why X (Twitter) Username Renames Are a Massive Red Flag",
        body: [
          "Every X account has an immutable permanent numeric User ID, even though its @handle can be changed repeatedly. Scammers buy aged accounts with thousands of followers, delete old posts, rename the handle to match a fresh meme coin, and launch with instant fake credibility.",
          "If an X account changed its username within the last 90 days—or has renamed multiple times in its history—there is a high probability it previously shilled other projects or rugged coins. Always check past posts using the search query from:handle pump OR sol to catch deleted or forgotten contract addresses.",
        ],
      },
      {
        heading: "2. Cross-Checking Recycled Links & Fresh Domains",
        body: [
          "Beyond X renames, scammers frequently paste the exact same Telegram group, Discord invite, or website URL across multiple token launches. By indexing scanned links and comparing against previous mint addresses, forensic tools instantly catch when a 'brand-new' coin shares socials with a dead launch from two weeks ago.",
          "Domain registration age (via public RDAP lookups) is another fast tell. Legitimate long-term projects typically operate domains registered months or years ago. If a coin promises an 'AI protocol' or 'major ecosystem' on a .xyz or .fun domain registered 2 hours ago, treat the narrative with extreme skepticism.",
        ],
      },
      {
        heading: "3. Evaluating Dev Wallet History & Solana RPC Activity",
        body: [
          "In Section 03 of every VAMPFinder report, inspect the Creator Wallet's prior launches. A wallet with 4 prior tokens where 3 died within 24 hours (75% rug rate) is almost certainly running a repeatable extraction playbook—regardless of how polished the new logo looks.",
          "When no prior launches are indexed locally, look at Solana RPC transaction history (getSignaturesForAddress). A brand-new wallet with only 3 transactions funded minutes before token deployment is a classic burner wallet created specifically to hide links to past rugs.",
        ],
      },
    ],
    example: {
      label: "Quick 3-Step Identity Audit",
      scenario:
        "1) Search past contract posts on X (from:<handle> pump OR sol). 2) Check domain age via RDAP (< 7 days = major caution). 3) Review Creator Wallet prior launches and Solscan funding source before sizing in.",
    },
    checklist: [
      "Search the project's X handle for past 'pump' or 'sol' contract posts before buying.",
      "Be wary of any X account with recent or multiple username changes.",
      "Inspect RDAP domain registration dates—flag domains registered under 7 days ago.",
      "Avoid coins reusing Telegram groups or websites from earlier dead/rugged tokens.",
      "Check Creator Wallet age and funding hops on Solscan for fresh burner patterns.",
    ],
  },
];

export default function GuidesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 overflow-x-hidden">
      {/* Header */}
      <section className="vamp-card rounded-2xl p-5 sm:p-8 space-y-4 min-w-0">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-data font-bold uppercase tracking-wider bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          Solana Forensic Library
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Solana Meme Coin Safety Guides
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Five in-depth, practical guides covering rug pulls, contract
          authorities, holder concentration, LP burns, recycled dev wallets, and
          X username renames—written so you can verify any token before buying.
        </p>

        {/* Jump Links */}
        <div className="flex flex-wrap gap-2 pt-1">
          {ARTICLES.map((a) => (
            <a
              key={a.id}
              href={`#${a.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold vamp-inner text-[var(--text-secondary)] hover:text-[#00ff88] hover:border-[#00ff88]/50 transition-colors"
            >
              <span className="font-mono-data text-[10px] text-[#00ff88]">
                {a.number}
              </span>
              <span className="truncate max-w-[200px] sm:max-w-none">
                {a.title.replace(" on Solana", "").replace(" Before You Buy", "")}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Articles */}
      <div className="space-y-8">
        {ARTICLES.map((article) => {
          const Icon = article.icon;
          return (
            <article
              key={article.id}
              id={article.id}
              className="vamp-card rounded-2xl p-5 sm:p-8 space-y-6 min-w-0 scroll-mt-6"
            >
              {/* Article Header */}
              <div className="space-y-3 border-b vamp-divider pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 ${article.bg} ${article.border}`}
                    >
                      <Icon className={`w-4 h-4 ${article.accent}`} />
                    </span>
                    <span className="font-mono-data text-xs font-bold text-[var(--text-muted)]">
                      GUIDE {article.number}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-mono-data font-bold px-2.5 py-0.5 rounded-full border ${article.bg} ${article.accent} ${article.border}`}
                  >
                    {article.badge}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {article.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {article.intro}
                </p>
              </div>

              {/* Body Sections */}
              <div className="space-y-5">
                {article.sections.map((sec) => (
                  <div key={sec.heading} className="space-y-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {sec.heading}
                    </h3>
                    {sec.body.map((para, i) => (
                      <p
                        key={i}
                        className="text-sm text-[var(--text-secondary)] leading-relaxed"
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                ))}
              </div>

              {/* Example Callout */}
              <div className="rounded-xl vamp-inner p-4 space-y-1.5 border-l-2 border-l-[#00ff88]">
                <p className="text-[11px] font-mono-data font-bold uppercase tracking-wider text-[#00ff88]">
                  {article.example.label}
                </p>
                <p className="text-xs sm:text-sm font-mono-data text-[var(--text-primary)] leading-relaxed break-words">
                  {article.example.scenario}
                </p>
              </div>

              {/* Red-Flag Checklist */}
              <div className="rounded-xl border vamp-divider bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-3">
                <p className="text-[11px] font-mono-data font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Quick Pre-Buy Checklist
                </p>
                <ul className="space-y-2">
                  {article.checklist.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed"
                    >
                      <span className="font-mono-data text-[11px] font-bold text-[#00ff88] mt-0.5 shrink-0">
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Direct CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[var(--text-muted)]">
                  Apply this checklist automatically on any Solana mint.
                </span>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#00ff88] text-[#0b0e11] text-xs font-extrabold hover:opacity-90 transition-opacity shrink-0"
                >
                  Scan a Token on VAMPFinder
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
