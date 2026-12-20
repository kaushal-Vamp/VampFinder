export type VerdictType =
  | "GOOD TO GO"
  | "CAUTION"
  | "HIGH RISK / SPAM";

export type AuthorityStatus = "revoked" | "active" | "unknown";
export type MutabilityStatus = "immutable" | "mutable" | "unknown";
export type SourceStatus = "ok" | "empty" | "error" | "na";

export type FaceVerificationStatus =
  | "verified"
  | "pseudonymous"
  | "anonymous";

export interface ScoreLedgerItem {
  label: string;
  delta: number;
  status: "earned" | "deducted" | "unverified";
}

export interface PersonFace {
  name: string;
  role: string;
  avatarUrl: string | null;
  xHandle: string | null;
  verification: FaceVerificationStatus;
  note?: string;
}

export interface CreatorWalletInfo {
  address: string | null;
  ageLabel: string;
  fundingSource: string;
}

export interface CreatorDeployment {
  mintAddress: string;
  name: string;
  symbol: string;
  launchDate: string;
  peakMarketCapUsd: number | null;
  creatorAction: string;
  outcome: "Liquidity Pulled" | "Dead -99%" | "Active / Blue-Chip" | "Monitoring";
}

export interface RpcWalletActivity {
  checked: boolean;
  signatureCount: number;
  oldestSampledAgeDays: number | null;
  summary: string;
}

export interface CreatorHistorySummary {
  hasPriorLaunches: boolean;
  totalLaunched: number;
  survivedCount: number;
  ruggedCount: number;
  rugRatePct: number | null;
  deployments: CreatorDeployment[];
  rpcActivity: RpcWalletActivity | null;
}

export interface XRenameHistory {
  verified: boolean;
  permanentUserId: string | null;
  usernameChangeCount: number | null;
  lastRenameDate: string | null;
  changedRecently: boolean;
  statusLabel: string;
}

export interface DuplicateCoinMatch {
  status: "ORIGINAL / EARLIEST LAUNCH" | "COPYCAT / DUPLICATE";
  mintAddress: string;
  name: string;
  symbol: string;
  pairCreatedAt: number | null;
  launchDateLabel: string;
  exactAgeLabel: string;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
}

export interface TxnBucket {
  buys: number;
  sells: number;
}

export interface VolumeOrderFlow {
  m5Usd: number | null;
  h1Usd: number | null;
  h6Usd: number | null;
  h24Usd: number | null;
  txns: {
    m5: TxnBucket;
    h1: TxnBucket;
    h6: TxnBucket;
    h24: TxnBucket;
  } | null;
  buyPressurePct: number | null;
  avgOrderSizeUsd: number | null;
  volumeToLiquidityRatio: number | null;
  orderFlowBias: "Buy-Dominated" | "Sell-Heavy" | "Balanced" | "Unverified";
  estimatedWhalePct: number | null;
  estimatedRetailPct: number | null;
  highMicroBotChurn: boolean;
  churnReason: string | null;
}

export interface DexScreenerVisibility {
  indexed: boolean;
  dexId: string | null;
  pairAddress: string | null;
  boostsActive: number;
  hasProfile: boolean;
  isCto: boolean;
  dexUrl: string;
}

export interface HolderInfo {
  address: string;
  pct: number;
  isLpOrBurn: boolean;
  label?: string;
  insider?: boolean;
}

export interface RiskFlag {
  name: string;
  description: string;
  level: "info" | "warn" | "danger";
  score?: number;
}

export interface RecycledSocialMatch {
  type: "x" | "telegram" | "website";
  url: string;
  previousMint: string;
  previousSymbol: string;
  previousName: string;
  scannedAt: string;
}

export interface CopycatCollision {
  detected: boolean;
  matchedSymbol: string;
  matchedName: string;
  matchedMint: string;
  matchedLiquidityUsd: number;
  matchedMarketCapUsd: number;
}

export interface Section1People {
  score: number;
  verdict: VerdictType;
  hardFailReason: string | null;
  takeaways: string[];
  ledger: ScoreLedgerItem[];
  people: PersonFace[];
  creatorWallet: CreatorWalletInfo;
  isOfficialVampToken?: boolean;
}

export interface Section2Socials {
  score: number;
  maxScore: 20;
  xUrl: string | null;
  xHandle: string | null;
  xRenameHistory: XRenameHistory;
  telegramUrl: string | null;
  discordUrl: string | null;
  youtubeUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  snapchatUrl: string | null;
  websiteUrl: string | null;
  recycledSocials: RecycledSocialMatch[];
  domainHostname: string | null;
  domainRegisteredAt: string | null;
  domainAgeDays: number | null;
  domainNewlyRegistered: boolean;
  botNumericNameFlag: boolean;
  copycatCollision: CopycatCollision | null;
}

export interface Section4MarketAndContract {
  pillar1Score: number;
  pillar2Score: number;
  mintAuthority: AuthorityStatus;
  freezeAuthority: AuthorityStatus;
  metadataMutable: MutabilityStatus;
  lpLockedPct: number | null;
  liquidityUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  liqToMcapRatio: number | null;
  priceUsd: string | null;
  pairAddress: string | null;
  dexId: string | null;
  pairCreatedAt: number | null;
  duplicacyMatches: DuplicateCoinMatch[];
  isCopycatLaunch: boolean;
  dexVisibility: DexScreenerVisibility;
  orderFlow: VolumeOrderFlow;
  insiderNetworkDetected: boolean | null;
  insiderSummary: string | null;
  bundlePct: number | null;
  top10NonLpPct: number | null;
  creatorBalancePct: number | null;
  organicRetailPct: number | null;
  topHolders: HolderInfo[];
  riskFlags: RiskFlag[];
}

export interface ForensicReport {
  mintAddress: string;
  name: string;
  symbol: string;
  logoUrl: string | null;
  scannedAt: string;
  cached: boolean;
  isDemo?: boolean;
  score: number;
  verdict: VerdictType;
  section1: Section1People;
  section2: Section2Socials;
  section3: CreatorHistorySummary;
  section4: Section4MarketAndContract;
  sources: {
    dexScreener: SourceStatus;
    rugCheck: SourceStatus;
    rdap: SourceStatus;
  };
}

export type FeedFilterCategory =
  | "all"
  | "good"
  | "caution"
  | "high_risk";

export interface FeedItem {
  mintAddress: string;
  name: string;
  symbol: string;
  logoUrl: string | null;
  description: string | null;
  score: number;
  verdict: VerdictType;
  category: Exclude<FeedFilterCategory, "all">;
  liquidityUsd: number | null;
  marketCapUsd: number | null;
  hasRecycledSocial: boolean;
  summaryFlag: string;
  scannedAt: string;
  isOfficialVamp?: boolean;
}
