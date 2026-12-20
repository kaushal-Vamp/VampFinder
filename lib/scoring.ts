import type {
  AuthorityStatus,
  CopycatCollision,
  MutabilityStatus,
  RecycledSocialMatch,
  ScoreLedgerItem,
  VerdictType,
} from "./types";

export interface ScoringInput {
  mintAuthority: AuthorityStatus;
  freezeAuthority: AuthorityStatus;
  metadataMutable: MutabilityStatus;
  lpLockedPct: number | null;
  liquidityUsd: number | null;
  marketCapUsd: number | null;
  liqToMcapRatio: number | null;
  volumeToLiquidityRatio: number | null;
  highMicroBotChurn: boolean;
  churnReason: string | null;

  insiderNetworkDetected: boolean | null;
  bundlePct: number | null;
  top10NonLpPct: number | null;
  creatorBalancePct: number | null;
  creatorAddress: string | null;
  rugCheckOk: boolean;
  isAnonymousTeam: boolean;

  hasAnySocial: boolean;
  xRecentlyChanged: boolean;
  recycledSocials: RecycledSocialMatch[];
  domainAgeDays: number | null;
  domainHostname?: string | null;
  domainNewlyRegistered: boolean;
  botNumericNameFlag: boolean;
  isCopycatLaunch: boolean;
  copycatCollision: CopycatCollision | null;
}

export interface ScoringResult {
  score: number;
  verdict: VerdictType;
  hardFailReason: string | null;
  pillar1Score: number;
  pillar2Score: number;
  pillar3Score: number;
  takeaways: string[];
  ledger: ScoreLedgerItem[];
}

/**
 * Visibility-Only, Subtract-On-Spam Scoring Engine (VAMP Score):
 * - Zero points for missing data (never reward missing info).
 * - Deductions:
 *   Recycled social/website (-15), X username recently changed (-12),
 *   Copycat/duplicate launch (-10), Domain <7d (-10),
 *   Bot numeric name 8+ digits (-15), Bundle >= 15% (-15),
 *   High micro-bot churn (-12), Anonymous team + 0 socials (-10).
 * - Hard Score Caps:
 *   <= 15 if Mint or Freeze authority is active.
 *   <= 25 if bundlePct >= 15% with zero socials and vol/liq > 15x.
 *   <= 29 if recycled social + bot name, or heavy bundle with anonymous team.
 */
export function computeForensicScore(input: ScoringInput): ScoringResult {
  const ledger: ScoreLedgerItem[] = [];

  // Pillar 1: Coin & Liquidity (earned only from verified positive signals)
  let p1 = 0;
  if (input.mintAuthority === "revoked" && input.freezeAuthority === "revoked") {
    p1 += 20;
    ledger.push({ label: "Mint & Freeze Revoked", delta: 20, status: "earned" });
  } else if (input.mintAuthority === "active" || input.freezeAuthority === "active") {
    ledger.push({ label: "Active Mint/Freeze Authority", delta: 0, status: "deducted" });
  } else {
    ledger.push({ label: "Authorities Unverified", delta: 0, status: "unverified" });
  }

  if (input.lpLockedPct !== null && input.lpLockedPct >= 80) {
    p1 += 10;
    ledger.push({ label: "LP Locked/Burned >= 80%", delta: 10, status: "earned" });
  } else if (input.lpLockedPct !== null && input.lpLockedPct >= 50) {
    p1 += 5;
    ledger.push({ label: "LP Partially Locked", delta: 5, status: "earned" });
  } else if (input.lpLockedPct === null) {
    ledger.push({ label: "LP Lock Unverified", delta: 0, status: "unverified" });
  }

  if (input.liquidityUsd !== null && input.liquidityUsd >= 10_000) {
    if (input.liqToMcapRatio === null || input.liqToMcapRatio >= 0.02) {
      p1 += 10;
      ledger.push({ label: "Healthy Liquidity (>= $10K)", delta: 10, status: "earned" });
    } else {
      p1 += 5;
      ledger.push({ label: "Thin Liq/MCap Ratio", delta: 5, status: "earned" });
    }
  } else if (input.liquidityUsd === null) {
    ledger.push({ label: "Liquidity Unverified", delta: 0, status: "unverified" });
  }

  if (input.metadataMutable === "immutable") {
    p1 += 5;
    ledger.push({ label: "Immutable Metadata", delta: 5, status: "earned" });
  }

  // Pillar 2: Creator & Holders (earned only when verified)
  let p2 = 0;
  if (input.insiderNetworkDetected === false && (input.bundlePct ?? 0) < 15) {
    p2 += 15;
    ledger.push({ label: "No Insider Bundle", delta: 15, status: "earned" });
  } else if (input.insiderNetworkDetected === null) {
    ledger.push({ label: "Bundle Check Pending", delta: 0, status: "unverified" });
  }

  if (input.top10NonLpPct !== null && input.top10NonLpPct < 25) {
    p2 += 10;
    ledger.push({ label: "Top-10 Holders < 25%", delta: 10, status: "earned" });
  } else if (input.top10NonLpPct !== null && input.top10NonLpPct < 40) {
    p2 += 5;
    ledger.push({ label: "Moderate Holder Conc.", delta: 5, status: "earned" });
  }

  if (input.creatorBalancePct !== null && input.creatorBalancePct < 5) {
    p2 += 10;
    ledger.push({ label: "Creator Holds < 5%", delta: 10, status: "earned" });
  } else if (input.rugCheckOk && !input.creatorAddress) {
    p2 += 10;
    ledger.push({ label: "No Active Creator Bag", delta: 10, status: "earned" });
  }

  // Pillar 3: Visibility-Only Social Signals (0 pts if missing)
  let p3 = 0;
  if (input.hasAnySocial) {
    p3 += 10;
    ledger.push({ label: "Public Socials Linked", delta: 10, status: "earned" });
  } else {
    ledger.push({ label: "No Socials Linked", delta: 0, status: "unverified" });
  }

  if (input.domainAgeDays !== null && input.domainAgeDays > 14) {
    p3 += 10;
    ledger.push({ label: "Established Domain (>14d)", delta: 10, status: "earned" });
  }

  // Subtract-On-Spam Active Risk Deductions
  let deductions = 0;

  if (input.recycledSocials.length > 0) {
    deductions += 15;
    ledger.push({ label: "Recycled Social Link", delta: -15, status: "deducted" });
  }

  if (input.xRecentlyChanged) {
    deductions += 12;
    ledger.push({ label: "X Username Changed", delta: -12, status: "deducted" });
  }

  if (input.isCopycatLaunch || input.copycatCollision?.detected) {
    deductions += 10;
    ledger.push({ label: "Copycat / Duplicate Launch", delta: -10, status: "deducted" });
  }

  if (input.domainNewlyRegistered) {
    deductions += 10;
    ledger.push({ label: "Domain < 7 Days Old", delta: -10, status: "deducted" });
  }

  if (input.botNumericNameFlag) {
    deductions += 15;
    ledger.push({ label: "Bot Numeric Name (8+ digits)", delta: -15, status: "deducted" });
  }

  const heavyBundle = (input.bundlePct ?? 0) >= 15;
  if (heavyBundle) {
    deductions += 15;
    ledger.push({ label: "Insider / Bundle >= 15%", delta: -15, status: "deducted" });
  }

  if (input.highMicroBotChurn) {
    deductions += 12;
    ledger.push({ label: "High Micro-Bot Churn", delta: -12, status: "deducted" });
  }

  if (input.isAnonymousTeam && !input.hasAnySocial) {
    deductions += 10;
    ledger.push({ label: "Anonymous Team + 0 Socials", delta: -10, status: "deducted" });
  }

  let total = Math.min(100, Math.max(0, p1 + p2 + p3 - deductions));
  let hardFailReason: string | null = null;

  const activeAuthorities: string[] = [];
  if (input.mintAuthority === "active") activeAuthorities.push("Mint Authority");
  if (input.freezeAuthority === "active") activeAuthorities.push("Freeze Authority");

  if (activeAuthorities.length > 0) {
    total = Math.min(total, 15);
    hardFailReason = `${activeAuthorities.join(" and ")} still active — developer can mint infinite supply or freeze wallets (capped <= 15).`;
  } else if (
    heavyBundle &&
    !input.hasAnySocial &&
    (input.volumeToLiquidityRatio ?? 0) > 15
  ) {
    total = Math.min(total, 25);
    hardFailReason =
      "Bundle >= 15% with zero linked socials and >15x Volume/Liquidity churn (capped <= 25).";
  } else if (
    (input.recycledSocials.length > 0 && input.botNumericNameFlag) ||
    (heavyBundle && input.isAnonymousTeam)
  ) {
    total = Math.min(total, 29);
    hardFailReason =
      input.recycledSocials.length > 0 && input.botNumericNameFlag
        ? "Recycled social link combined with bot-like numeric naming (capped <= 29)."
        : "Heavy insider/bundle concentration (>= 15%) with anonymous team (capped <= 29).";
  }

  let verdict: VerdictType;
  if (total <= 39) {
    verdict = "HIGH RISK / SPAM";
  } else if (total <= 69) {
    verdict = "CAUTION";
  } else {
    verdict = "GOOD TO GO";
  }

  const takeaways: string[] = [];
  if (hardFailReason) {
    takeaways.push(`CRITICAL: ${hardFailReason}`);
  } else if (
    input.mintAuthority === "revoked" &&
    input.freezeAuthority === "revoked"
  ) {
    takeaways.push(
      "Mint and Freeze authorities are both revoked, preventing arbitrary supply inflation or wallet blacklisting."
    );
  } else {
    takeaways.push(
      "On-chain Mint/Freeze authority status is still unverified; 0 points awarded until indexed."
    );
  }

  if (input.recycledSocials.length > 0) {
    const first = input.recycledSocials[0];
    takeaways.push(
      `MISLEADING: ${first.type.toUpperCase()} link was previously used on ${first.previousName} ($${first.previousSymbol}).`
    );
  }

  if (input.xRecentlyChanged) {
    takeaways.push(
      "X USERNAME CHANGED: The linked X account has a history of username renames."
    );
  }

  if (input.isCopycatLaunch) {
    takeaways.push(
      "COPYCAT / DUPLICATE: An earlier Solana token with this ticker already exists."
    );
  }

  if (input.highMicroBotChurn && input.churnReason) {
    takeaways.push(`Order-flow alert: ${input.churnReason}`);
  }

  if (!input.hasAnySocial) {
    takeaways.push(
      "Zero official social channels or websites are linked (0 visibility points awarded)."
    );
  }

  return {
    score: total,
    verdict,
    hardFailReason,
    pillar1Score: Math.max(0, p1),
    pillar2Score: Math.max(0, p2),
    pillar3Score: Math.max(0, p3),
    takeaways: takeaways.slice(0, 4),
    ledger,
  };
}
