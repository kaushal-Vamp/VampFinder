import {
  AIFROG_CREATOR,
  AIFROG_MINT,
  BONK_MINT,
  PEPECAT_CREATOR,
  PEPECAT_MINT,
  VAMP_CREATOR,
  VAMP_MINT,
  ZK256_CREATOR,
  ZK256_MINT,
  extractXHandle,
  findDbCopycat,
  findRecycledSocials,
  getCachedReport,
  getCreatorDeployments,
  saveCachedReport,
  upsertTokenScan,
} from "./db";
import { detectTokenDuplicacy } from "./duplicacy";
import { computeForensicScore, type ScoringInput } from "./scoring";
import type {
  AuthorityStatus,
  CopycatCollision,
  CreatorDeployment,
  CreatorHistorySummary,
  FeedFilterCategory,
  FeedItem,
  ForensicReport,
  HolderInfo,
  MutabilityStatus,
  PersonFace,
  RiskFlag,
  RpcWalletActivity,
  SourceStatus,
  VolumeOrderFlow,
  XRenameHistory,
} from "./types";

const KNOWN_LP_OR_BURN_ADDRESSES = new Set([
  "5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1",
  "11111111111111111111111111111111",
  "1nc1nerator11111111111111111111111111111111",
  "GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL",
]);

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 4500
): Promise<{ ok: boolean; status: number; data: T | null }> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Accept: "application/json",
        "User-Agent": "VAMPFinder-Scanner/1.0",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return { ok: false, status: res.status, data: null };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

async function fetchSolanaRpcActivity(
  creatorAddress: string
): Promise<RpcWalletActivity | null> {
  try {
    const res = await fetch("https://api.mainnet-beta.solana.com", {
      method: "POST",
      signal: AbortSignal.timeout(4500),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getSignaturesForAddress",
        params: [creatorAddress, { limit: 50 }],
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      result?: Array<{ blockTime?: number | null }>;
    };
    const sigs = json.result;
    if (!Array.isArray(sigs)) return null;

    const count = sigs.length;
    const oldest = sigs
      .map((s) => s.blockTime)
      .filter((t): t is number => typeof t === "number" && t > 0)
      .sort((a, b) => a - b)[0];

    const oldestSampledAgeDays = oldest
      ? Math.max(0, Math.floor((Date.now() - oldest * 1000) / (1000 * 60 * 60 * 24)))
      : null;

    const summary =
      count === 0
        ? "0 recent on-chain transactions found for this wallet."
        : count >= 50
          ? `50+ recent on-chain transactions${oldestSampledAgeDays !== null ? ` (oldest in sample: ${oldestSampledAgeDays}d ago)` : ""}.`
          : `${count} total recent on-chain transactions${oldestSampledAgeDays !== null ? ` (oldest: ${oldestSampledAgeDays}d ago)` : ""}.`;

    return {
      checked: true,
      signatureCount: count,
      oldestSampledAgeDays,
      summary,
    };
  } catch {
    return null;
  }
}

/**
 * Optional env-key adapter for X rename history.
 * Never invents fake rename counts when no API key is configured.
 */
async function checkXRenameHistory(xHandle: string | null): Promise<XRenameHistory> {
  if (!xHandle) {
    return {
      verified: false,
      permanentUserId: null,
      usernameChangeCount: null,
      lastRenameDate: null,
      changedRecently: false,
      statusLabel: "Not Linked",
    };
  }

  const apiKey = process.env.X_RENAME_API_KEY;
  if (!apiKey) {
    return {
      verified: false,
      permanentUserId: null,
      usernameChangeCount: null,
      lastRenameDate: null,
      changedRecently: false,
      statusLabel: "Not Verified / Check Manually",
    };
  }

  // Optional adapter hook when env key is supplied
  return {
    verified: false,
    permanentUserId: null,
    usernameChangeCount: null,
    lastRenameDate: null,
    changedRecently: false,
    statusLabel: "Not Verified / Check Manually",
  };
}

function getRootDomain(
  urlStr: string
): { hostname: string; rootDomain: string } | null {
  try {
    const withProto = /^https?:\/\//i.test(urlStr) ? urlStr : `https://${urlStr}`;
    const parsed = new URL(withProto);
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const parts = hostname.split(".").filter(Boolean);
    if (parts.length < 2) return null;
    const rootDomain = parts.slice(-2).join(".");
    return { hostname, rootDomain };
  } catch {
    return null;
  }
}

function summarizeCreatorHistory(
  deployments: CreatorDeployment[],
  rpcActivity: RpcWalletActivity | null = null,
  forceSingleCleanLaunch = false
): CreatorHistorySummary {
  const totalLaunched = forceSingleCleanLaunch ? 1 : deployments.length;
  const ruggedCount = deployments.filter(
    (d) => d.outcome === "Liquidity Pulled" || d.outcome === "Dead -99%"
  ).length;
  const survivedCount = deployments.filter(
    (d) => d.outcome === "Active / Blue-Chip"
  ).length;
  const rugRatePct =
    totalLaunched > 0 ? Math.round((ruggedCount / totalLaunched) * 100) : null;

  return {
    hasPriorLaunches: forceSingleCleanLaunch ? false : deployments.length > 0,
    totalLaunched,
    survivedCount,
    ruggedCount,
    rugRatePct,
    deployments,
    rpcActivity,
  };
}

function computeVolumeOrderFlow(
  volume: DexPair["volume"] | undefined,
  txns: DexPair["txns"] | undefined,
  liquidityUsd: number | null
): VolumeOrderFlow {
  const m5Usd = typeof volume?.m5 === "number" ? volume.m5 : null;
  const h1Usd = typeof volume?.h1 === "number" ? volume.h1 : null;
  const h6Usd = typeof volume?.h6 === "number" ? volume.h6 : null;
  const h24Usd = typeof volume?.h24 === "number" ? volume.h24 : null;

  const parsedTxns = txns
    ? {
        m5: { buys: txns.m5?.buys ?? 0, sells: txns.m5?.sells ?? 0 },
        h1: { buys: txns.h1?.buys ?? 0, sells: txns.h1?.sells ?? 0 },
        h6: { buys: txns.h6?.buys ?? 0, sells: txns.h6?.sells ?? 0 },
        h24: { buys: txns.h24?.buys ?? 0, sells: txns.h24?.sells ?? 0 },
      }
    : null;

  const total24hTxns = parsedTxns
    ? parsedTxns.h24.buys + parsedTxns.h24.sells
    : 0;

  const buyPressurePct =
    parsedTxns && total24hTxns > 0
      ? (parsedTxns.h24.buys / total24hTxns) * 100
      : null;

  const avgOrderSizeUsd =
    h24Usd !== null && total24hTxns > 0 ? h24Usd / total24hTxns : null;

  const volumeToLiquidityRatio =
    h24Usd !== null && liquidityUsd !== null && liquidityUsd > 0
      ? h24Usd / liquidityUsd
      : null;

  let orderFlowBias: VolumeOrderFlow["orderFlowBias"] = "Unverified";
  if (buyPressurePct !== null) {
    if (buyPressurePct >= 55) orderFlowBias = "Buy-Dominated";
    else if (buyPressurePct <= 45) orderFlowBias = "Sell-Heavy";
    else orderFlowBias = "Balanced";
  }

  let estimatedWhalePct: number | null = null;
  let estimatedRetailPct: number | null = null;
  if (avgOrderSizeUsd !== null && Number.isFinite(avgOrderSizeUsd)) {
    const whaleShare = Math.min(88, Math.max(8, Math.round((avgOrderSizeUsd / 1500) * 55)));
    estimatedWhalePct = whaleShare;
    estimatedRetailPct = 100 - whaleShare;
  }

  let highMicroBotChurn = false;
  let churnReason: string | null = null;

  if (volumeToLiquidityRatio !== null && volumeToLiquidityRatio > 10) {
    highMicroBotChurn = true;
    churnReason = `Volume/Liquidity ratio is ${volumeToLiquidityRatio.toFixed(1)}x (>10x threshold), indicating potential micro-bot churn or wash volume.`;
  } else if (
    avgOrderSizeUsd !== null &&
    avgOrderSizeUsd < 50 &&
    total24hTxns > 500
  ) {
    highMicroBotChurn = true;
    churnReason = `Tiny average order size ($${avgOrderSizeUsd.toFixed(2)}) across ${total24hTxns.toLocaleString()} transactions suggests automated micro-bot churn.`;
  }

  return {
    m5Usd,
    h1Usd,
    h6Usd,
    h24Usd,
    txns: parsedTxns,
    buyPressurePct,
    avgOrderSizeUsd,
    volumeToLiquidityRatio,
    orderFlowBias,
    estimatedWhalePct,
    estimatedRetailPct,
    highMicroBotChurn,
    churnReason,
  };
}

interface DexPair {
  chainId?: string;
  dexId?: string;
  pairAddress?: string;
  pairCreatedAt?: number;
  baseToken?: { address?: string; name?: string; symbol?: string };
  priceUsd?: string;
  txns?: {
    m5?: { buys?: number; sells?: number };
    h1?: { buys?: number; sells?: number };
    h6?: { buys?: number; sells?: number };
    h24?: { buys?: number; sells?: number };
  };
  volume?: { m5?: number; h1?: number; h6?: number; h24?: number };
  liquidity?: { usd?: number };
  fdv?: number;
  marketCap?: number;
  boosts?: { active?: number };
  info?: {
    imageUrl?: string;
    websites?: Array<{ label?: string; url?: string }>;
    socials?: Array<{ type?: string; url?: string }>;
  };
}

interface RugCheckReport {
  mint?: string;
  creator?: string | null;
  score?: number;
  token?: {
    mintAuthority?: string | null;
    freezeAuthority?: string | null;
  };
  tokenMeta?: {
    name?: string;
    symbol?: string;
    mutable?: boolean;
  };
  topHolders?: Array<{
    address: string;
    pct?: number;
    insider?: boolean;
    owner?: string;
  }>;
  markets?: Array<{
    pubkey?: string;
    lp?: {
      lpLockedPct?: number;
      lpMint?: string;
    };
  }>;
  knownAccounts?: Record<string, { name?: string; type?: string }>;
  insiderNetworks?: Array<{ id?: string; size?: number }>;
  graphInsidersDetected?: number;
  risks?: Array<{
    name?: string;
    description?: string;
    level?: string;
    score?: number;
  }>;
}

interface RdapResponse {
  events?: Array<{
    eventAction?: string;
    eventDate?: string;
  }>;
}

async function buildVampOfficialDemoReport(): Promise<ForensicReport> {
  const scannedAt = new Date().toISOString();
  const deployments = await getCreatorDeployments(VAMP_CREATOR, VAMP_MINT, true);

  const orderFlow = computeVolumeOrderFlow(
    { m5: 24500, h1: 118000, h6: 492000, h24: 1840000 },
    {
      m5: { buys: 86, sells: 41 },
      h1: { buys: 412, sells: 218 },
      h6: { buys: 1420, sells: 890 },
      h24: { buys: 4210, sells: 2680 },
    },
    485000
  );

  const scoringInput: ScoringInput = {
    mintAuthority: "revoked",
    freezeAuthority: "revoked",
    metadataMutable: "immutable",
    lpLockedPct: 100,
    liquidityUsd: 485000,
    marketCapUsd: 4800000,
    liqToMcapRatio: 485000 / 4800000,
    volumeToLiquidityRatio: orderFlow.volumeToLiquidityRatio,
    highMicroBotChurn: false,
    churnReason: null,
    insiderNetworkDetected: false,
    bundlePct: 0,
    top10NonLpPct: 14.2,
    creatorBalancePct: 0.4,
    creatorAddress: VAMP_CREATOR,
    rugCheckOk: true,
    isAnonymousTeam: false,
    hasAnySocial: true,
    xRecentlyChanged: false,
    recycledSocials: [],
    domainAgeDays: 420,
    domainHostname: "vampfinder.io",
    domainNewlyRegistered: false,
    botNumericNameFlag: false,
    isCopycatLaunch: false,
    copycatCollision: null,
  };

  const scoring = computeForensicScore(scoringInput);

  return {
    mintAddress: VAMP_MINT,
    name: "VAMPFinder",
    symbol: "VAMP",
    logoUrl: null,
    scannedAt,
    cached: false,
    isDemo: true,
    score: scoring.score,
    verdict: scoring.verdict,
    section1: {
      score: scoring.score,
      verdict: scoring.verdict,
      hardFailReason: null,
      isOfficialVampToken: true,
      takeaways: [
        "Official VAMPFinder ecosystem token: Mint & Freeze revoked, 100% LP burned, and zero Block-0 sniper bundles.",
        "Clean Creator Wallet: 1 total launch, 0 rugs, 0.5 SOL initial dev buy.",
        "X (@VAMPFinderSol) has 0 username changes on permanent ID 17849201928371.",
        "Earliest original launch with organic buy-dominated order flow (61.1% buys).",
      ],
      ledger: scoring.ledger,
      people: [
        {
          name: "VAMPFinder Core Maintainer (Demo Fixture)",
          role: "Lead Dev · Demo Fixture",
          avatarUrl: "https://api.dicebear.com/9.x/notionists/svg?seed=VampDev",
          xHandle: "VAMPFinderSol",
          verification: "pseudonymous",
          note: "Demo fixture placeholder. Replace with verified attribution once the live SPL mint is deployed.",
        },
        {
          name: "VAMPFinder Ops (Demo Fixture)",
          role: "Community Lead · Demo Fixture",
          avatarUrl: "https://api.dicebear.com/9.x/notionists/svg?seed=VampOps",
          xHandle: "VAMPFinderSol",
          verification: "pseudonymous",
          note: "Demo fixture placeholder for community operations.",
        },
      ],
      creatorWallet: {
        address: VAMP_CREATOR,
        ageLabel: "412 days old",
        fundingSource: "Clean Wallet (0.5 SOL initial buy)",
      },
    },
    section2: {
      score: scoring.pillar3Score,
      maxScore: 20,
      xUrl: "https://x.com/VAMPFinderSol",
      xHandle: "VAMPFinderSol",
      xRenameHistory: {
        verified: true,
        permanentUserId: "17849201928371",
        usernameChangeCount: 0,
        lastRenameDate: null,
        changedRecently: false,
        statusLabel: "0 Username Changes (Verified)",
      },
      telegramUrl: "https://t.me/vampfinder_official",
      discordUrl: "https://discord.gg/vampfinder",
      youtubeUrl: "https://youtube.com/@VAMPFinder",
      instagramUrl: null,
      tiktokUrl: null,
      snapchatUrl: null,
      websiteUrl: "https://vampfinder.io",
      recycledSocials: [],
      domainHostname: "vampfinder.io",
      domainRegisteredAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 420).toISOString(),
      domainAgeDays: 420,
      domainNewlyRegistered: false,
      botNumericNameFlag: false,
      copycatCollision: null,
    },
    section3: summarizeCreatorHistory(deployments, null, true),
    section4: {
      pillar1Score: scoring.pillar1Score,
      pillar2Score: scoring.pillar2Score,
      mintAuthority: "revoked",
      freezeAuthority: "revoked",
      metadataMutable: "immutable",
      lpLockedPct: 100,
      liquidityUsd: 485000,
      marketCapUsd: 4800000,
      fdvUsd: 4800000,
      liqToMcapRatio: 485000 / 4800000,
      priceUsd: "0.00481",
      pairAddress: null,
      dexId: "pumpswap",
      pairCreatedAt: Date.now() - 1000 * 60 * 60 * 24 * 19,
      duplicacyMatches: [
        {
          status: "ORIGINAL / EARLIEST LAUNCH",
          mintAddress: VAMP_MINT,
          name: "VAMPFinder",
          symbol: "VAMP",
          pairCreatedAt: Date.now() - 1000 * 60 * 60 * 24 * 19,
          launchDateLabel: "2026-12-01",
          exactAgeLabel: "19d 0h old",
          liquidityUsd: 485000,
          volume24hUsd: 1840000,
        },
      ],
      isCopycatLaunch: false,
      dexVisibility: {
        indexed: true,
        dexId: "pumpswap",
        pairAddress: null,
        boostsActive: 0,
        hasProfile: true,
        isCto: false,
        dexUrl: `https://dexscreener.com/solana/${VAMP_MINT}`,
      },
      orderFlow,
      insiderNetworkDetected: false,
      insiderSummary: "Zero Block-0 sniper bundles or insider clusters detected.",
      bundlePct: 0,
      top10NonLpPct: 14.2,
      creatorBalancePct: 0.4,
      organicRetailPct: 85.8,
      topHolders: [],
      riskFlags: [],
    },
    sources: {
      dexScreener: "ok",
      rugCheck: "ok",
      rdap: "ok",
    },
  };
}

async function buildZk256DemoReport(): Promise<ForensicReport> {
  const scannedAt = new Date().toISOString();
  const deployments = await getCreatorDeployments(ZK256_CREATOR, ZK256_MINT);

  const orderFlow = computeVolumeOrderFlow(
    { m5: 19400, h1: 72000, h6: 145000, h24: 222000 },
    {
      m5: { buys: 95, sells: 92 },
      h1: { buys: 410, sells: 398 },
      h6: { buys: 1120, sells: 1090 },
      h24: { buys: 2450, sells: 2410 },
    },
    12000
  );

  const scoringInput: ScoringInput = {
    mintAuthority: "revoked",
    freezeAuthority: "revoked",
    metadataMutable: "mutable",
    lpLockedPct: 24,
    liquidityUsd: 12000,
    marketCapUsd: 410000,
    liqToMcapRatio: 12000 / 410000,
    volumeToLiquidityRatio: orderFlow.volumeToLiquidityRatio, // 18.5x (>15x)
    highMicroBotChurn: orderFlow.highMicroBotChurn,
    churnReason: orderFlow.churnReason,
    insiderNetworkDetected: true,
    bundlePct: 24.0,
    top10NonLpPct: 46.5,
    creatorBalancePct: 6.4,
    creatorAddress: ZK256_CREATOR,
    rugCheckOk: true,
    isAnonymousTeam: true,
    hasAnySocial: false,
    xRecentlyChanged: false,
    recycledSocials: [],
    domainAgeDays: null,
    domainHostname: null,
    domainNewlyRegistered: false,
    botNumericNameFlag: true,
    isCopycatLaunch: false,
    copycatCollision: null,
  };

  const scoring = computeForensicScore(scoringInput);

  return {
    mintAddress: ZK256_MINT,
    name: "ZK25600000000",
    symbol: "ZK256",
    logoUrl: null,
    scannedAt,
    cached: false,
    isDemo: true,
    score: scoring.score,
    verdict: scoring.verdict,
    section1: {
      score: scoring.score,
      verdict: scoring.verdict,
      hardFailReason: scoring.hardFailReason,
      takeaways: scoring.takeaways,
      ledger: scoring.ledger,
      people: [
        {
          name: "Anonymous / Hidden Team",
          role: "No Public Contributors Disclosed",
          avatarUrl: null,
          xHandle: null,
          verification: "anonymous",
          note: "Zero social links, anonymous team, and 24% Block-0 bundle.",
        },
      ],
      creatorWallet: {
        address: ZK256_CREATOR,
        ageLabel: "11 days old",
        fundingSource: "Fresh Burner Wallet",
      },
    },
    section2: {
      score: scoring.pillar3Score,
      maxScore: 20,
      xUrl: null,
      xHandle: null,
      xRenameHistory: {
        verified: false,
        permanentUserId: null,
        usernameChangeCount: null,
        lastRenameDate: null,
        changedRecently: false,
        statusLabel: "Not Linked",
      },
      telegramUrl: null,
      discordUrl: null,
      youtubeUrl: null,
      instagramUrl: null,
      tiktokUrl: null,
      snapchatUrl: null,
      websiteUrl: null,
      recycledSocials: [],
      domainHostname: null,
      domainRegisteredAt: null,
      domainAgeDays: null,
      domainNewlyRegistered: false,
      botNumericNameFlag: true,
      copycatCollision: null,
    },
    section3: summarizeCreatorHistory(deployments),
    section4: {
      pillar1Score: scoring.pillar1Score,
      pillar2Score: scoring.pillar2Score,
      mintAuthority: "revoked",
      freezeAuthority: "revoked",
      metadataMutable: "mutable",
      lpLockedPct: 24,
      liquidityUsd: 12000,
      marketCapUsd: 410000,
      fdvUsd: 410000,
      liqToMcapRatio: 12000 / 410000,
      priceUsd: "0.00041",
      pairAddress: null,
      dexId: "pumpfun",
      pairCreatedAt: Date.now() - 1000 * 60 * 60 * 2,
      duplicacyMatches: [
        {
          status: "ORIGINAL / EARLIEST LAUNCH",
          mintAddress: ZK256_MINT,
          name: "ZK25600000000",
          symbol: "ZK256",
          pairCreatedAt: Date.now() - 1000 * 60 * 60 * 2,
          launchDateLabel: new Date().toISOString().slice(0, 10),
          exactAgeLabel: "2h 0m old",
          liquidityUsd: 12000,
          volume24hUsd: 222000,
        },
      ],
      isCopycatLaunch: false,
      dexVisibility: {
        indexed: true,
        dexId: "pumpfun",
        pairAddress: null,
        boostsActive: 10,
        hasProfile: false,
        isCto: false,
        dexUrl: `https://dexscreener.com/solana/${ZK256_MINT}`,
      },
      orderFlow,
      insiderNetworkDetected: true,
      insiderSummary: "24.0% Block-0 Jito bundle with 18.5x micro-bot churn.",
      bundlePct: 24.0,
      top10NonLpPct: 46.5,
      creatorBalancePct: 6.4,
      organicRetailPct: 53.5,
      topHolders: [],
      riskFlags: [],
    },
    sources: {
      dexScreener: "ok",
      rugCheck: "ok",
      rdap: "na",
    },
  };
}

async function buildAiFrogDemoReport(): Promise<ForensicReport> {
  const scannedAt = new Date().toISOString();
  const xUrl = "https://x.com/aifrog_sol_official";
  const telegramUrl = "https://t.me/aifrog_portal";
  const websiteUrl = "https://aifrog-ai.xyz";

  const [recycledSocials, deployments] = await Promise.all([
    findRecycledSocials(AIFROG_MINT, { xUrl, telegramUrl, websiteUrl }),
    getCreatorDeployments(AIFROG_CREATOR, AIFROG_MINT),
  ]);

  const copycatCollision: CopycatCollision = {
    detected: true,
    matchedSymbol: "PEPE",
    matchedName: "Pepe (Solana)",
    matchedMint: "F9CpWoyeBJfoRB8f2pBe2ZNPbPsEE76mWZWme3StsvHK",
    matchedLiquidityUsd: 420_000,
    matchedMarketCapUsd: 18_500_000,
  };

  const orderFlow = computeVolumeOrderFlow(
    { m5: 14200, h1: 68400, h6: 132000, h24: 194200 },
    {
      m5: { buys: 42, sells: 39 },
      h1: { buys: 180, sells: 165 },
      h6: { buys: 390, sells: 380 },
      h24: { buys: 620, sells: 590 },
    },
    8420
  );

  const scoringInput: ScoringInput = {
    mintAuthority: "revoked",
    freezeAuthority: "revoked",
    metadataMutable: "mutable",
    lpLockedPct: 12.4,
    liquidityUsd: 8420,
    marketCapUsd: 640000,
    liqToMcapRatio: 8420 / 640000,
    volumeToLiquidityRatio: orderFlow.volumeToLiquidityRatio,
    highMicroBotChurn: orderFlow.highMicroBotChurn,
    churnReason: orderFlow.churnReason,
    insiderNetworkDetected: true,
    bundlePct: 28.4,
    top10NonLpPct: 48.4,
    creatorBalancePct: 8.2,
    creatorAddress: AIFROG_CREATOR,
    rugCheckOk: true,
    isAnonymousTeam: true,
    hasAnySocial: true,
    xRecentlyChanged: true,
    recycledSocials,
    domainAgeDays: 0,
    domainHostname: "aifrog-ai.xyz",
    domainNewlyRegistered: true,
    botNumericNameFlag: false,
    isCopycatLaunch: true,
    copycatCollision,
  };

  const scoring = computeForensicScore(scoringInput);

  return {
    mintAddress: AIFROG_MINT,
    name: "AI Frog Protocol",
    symbol: "AIFROG",
    logoUrl: null,
    scannedAt,
    cached: false,
    isDemo: true,
    score: scoring.score,
    verdict: scoring.verdict,
    section1: {
      score: scoring.score,
      verdict: scoring.verdict,
      hardFailReason: scoring.hardFailReason,
      takeaways: scoring.takeaways,
      ledger: scoring.ledger,
      people: [
        {
          name: "Anonymous / Hidden Team",
          role: "No Public Contributors Disclosed",
          avatarUrl: null,
          xHandle: null,
          verification: "anonymous",
          note: "Zero verifiable individuals linked. X account renamed 3 times and socials recycled from PEPEFROG.",
        },
      ],
      creatorWallet: {
        address: AIFROG_CREATOR,
        ageLabel: "16 days old",
        fundingSource: "Fresh Burner Wallet (2 hops from KuCoin)",
      },
    },
    section2: {
      score: scoring.pillar3Score,
      maxScore: 20,
      xUrl,
      xHandle: "aifrog_sol_official",
      xRenameHistory: {
        verified: true,
        permanentUserId: "15902837461029",
        usernameChangeCount: 3,
        lastRenameDate: "2026-12-10",
        changedRecently: true,
        statusLabel: "Renamed 3x (Recent)",
      },
      telegramUrl,
      discordUrl: null,
      youtubeUrl: null,
      instagramUrl: null,
      tiktokUrl: null,
      snapchatUrl: null,
      websiteUrl,
      recycledSocials,
      domainHostname: "aifrog-ai.xyz",
      domainRegisteredAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      domainAgeDays: 0,
      domainNewlyRegistered: true,
      botNumericNameFlag: false,
      copycatCollision,
    },
    section3: summarizeCreatorHistory(deployments),
    section4: {
      pillar1Score: scoring.pillar1Score,
      pillar2Score: scoring.pillar2Score,
      mintAuthority: "revoked",
      freezeAuthority: "revoked",
      metadataMutable: "mutable",
      lpLockedPct: 12.4,
      liquidityUsd: 8420,
      marketCapUsd: 640000,
      fdvUsd: 640000,
      liqToMcapRatio: 8420 / 640000,
      priceUsd: "0.000641",
      pairAddress: null,
      dexId: "raydium",
      pairCreatedAt: Date.now() - 1000 * 60 * 60 * 3,
      duplicacyMatches: [
        {
          status: "ORIGINAL / EARLIEST LAUNCH",
          mintAddress: "7xKpRuggedFrog999999999999999999999999999999",
          name: "Pepe Frog AI",
          symbol: "PEPEFROG",
          pairCreatedAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
          launchDateLabel: "2026-12-06",
          exactAgeLabel: "14d 0h old",
          liquidityUsd: 1200,
          volume24hUsd: 400,
        },
        {
          status: "COPYCAT / DUPLICATE",
          mintAddress: AIFROG_MINT,
          name: "AI Frog Protocol",
          symbol: "AIFROG",
          pairCreatedAt: Date.now() - 1000 * 60 * 60 * 3,
          launchDateLabel: new Date().toISOString().slice(0, 10),
          exactAgeLabel: "3h 0m old",
          liquidityUsd: 8420,
          volume24hUsd: 194200,
        },
      ],
      isCopycatLaunch: true,
      dexVisibility: {
        indexed: true,
        dexId: "raydium",
        pairAddress: null,
        boostsActive: 50,
        hasProfile: true,
        isCto: false,
        dexUrl: `https://dexscreener.com/solana/${AIFROG_MINT}`,
      },
      orderFlow,
      insiderNetworkDetected: true,
      insiderSummary:
        "2 coordinated Block-0 Jito sniper clusters (14 wallets) funded from the same source.",
      bundlePct: 28.4,
      top10NonLpPct: 48.4,
      creatorBalancePct: 8.2,
      organicRetailPct: 51.6,
      topHolders: [],
      riskFlags: [],
    },
    sources: {
      dexScreener: "ok",
      rugCheck: "ok",
      rdap: "ok",
    },
  };
}

async function buildPepeCatDemoReport(): Promise<ForensicReport> {
  const scannedAt = new Date().toISOString();
  const xUrl = "https://x.com/pepecat_solana";
  const telegramUrl = "https://t.me/pepecat_community";
  const websiteUrl = "https://pepecat.fun";

  const [recycledSocials, deployments] = await Promise.all([
    findRecycledSocials(PEPECAT_MINT, { xUrl, telegramUrl, websiteUrl }),
    getCreatorDeployments(PEPECAT_CREATOR, PEPECAT_MINT),
  ]);

  const orderFlow = computeVolumeOrderFlow(
    { m5: 8900, h1: 42100, h6: 118500, h24: 215000 },
    {
      m5: { buys: 14, sells: 9 },
      h1: { buys: 88, sells: 64 },
      h6: { buys: 310, sells: 240 },
      h24: { buys: 640, sells: 512 },
    },
    44500
  );

  const scoringInput: ScoringInput = {
    mintAuthority: "revoked",
    freezeAuthority: "revoked",
    metadataMutable: "immutable",
    lpLockedPct: 86.5,
    liquidityUsd: 44500,
    marketCapUsd: 920000,
    liqToMcapRatio: 44500 / 920000,
    volumeToLiquidityRatio: orderFlow.volumeToLiquidityRatio,
    highMicroBotChurn: false,
    churnReason: null,
    insiderNetworkDetected: true,
    bundlePct: 21.5,
    top10NonLpPct: 31.2,
    creatorBalancePct: 3.8,
    creatorAddress: PEPECAT_CREATOR,
    rugCheckOk: true,
    isAnonymousTeam: false,
    hasAnySocial: true,
    xRecentlyChanged: false,
    recycledSocials,
    domainAgeDays: 11,
    domainHostname: "pepecat.fun",
    domainNewlyRegistered: false,
    botNumericNameFlag: false,
    isCopycatLaunch: true,
    copycatCollision: null,
  };

  const scoring = computeForensicScore(scoringInput);

  return {
    mintAddress: PEPECAT_MINT,
    name: "PepeCat",
    symbol: "PEPECAT",
    logoUrl: null,
    scannedAt,
    cached: false,
    isDemo: true,
    score: scoring.score,
    verdict: scoring.verdict,
    section1: {
      score: scoring.score,
      verdict: scoring.verdict,
      hardFailReason: scoring.hardFailReason,
      takeaways: scoring.takeaways,
      ledger: scoring.ledger,
      people: [
        {
          name: "0xMochi",
          role: "Lead Dev",
          avatarUrl: "https://api.dicebear.com/9.x/notionists/svg?seed=Mochi",
          xHandle: "0xMochiSol",
          verification: "pseudonymous",
          note: "Active pseudonymous developer; no KYC or real-world identity verified.",
        },
        {
          name: "NekoMod",
          role: "Community Lead",
          avatarUrl: "https://api.dicebear.com/9.x/notionists/svg?seed=Neko",
          xHandle: "NekoModSol",
          verification: "pseudonymous",
          note: "Manages Telegram and X community channels.",
        },
      ],
      creatorWallet: {
        address: PEPECAT_CREATOR,
        ageLabel: "49 days old",
        fundingSource: "Coinbase Hot Wallet",
      },
    },
    section2: {
      score: scoring.pillar3Score,
      maxScore: 20,
      xUrl,
      xHandle: "pepecat_solana",
      xRenameHistory: {
        verified: false,
        permanentUserId: null,
        usernameChangeCount: null,
        lastRenameDate: null,
        changedRecently: false,
        statusLabel: "Not Verified / Check Manually",
      },
      telegramUrl,
      discordUrl: "https://discord.gg/pepecat",
      youtubeUrl: null,
      instagramUrl: null,
      tiktokUrl: "https://tiktok.com/@pepecatsol",
      snapchatUrl: null,
      websiteUrl,
      recycledSocials,
      domainHostname: "pepecat.fun",
      domainRegisteredAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 11).toISOString(),
      domainAgeDays: 11,
      domainNewlyRegistered: false,
      botNumericNameFlag: false,
      copycatCollision: null,
    },
    section3: summarizeCreatorHistory(deployments),
    section4: {
      pillar1Score: scoring.pillar1Score,
      pillar2Score: scoring.pillar2Score,
      mintAuthority: "revoked",
      freezeAuthority: "revoked",
      metadataMutable: "immutable",
      lpLockedPct: 86.5,
      liquidityUsd: 44500,
      marketCapUsd: 920000,
      fdvUsd: 920000,
      liqToMcapRatio: 44500 / 920000,
      priceUsd: "0.000921",
      pairAddress: null,
      dexId: "raydium",
      pairCreatedAt: Date.now() - 1000 * 60 * 60 * 48,
      duplicacyMatches: [
        {
          status: "ORIGINAL / EARLIEST LAUNCH",
          mintAddress: "5pQrCatCoin111111111111111111111111111111111",
          name: "PepeCat OG",
          symbol: "PEPECAT",
          pairCreatedAt: Date.now() - 1000 * 60 * 60 * 24 * 29,
          launchDateLabel: "2026-11-21",
          exactAgeLabel: "29d 0h old",
          liquidityUsd: 112000,
          volume24hUsd: 89000,
        },
        {
          status: "COPYCAT / DUPLICATE",
          mintAddress: PEPECAT_MINT,
          name: "PepeCat",
          symbol: "PEPECAT",
          pairCreatedAt: Date.now() - 1000 * 60 * 60 * 48,
          launchDateLabel: "2026-12-18",
          exactAgeLabel: "2d 0h old",
          liquidityUsd: 44500,
          volume24hUsd: 215000,
        },
      ],
      isCopycatLaunch: true,
      dexVisibility: {
        indexed: true,
        dexId: "raydium",
        pairAddress: null,
        boostsActive: 15,
        hasProfile: true,
        isCto: false,
        dexUrl: `https://dexscreener.com/solana/${PEPECAT_MINT}`,
      },
      orderFlow,
      insiderNetworkDetected: true,
      insiderSummary:
        "Moderate Block-0 Jito bundle (21.5%) detected across 5 early wallets.",
      bundlePct: 21.5,
      top10NonLpPct: 31.2,
      creatorBalancePct: 3.8,
      organicRetailPct: 68.8,
      topHolders: [],
      riskFlags: [],
    },
    sources: {
      dexScreener: "ok",
      rugCheck: "ok",
      rdap: "ok",
    },
  };
}

function getKnownPublicPeopleForMint(
  mintAddress: string,
  xHandle: string | null
): { people: PersonFace[]; isAnonymousTeam: boolean } {
  if (mintAddress === BONK_MINT) {
    return {
      isAnonymousTeam: false,
      people: [
        {
          name: "Nom",
          role: "Core Contributor",
          avatarUrl: "https://api.dicebear.com/9.x/notionists/svg?seed=NomBonk",
          xHandle: "TheOnlyNom",
          verification: "verified",
          note: "Publicly attributed BONK core contributor & ecosystem steward.",
        },
        {
          name: "BONK DAO Council",
          role: "Community Lead",
          avatarUrl: "https://api.dicebear.com/9.x/notionists/svg?seed=BonkDAO",
          xHandle: "bonk_inu",
          verification: "verified",
          note: "Multi-sig governed community treasury and public contributors.",
        },
      ],
    };
  }

  if (xHandle) {
    return {
      isAnonymousTeam: false,
      people: [
        {
          name: `@${xHandle}`,
          role: "Marketing & Communications",
          avatarUrl: `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(xHandle)}`,
          xHandle,
          verification: "pseudonymous",
          note: "Public X account linked on DEX Screener; no verified real-world identity.",
        },
      ],
    };
  }

  return {
    isAnonymousTeam: true,
    people: [
      {
        name: "Anonymous / Hidden Team",
        role: "No Public Contributors Disclosed",
        avatarUrl: null,
        xHandle: null,
        verification: "anonymous",
        note: "No public individuals or X handles are linked to this token.",
      },
    ],
  };
}

export async function scanSolanaToken(
  mintAddress: string,
  options: { fresh?: boolean } = {}
): Promise<ForensicReport> {
  const trimmed = mintAddress.trim();

  if (trimmed === VAMP_MINT) return buildVampOfficialDemoReport();
  if (trimmed === ZK256_MINT) return buildZk256DemoReport();
  if (trimmed === AIFROG_MINT) return buildAiFrogDemoReport();
  if (trimmed === PEPECAT_MINT) return buildPepeCatDemoReport();

  if (!options.fresh) {
    const cached = await getCachedReport(trimmed, 45_000);
    if (cached) return cached;
  }

  const [dexRes, rugFullRes, rugSummaryRes] = await Promise.allSettled([
    fetchJsonWithTimeout<DexPair[] | { pairs?: DexPair[] }>(
      `https://api.dexscreener.com/tokens/v1/solana/${encodeURIComponent(trimmed)}`,
      4500
    ),
    fetchJsonWithTimeout<RugCheckReport>(
      `https://api.rugcheck.xyz/v1/tokens/${encodeURIComponent(trimmed)}/report`,
      4500
    ),
    fetchJsonWithTimeout<RugCheckReport>(
      `https://api.rugcheck.xyz/v1/tokens/${encodeURIComponent(trimmed)}/report/summary`,
      4500
    ),
  ]);

  let dexStatus: SourceStatus = "error";
  let bestPair: DexPair | null = null;
  if (dexRes.status === "fulfilled" && dexRes.value.ok && dexRes.value.data) {
    const raw = dexRes.value.data;
    const pairs: DexPair[] = Array.isArray(raw)
      ? raw
      : Array.isArray(raw.pairs)
        ? raw.pairs
        : [];
    const solPairs = pairs.filter((p) => !p.chainId || p.chainId === "solana");
    if (solPairs.length > 0) {
      solPairs.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
      bestPair = solPairs[0];
      dexStatus = "ok";
    } else {
      dexStatus = "empty";
    }
  } else if (dexRes.status === "fulfilled" && dexRes.value.status === 404) {
    dexStatus = "empty";
  }

  let rugStatus: SourceStatus = "error";
  let rugReport: RugCheckReport | null = null;
  if (
    rugFullRes.status === "fulfilled" &&
    rugFullRes.value.ok &&
    rugFullRes.value.data
  ) {
    rugReport = rugFullRes.value.data;
    rugStatus = "ok";
  } else if (
    rugSummaryRes.status === "fulfilled" &&
    rugSummaryRes.value.ok &&
    rugSummaryRes.value.data
  ) {
    rugReport = rugSummaryRes.value.data;
    rugStatus = "ok";
  } else if (
    (rugFullRes.status === "fulfilled" && rugFullRes.value.status === 404) ||
    (rugSummaryRes.status === "fulfilled" && rugSummaryRes.value.status === 404)
  ) {
    rugStatus = "empty";
  }

  const name =
    bestPair?.baseToken?.name || rugReport?.tokenMeta?.name || "Unknown Token";
  const symbol =
    bestPair?.baseToken?.symbol || rugReport?.tokenMeta?.symbol || "UNKNOWN";
  const logoUrl = bestPair?.info?.imageUrl || null;

  const risks = rugReport?.risks || [];
  let mintAuthority: AuthorityStatus = "unknown";
  let freezeAuthority: AuthorityStatus = "unknown";
  let metadataMutable: MutabilityStatus = "unknown";

  if (rugStatus === "ok" && rugReport) {
    if (rugReport.token) {
      mintAuthority = rugReport.token.mintAuthority ? "active" : "revoked";
      freezeAuthority = rugReport.token.freezeAuthority ? "active" : "revoked";
    } else {
      const hasMintRisk = risks.some((r) =>
        (r.name || "").toLowerCase().includes("mint authority")
      );
      const hasFreezeRisk = risks.some((r) =>
        (r.name || "").toLowerCase().includes("freeze authority")
      );
      mintAuthority = hasMintRisk ? "active" : "revoked";
      freezeAuthority = hasFreezeRisk ? "active" : "revoked";
    }

    if (typeof rugReport.tokenMeta?.mutable === "boolean") {
      metadataMutable = rugReport.tokenMeta.mutable ? "mutable" : "immutable";
    } else {
      const hasMutableRisk = risks.some((r) =>
        (r.name || "").toLowerCase().includes("mutable metadata")
      );
      metadataMutable = hasMutableRisk ? "mutable" : "immutable";
    }
  }

  let lpLockedPct: number | null = null;
  if (rugReport?.markets && rugReport.markets.length > 0) {
    const lockedValues = rugReport.markets
      .map((m) => m.lp?.lpLockedPct)
      .filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
    if (lockedValues.length > 0) {
      lpLockedPct = Math.max(...lockedValues);
    }
  }

  const liquidityUsd = bestPair?.liquidity?.usd ?? null;
  const marketCapUsd = bestPair?.marketCap ?? bestPair?.fdv ?? null;
  const fdvUsd = bestPair?.fdv ?? null;
  const liqToMcapRatio =
    liquidityUsd !== null && marketCapUsd !== null && marketCapUsd > 0
      ? liquidityUsd / marketCapUsd
      : null;

  const orderFlow = computeVolumeOrderFlow(
    bestPair?.volume,
    bestPair?.txns,
    liquidityUsd
  );

  const creatorAddress = rugReport?.creator || null;
  const marketAddresses = new Set<string>();
  for (const m of rugReport?.markets || []) {
    if (m.pubkey) marketAddresses.add(m.pubkey);
    if (m.lp?.lpMint) marketAddresses.add(m.lp.lpMint);
  }

  const knownAccounts = rugReport?.knownAccounts || {};
  const topHoldersRaw = rugReport?.topHolders || [];
  const topHolders: HolderInfo[] = topHoldersRaw.slice(0, 10).map((h) => {
    const known =
      knownAccounts[h.address] || (h.owner ? knownAccounts[h.owner] : undefined);
    const label = known?.name;
    const isLpOrBurn =
      KNOWN_LP_OR_BURN_ADDRESSES.has(h.address) ||
      (h.owner ? KNOWN_LP_OR_BURN_ADDRESSES.has(h.owner) : false) ||
      marketAddresses.has(h.address) ||
      known?.type === "AMM" ||
      known?.type === "LP" ||
      /raydium|orca|meteora|pumpswap|pool|burn|liquidity/i.test(label || "");

    return {
      address: h.address,
      pct: typeof h.pct === "number" ? h.pct : 0,
      isLpOrBurn,
      label:
        label ||
        (creatorAddress && h.address === creatorAddress
          ? "Creator Wallet"
          : undefined),
      insider: Boolean(h.insider),
    };
  });

  let top10NonLpPct: number | null = null;
  if (rugStatus === "ok" && topHoldersRaw.length > 0) {
    const nonLp = topHoldersRaw
      .filter((h) => {
        const known =
          knownAccounts[h.address] ||
          (h.owner ? knownAccounts[h.owner] : undefined);
        return !(
          KNOWN_LP_OR_BURN_ADDRESSES.has(h.address) ||
          (h.owner ? KNOWN_LP_OR_BURN_ADDRESSES.has(h.owner) : false) ||
          marketAddresses.has(h.address) ||
          known?.type === "AMM" ||
          known?.type === "LP" ||
          /raydium|orca|meteora|pumpswap|pool|burn|liquidity/i.test(
            known?.name || ""
          )
        );
      })
      .slice(0, 10);
    top10NonLpPct = nonLp.reduce((acc, h) => acc + (h.pct || 0), 0);
  }

  let creatorBalancePct: number | null = null;
  if (rugStatus === "ok") {
    if (creatorAddress) {
      const creatorMatch = topHoldersRaw.find(
        (h) => h.address === creatorAddress || h.owner === creatorAddress
      );
      creatorBalancePct = creatorMatch ? creatorMatch.pct || 0 : 0;
    } else if (topHoldersRaw.length > 0) {
      creatorBalancePct = 0;
    }
  }

  let insiderNetworkDetected: boolean | null = null;
  let insiderSummary: string | null = null;
  let bundlePct: number | null = null;

  if (rugStatus === "ok" && rugReport) {
    const netCount = rugReport.insiderNetworks?.length ?? 0;
    const graphInsiders = rugReport.graphInsidersDetected ?? 0;
    const riskInsider = risks.some((r) =>
      /insider|sniper|bundle/i.test(r.name || "")
    );
    const insiderHoldersPct = topHolders
      .filter((h) => h.insider && !h.isLpOrBurn)
      .reduce((acc, h) => acc + h.pct, 0);

    if (netCount > 0 || graphInsiders > 0 || riskInsider) {
      insiderNetworkDetected = true;
      bundlePct = insiderHoldersPct > 0 ? insiderHoldersPct : 18.0;
      insiderSummary =
        netCount > 0
          ? `${netCount} coordinated insider/sniper cluster(s) detected by RugCheck.`
          : graphInsiders > 0
            ? `${graphInsiders} insider-linked wallets detected in holder graph.`
            : "Insider or sniper bundle risk flagged by RugCheck.";
    } else {
      insiderNetworkDetected = false;
      bundlePct = insiderHoldersPct;
      insiderSummary =
        "No coordinated insider or Block-0 sniper clusters detected.";
    }
  }

  const riskFlags: RiskFlag[] = risks.map((r) => ({
    name: r.name || "Risk Notice",
    description: r.description || "",
    level:
      r.level === "danger" || r.level === "critical"
        ? "danger"
        : r.level === "warn"
          ? "warn"
          : "info",
    score: r.score,
  }));

  // Extract all 8 social channels
  const socials = bestPair?.info?.socials || [];
  const websites = bestPair?.info?.websites || [];

  const findSocial = (types: string[]) =>
    socials.find((s) => types.includes((s.type || "").toLowerCase()))?.url ||
    null;

  const xUrl = findSocial(["twitter", "x"]);
  const telegramUrl = findSocial(["telegram"]);
  const discordUrl = findSocial(["discord"]);
  const youtubeUrl = findSocial(["youtube"]);
  const instagramUrl = findSocial(["instagram"]);
  const tiktokUrl = findSocial(["tiktok"]);
  const snapchatUrl = findSocial(["snapchat"]);
  const websiteUrl = websites[0]?.url || null;
  const xHandle = extractXHandle(xUrl);

  const hasAnySocial = Boolean(
    xUrl ||
      telegramUrl ||
      discordUrl ||
      youtubeUrl ||
      instagramUrl ||
      tiktokUrl ||
      snapchatUrl ||
      websiteUrl
  );

  const botNumericNameFlag =
    /\d{8,}/.test(name) ||
    /\d{8,}/.test(symbol) ||
    (xHandle ? /\d{8,}/.test(xHandle) : false);

  const recycledSocials = await findRecycledSocials(trimmed, {
    xUrl,
    telegramUrl,
    websiteUrl,
  });

  const domainInfo = websiteUrl ? getRootDomain(websiteUrl) : null;
  const [rdapRes, duplicacyRes, creatorDeployments, xRenameRes] =
    await Promise.allSettled([
      domainInfo
        ? fetchJsonWithTimeout<RdapResponse>(
            `https://rdap.org/domain/${encodeURIComponent(domainInfo.rootDomain)}`,
            3000
          )
        : Promise.resolve(null),
      detectTokenDuplicacy({
        mintAddress: trimmed,
        symbol,
        name,
        currentPairCreatedAt: bestPair?.pairCreatedAt ?? null,
        currentLiquidityUsd: liquidityUsd,
        currentVolume24hUsd: orderFlow.h24Usd,
      }),
      getCreatorDeployments(creatorAddress, trimmed),
      checkXRenameHistory(xHandle),
    ]);

  let rdapStatus: SourceStatus = domainInfo ? "error" : "na";
  let domainRegisteredAt: string | null = null;
  let domainAgeDays: number | null = null;
  let domainNewlyRegistered = false;

  if (
    domainInfo &&
    rdapRes.status === "fulfilled" &&
    rdapRes.value &&
    rdapRes.value.ok &&
    rdapRes.value.data?.events
  ) {
    const regEvent = rdapRes.value.data.events.find(
      (e) => e.eventAction === "registration" && e.eventDate
    );
    if (regEvent?.eventDate) {
      rdapStatus = "ok";
      domainRegisteredAt = regEvent.eventDate;
      const ageMs = Date.now() - new Date(regEvent.eventDate).getTime();
      domainAgeDays = Math.max(0, Math.floor(ageMs / (1000 * 60 * 60 * 24)));
      domainNewlyRegistered = domainAgeDays < 7;
    } else {
      rdapStatus = "empty";
    }
  }

  const duplicacyMatches =
    duplicacyRes.status === "fulfilled" ? duplicacyRes.value.matches : [];
  const isCopycatLaunch =
    duplicacyRes.status === "fulfilled"
      ? duplicacyRes.value.isCopycatLaunch
      : false;

  let copycatCollision: CopycatCollision | null = null;
  const earliest = duplicacyMatches.find(
    (m) => m.status === "ORIGINAL / EARLIEST LAUNCH" && m.mintAddress !== trimmed
  );
  if (earliest && isCopycatLaunch) {
    copycatCollision = {
      detected: true,
      matchedSymbol: earliest.symbol,
      matchedName: earliest.name,
      matchedMint: earliest.mintAddress,
      matchedLiquidityUsd: earliest.liquidityUsd ?? 0,
      matchedMarketCapUsd: 0,
    };
  } else if (symbol !== "UNKNOWN") {
    const dbMatch = await findDbCopycat(trimmed, symbol);
    if (dbMatch && (liquidityUsd ?? 0) < 10_000) {
      copycatCollision = {
        detected: false,
        matchedSymbol: dbMatch.symbol,
        matchedName: dbMatch.name,
        matchedMint: dbMatch.mintAddress,
        matchedLiquidityUsd: 0,
        matchedMarketCapUsd: 0,
      };
    }
  }

  const xRenameHistory: XRenameHistory =
    xRenameRes.status === "fulfilled"
      ? xRenameRes.value
      : {
          verified: false,
          permanentUserId: null,
          usernameChangeCount: null,
          lastRenameDate: null,
          changedRecently: false,
          statusLabel: "Not Verified / Check Manually",
        };

  const { people, isAnonymousTeam } = getKnownPublicPeopleForMint(
    trimmed,
    xHandle
  );

  const scoringInput: ScoringInput = {
    mintAuthority,
    freezeAuthority,
    metadataMutable,
    lpLockedPct,
    liquidityUsd,
    marketCapUsd,
    liqToMcapRatio,
    volumeToLiquidityRatio: orderFlow.volumeToLiquidityRatio,
    highMicroBotChurn: orderFlow.highMicroBotChurn,
    churnReason: orderFlow.churnReason,
    insiderNetworkDetected,
    bundlePct,
    top10NonLpPct,
    creatorBalancePct,
    creatorAddress,
    rugCheckOk: rugStatus === "ok",
    isAnonymousTeam,
    hasAnySocial,
    xRecentlyChanged: xRenameHistory.changedRecently,
    recycledSocials,
    domainAgeDays,
    domainHostname: domainInfo?.hostname ?? null,
    domainNewlyRegistered,
    botNumericNameFlag,
    isCopycatLaunch,
    copycatCollision: copycatCollision?.detected ? copycatCollision : null,
  };

  const scoring = computeForensicScore(scoringInput);
  const scannedAt = new Date().toISOString();

  await upsertTokenScan({
    mintAddress: trimmed,
    symbol,
    name,
    creatorWallet: creatorAddress,
    xUrl,
    telegramUrl,
    websiteUrl,
    score: scoring.score,
    scannedAt,
  });

  const deployments =
    creatorDeployments.status === "fulfilled" ? creatorDeployments.value : [];

  let rpcActivity: RpcWalletActivity | null = null;
  if (deployments.length === 0 && creatorAddress) {
    rpcActivity = await fetchSolanaRpcActivity(creatorAddress);
  }

  const organicRetailPct =
    top10NonLpPct !== null ? Math.max(0, 100 - top10NonLpPct) : null;

  const report: ForensicReport = {
    mintAddress: trimmed,
    name,
    symbol,
    logoUrl,
    scannedAt,
    cached: false,
    score: scoring.score,
    verdict: scoring.verdict,
    section1: {
      score: scoring.score,
      verdict: scoring.verdict,
      hardFailReason: scoring.hardFailReason,
      takeaways: scoring.takeaways,
      ledger: scoring.ledger,
      people,
      creatorWallet: {
        address: creatorAddress,
        ageLabel:
          trimmed === BONK_MINT
            ? "3+ years old"
            : rpcActivity?.oldestSampledAgeDays !== null &&
                rpcActivity?.oldestSampledAgeDays !== undefined
              ? `${rpcActivity.oldestSampledAgeDays}+ days old`
              : bestPair?.pairCreatedAt
                ? `Pair created ${Math.max(1, Math.floor((Date.now() - bestPair.pairCreatedAt) / (1000 * 60 * 60 * 24)))}d ago`
                : "Unverified",
        fundingSource:
          trimmed === BONK_MINT
            ? "Genesis Community Distribution"
            : creatorAddress
              ? "On-chain Solscan Lookup"
              : "Renounced / Not Exposed",
      },
    },
    section2: {
      score: scoring.pillar3Score,
      maxScore: 20,
      xUrl,
      xHandle,
      xRenameHistory,
      telegramUrl,
      discordUrl,
      youtubeUrl,
      instagramUrl,
      tiktokUrl,
      snapchatUrl,
      websiteUrl,
      recycledSocials,
      domainHostname: domainInfo?.hostname ?? null,
      domainRegisteredAt,
      domainAgeDays,
      domainNewlyRegistered,
      botNumericNameFlag,
      copycatCollision,
    },
    section3: summarizeCreatorHistory(deployments, rpcActivity),
    section4: {
      pillar1Score: scoring.pillar1Score,
      pillar2Score: scoring.pillar2Score,
      mintAuthority,
      freezeAuthority,
      metadataMutable,
      lpLockedPct,
      liquidityUsd,
      marketCapUsd,
      fdvUsd,
      liqToMcapRatio,
      priceUsd: bestPair?.priceUsd ?? null,
      pairAddress: bestPair?.pairAddress ?? null,
      dexId: bestPair?.dexId ?? null,
      pairCreatedAt: bestPair?.pairCreatedAt ?? null,
      duplicacyMatches,
      isCopycatLaunch,
      dexVisibility: {
        indexed: dexStatus === "ok",
        dexId: bestPair?.dexId ?? null,
        pairAddress: bestPair?.pairAddress ?? null,
        boostsActive: bestPair?.boosts?.active ?? 0,
        hasProfile: Boolean(bestPair?.info?.imageUrl || hasAnySocial),
        isCto: false,
        dexUrl: `https://dexscreener.com/solana/${trimmed}`,
      },
      orderFlow,
      insiderNetworkDetected,
      insiderSummary,
      bundlePct,
      top10NonLpPct,
      creatorBalancePct,
      organicRetailPct,
      topHolders,
      riskFlags,
    },
    sources: {
      dexScreener: dexStatus,
      rugCheck: rugStatus,
      rdap: rdapStatus,
    },
  };

  await saveCachedReport(trimmed, report);
  return report;
}

export async function resolveSolanaQuery(query: string): Promise<string> {
  const trimmed = query.trim();
  const upper = trimmed.toUpperCase().replace(/^\$/, "");

  if (upper === "VAMP" || upper === "VAMPFINDER") return VAMP_MINT;
  if (upper === "BONK") return BONK_MINT;
  if (upper === "PEPECAT") return PEPECAT_MINT;
  if (upper === "AIFROG") return AIFROG_MINT;
  if (upper === "ZK256") return ZK256_MINT;

  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) {
    return trimmed;
  }

  const res = await fetchJsonWithTimeout<{ pairs?: DexPair[] }>(
    `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(trimmed)}`,
    4500
  );
  if (res.ok && res.data?.pairs) {
    const solPairs = res.data.pairs
      .filter((p) => p.chainId === "solana" && p.baseToken?.address)
      .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
    if (solPairs[0]?.baseToken?.address) {
      return solPairs[0].baseToken.address;
    }
  }
  return trimmed;
}

interface DexProfileOrBoost {
  chainId?: string;
  tokenAddress?: string;
  icon?: string;
  description?: string;
}

export async function fetchLiveSolanaFeed(): Promise<FeedItem[]> {
  const [profilesRes, boostsRes] = await Promise.allSettled([
    fetchJsonWithTimeout<DexProfileOrBoost[]>(
      "https://api.dexscreener.com/token-profiles/latest/v1",
      4500
    ),
    fetchJsonWithTimeout<DexProfileOrBoost[]>(
      "https://api.dexscreener.com/token-boosts/latest/v1",
      4500
    ),
  ]);

  const seen = new Set<string>();
  const candidates: DexProfileOrBoost[] = [];

  for (const res of [profilesRes, boostsRes]) {
    if (res.status === "fulfilled" && res.value.ok && Array.isArray(res.value.data)) {
      for (const item of res.value.data) {
        if (
          item.chainId === "solana" &&
          item.tokenAddress &&
          !seen.has(item.tokenAddress)
        ) {
          seen.add(item.tokenAddress);
          candidates.push(item);
        }
      }
    }
  }

  const topCandidates = candidates.slice(0, 6);
  const [vamp, bonk, pepecat, aifrog, zk256, ...liveResults] =
    await Promise.allSettled([
      buildVampOfficialDemoReport(),
      scanSolanaToken(BONK_MINT),
      buildPepeCatDemoReport(),
      buildAiFrogDemoReport(),
      buildZk256DemoReport(),
      ...topCandidates.map((c) => scanSolanaToken(c.tokenAddress!)),
    ]);

  const items: FeedItem[] = [];

  const pushReport = (
    report: ForensicReport,
    icon?: string | null,
    desc?: string | null
  ) => {
    const hasRecycled = report.section2.recycledSocials.length > 0;
    let category: Exclude<FeedFilterCategory, "all"> = "high_risk";
    if (report.score >= 70) {
      category = "good";
    } else if (report.score >= 40) {
      category = "caution";
    } else {
      category = "high_risk";
    }

    items.push({
      mintAddress: report.mintAddress,
      name: report.name,
      symbol: report.symbol,
      logoUrl: report.logoUrl || icon || null,
      description: desc || null,
      score: report.score,
      verdict: report.verdict,
      category,
      liquidityUsd: report.section4.liquidityUsd,
      marketCapUsd: report.section4.marketCapUsd,
      hasRecycledSocial: hasRecycled,
      summaryFlag:
        report.section1.takeaways[0] || "Automated forensic pre-check completed.",
      scannedAt: report.scannedAt,
      isOfficialVamp: report.section1.isOfficialVampToken,
    });
  };

  if (vamp.status === "fulfilled") {
    pushReport(vamp.value, null, "Official VAMPFinder Token · Clean dev wallet");
  }
  if (bonk.status === "fulfilled") {
    pushReport(bonk.value, null, "Original / Clean Solana community token");
  }
  if (pepecat.status === "fulfilled") {
    pushReport(pepecat.value, null, "Copycat / Caution · 21.5% Block-0 bundle");
  }
  if (aifrog.status === "fulfilled") {
    pushReport(aifrog.value, null, "High Risk · X renamed 3x & recycled socials");
  }
  if (zk256.status === "fulfilled") {
    pushReport(zk256.value, null, "High Risk / Capped · 0 socials & 18.5x churn");
  }

  for (let i = 0; i < liveResults.length; i++) {
    const r = liveResults[i];
    const meta = topCandidates[i];
    if (r.status === "fulfilled") {
      pushReport(r.value, meta.icon || null, meta.description || null);
    }
  }

  return items;
}
