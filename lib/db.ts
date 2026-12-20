import { createClient, type Client } from "@libsql/client";
import type {
  CreatorDeployment,
  ForensicReport,
  RecycledSocialMatch,
} from "./types";

let clientInstance: Client | null = null;
let initPromise: Promise<boolean> | null = null;
let sqliteAvailable = true;

export const VAMP_MINT = "VAMPxOfficialDemo99999999999999999999999999";
export const BONK_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
export const PEPECAT_MINT = "PEPECAT7xDemoCautionBundled11111111111111111";
export const AIFROG_MINT = "AIFrog9xDemoHighRisk111111111111111111111111";
export const ZK256_MINT = "ZK256xDemoCritical9999999999999999999999999";

export const VAMP_CREATOR = "VAMPDevWallet1111111111111111111111111111111";
export const ZK256_CREATOR = "3zK256BurnerWallet88888888888888888888888888";
export const AIFROG_CREATOR = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";
export const PEPECAT_CREATOR = "6kLmNpQ2vR8sT4wXyZ9aB3cD5eF7gH1jK2mN4pQ6rS8t";
export const BONK_CREATOR = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

// In-memory fallback store for serverless / read-only filesystems (e.g. Vercel)
interface MemoryScanRecord {
  mintAddress: string;
  symbol: string;
  name: string;
  creatorWallet: string | null;
  xUrl: string | null;
  telegramUrl: string | null;
  websiteUrl: string | null;
  score: number;
  scannedAt: string;
}

const memoryScans = new Map<string, MemoryScanRecord>([
  [
    "7xKpRuggedFrog999999999999999999999999999999",
    {
      mintAddress: "7xKpRuggedFrog999999999999999999999999999999",
      symbol: "PEPEFROG",
      name: "Pepe Frog AI (Rugged)",
      creatorWallet: AIFROG_CREATOR,
      xUrl: "x.com/aifrog_sol_official",
      telegramUrl: "t.me/aifrog_portal",
      websiteUrl: "aifrog-ai.xyz",
      score: 11,
      scannedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    },
  ],
  [
    VAMP_MINT,
    {
      mintAddress: VAMP_MINT,
      symbol: "VAMP",
      name: "VAMPFinder",
      creatorWallet: VAMP_CREATOR,
      xUrl: "x.com/vampfindersol",
      telegramUrl: "t.me/vampfinder_official",
      websiteUrl: "vampfinder.io",
      score: 100,
      scannedAt: new Date().toISOString(),
    },
  ],
  [
    BONK_MINT,
    {
      mintAddress: BONK_MINT,
      symbol: "BONK",
      name: "Bonk",
      creatorWallet: BONK_CREATOR,
      xUrl: "x.com/bonk_inu",
      telegramUrl: null,
      websiteUrl: "bonkcoin.com",
      score: 86,
      scannedAt: new Date().toISOString(),
    },
  ],
  [
    PEPECAT_MINT,
    {
      mintAddress: PEPECAT_MINT,
      symbol: "PEPECAT",
      name: "PepeCat",
      creatorWallet: PEPECAT_CREATOR,
      xUrl: "x.com/pepecat_solana",
      telegramUrl: "t.me/pepecat_community",
      websiteUrl: "pepecat.fun",
      score: 40,
      scannedAt: new Date().toISOString(),
    },
  ],
  [
    AIFROG_MINT,
    {
      mintAddress: AIFROG_MINT,
      symbol: "AIFROG",
      name: "AI Frog Protocol",
      creatorWallet: AIFROG_CREATOR,
      xUrl: "x.com/aifrog_sol_official",
      telegramUrl: "t.me/aifrog_portal",
      websiteUrl: "aifrog-ai.xyz",
      score: 0,
      scannedAt: new Date().toISOString(),
    },
  ],
  [
    ZK256_MINT,
    {
      mintAddress: ZK256_MINT,
      symbol: "ZK256",
      name: "ZK25600000000",
      creatorWallet: ZK256_CREATOR,
      xUrl: null,
      telegramUrl: null,
      websiteUrl: null,
      score: 0,
      scannedAt: new Date().toISOString(),
    },
  ],
]);

const memoryDeployments: Record<string, CreatorDeployment[]> = {
  [VAMP_CREATOR]: [
    {
      mintAddress: VAMP_MINT,
      name: "VAMPFinder",
      symbol: "VAMP",
      launchDate: "2026-12-01",
      peakMarketCapUsd: 4800000,
      creatorAction: "0.5 SOL initial dev buy · LP 100% burned",
      outcome: "Active / Blue-Chip",
    },
  ],
  [ZK256_CREATOR]: [
    {
      mintAddress: "1xZkPriorRug55555555555555555555555555555555",
      name: "ZK99998888",
      symbol: "ZK99",
      launchDate: "2026-12-08",
      peakMarketCapUsd: 145000,
      creatorAction: "Drained LP via sniper cluster",
      outcome: "Liquidity Pulled",
    },
    {
      mintAddress: "2xZkPriorDead4444444444444444444444444444444",
      name: "ZeroK Pump",
      symbol: "ZKPUMP",
      launchDate: "2026-12-02",
      peakMarketCapUsd: 88000,
      creatorAction: "Dumped 100% in 19 mins",
      outcome: "Dead -99%",
    },
  ],
  [AIFROG_CREATOR]: [
    {
      mintAddress: "7xKpRuggedFrog999999999999999999999999999999",
      name: "Pepe Frog AI",
      symbol: "PEPEFROG",
      launchDate: "2026-11-29",
      peakMarketCapUsd: 420000,
      creatorAction: "Dumped 100% in 12 mins",
      outcome: "Liquidity Pulled",
    },
    {
      mintAddress: "4mNpRuggedDoge888888888888888888888888888888",
      name: "DogeGPT Solana",
      symbol: "DOGEGPT",
      launchDate: "2026-11-18",
      peakMarketCapUsd: 185000,
      creatorAction: "Pulled LP after 4 hours",
      outcome: "Liquidity Pulled",
    },
    {
      mintAddress: "2zQrDeadCat77777777777777777777777777777777",
      name: "Turbo Cat",
      symbol: "TCAT",
      launchDate: "2026-11-04",
      peakMarketCapUsd: 94000,
      creatorAction: "Sold 92% via 6 sniper wallets",
      outcome: "Dead -99%",
    },
    {
      mintAddress: "8vWxSurvivor66666666666666666666666666666666",
      name: "Solana Meme Index",
      symbol: "SMIDX",
      launchDate: "2026-10-12",
      peakMarketCapUsd: 610000,
      creatorAction: "Exited position slowly",
      outcome: "Active / Blue-Chip",
    },
  ],
  [PEPECAT_CREATOR]: [
    {
      mintAddress: "5pQrCatCoin111111111111111111111111111111111",
      name: "Whiskers Protocol",
      symbol: "WHISK",
      launchDate: "2026-11-21",
      peakMarketCapUsd: 890000,
      creatorAction: "Still holding 3.1%",
      outcome: "Active / Blue-Chip",
    },
    {
      mintAddress: "3kMnDeadMeme22222222222222222222222222222222",
      name: "Laser Kitty",
      symbol: "LKITTY",
      launchDate: "2026-10-28",
      peakMarketCapUsd: 110000,
      creatorAction: "Abandoned liquidity after 18h",
      outcome: "Dead -99%",
    },
  ],
};

const memoryCache = new Map<string, { report: ForensicReport; scannedAt: number }>();

function getClient(): Client {
  if (!clientInstance) {
    const dbUrl =
      process.env.VERCEL === "1" ? "file:/tmp/vampfinder.db" : "file:vampfinder.db";
    clientInstance = createClient({ url: dbUrl });
  }
  return clientInstance;
}

async function ensureInitialized(): Promise<Client | null> {
  if (!sqliteAvailable) return null;
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const db = getClient();
        await db.executeMultiple(`
          CREATE TABLE IF NOT EXISTS token_scans (
            mint_address TEXT PRIMARY KEY,
            symbol TEXT,
            name TEXT,
            creator_wallet TEXT,
            x_url TEXT,
            telegram_url TEXT,
            website_url TEXT,
            score INTEGER,
            scanned_at TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS idx_token_scans_x ON token_scans(x_url);
          CREATE INDEX IF NOT EXISTS idx_token_scans_tg ON token_scans(telegram_url);
          CREATE INDEX IF NOT EXISTS idx_token_scans_web ON token_scans(website_url);
          CREATE INDEX IF NOT EXISTS idx_token_scans_creator ON token_scans(creator_wallet);

          CREATE TABLE IF NOT EXISTS creator_deployments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            creator_wallet TEXT NOT NULL,
            mint_address TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            symbol TEXT NOT NULL,
            launch_date TEXT NOT NULL,
            peak_mcap_usd REAL,
            creator_action TEXT NOT NULL,
            outcome TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS idx_creator_dep_wallet ON creator_deployments(creator_wallet);

          CREATE TABLE IF NOT EXISTS scan_cache (
            mint_address TEXT PRIMARY KEY,
            report_json TEXT NOT NULL,
            scanned_at INTEGER NOT NULL
          );
        `);

        for (const rec of memoryScans.values()) {
          await db.execute({
            sql: `INSERT OR IGNORE INTO token_scans
              (mint_address, symbol, name, creator_wallet, x_url, telegram_url, website_url, score, scanned_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              rec.mintAddress,
              rec.symbol,
              rec.name,
              rec.creatorWallet,
              rec.xUrl,
              rec.telegramUrl,
              rec.websiteUrl,
              rec.score,
              rec.scannedAt,
            ],
          });
        }

        for (const [wallet, deps] of Object.entries(memoryDeployments)) {
          for (const d of deps) {
            await db.execute({
              sql: `INSERT OR IGNORE INTO creator_deployments
                (creator_wallet, mint_address, name, symbol, launch_date, peak_mcap_usd, creator_action, outcome)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              args: [
                wallet,
                d.mintAddress,
                d.name,
                d.symbol,
                d.launchDate,
                d.peakMarketCapUsd,
                d.creatorAction,
                d.outcome,
              ],
            });
          }
        }
        return true;
      } catch {
        sqliteAvailable = false;
        return false;
      }
    })();
  }
  const ok = await initPromise;
  return ok ? getClient() : null;
}

export function normalizeSocialUrl(
  rawUrl: string | null | undefined,
  type: "x" | "telegram" | "website"
): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  let cleaned = rawUrl.trim();
  if (!cleaned) return null;

  try {
    if (!/^https?:\/\//i.test(cleaned)) {
      cleaned = `https://${cleaned}`;
    }
    const parsed = new URL(cleaned);
    let host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = parsed.pathname.replace(/\/+$/, "");

    if (type === "x") {
      if (host === "twitter.com" || host === "mobile.twitter.com") {
        host = "x.com";
      }
      const segments = pathname.split("/").filter(Boolean);
      if (host === "x.com" && segments.length >= 1) {
        const handle = segments[0].toLowerCase();
        if (["i", "intent", "search", "home", "explore"].includes(handle)) {
          return `${host}${pathname.toLowerCase()}`;
        }
        return `x.com/${handle}`;
      }
      return `${host}${pathname.toLowerCase()}`;
    }

    if (type === "telegram") {
      if (host === "telegram.me") host = "t.me";
      return `${host}${pathname.toLowerCase()}`;
    }

    return `${host}${pathname.toLowerCase()}`;
  } catch {
    return cleaned
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/+$/, "");
  }
}

export function extractXHandle(xUrl: string | null | undefined): string | null {
  const norm = normalizeSocialUrl(xUrl, "x");
  if (!norm) return null;
  const match = norm.match(/^x\.com\/([a-z0-9_]+)/i);
  if (match && !["i", "intent", "search", "home", "explore"].includes(match[1])) {
    return match[1];
  }
  return null;
}

export async function findRecycledSocials(
  mintAddress: string,
  socials: {
    xUrl: string | null;
    telegramUrl: string | null;
    websiteUrl: string | null;
  }
): Promise<RecycledSocialMatch[]> {
  const normX = normalizeSocialUrl(socials.xUrl, "x");
  const normTg = normalizeSocialUrl(socials.telegramUrl, "telegram");
  const normWeb = normalizeSocialUrl(socials.websiteUrl, "website");
  const genericRoots = new Set(["pump.fun", "dexscreener.com", "raydium.io", "jup.ag"]);

  try {
    const db = await ensureInitialized();
    if (db) {
      const matches: RecycledSocialMatch[] = [];
      if (normX) {
        const res = await db.execute({
          sql: `SELECT mint_address, symbol, name, x_url, scanned_at FROM token_scans WHERE mint_address != ? AND x_url = ? ORDER BY scanned_at DESC LIMIT 1`,
          args: [mintAddress, normX],
        });
        const row = res.rows[0];
        if (row) {
          matches.push({
            type: "x",
            url: socials.xUrl || normX,
            previousMint: String(row.mint_address),
            previousSymbol: String(row.symbol || "UNKNOWN"),
            previousName: String(row.name || "Unknown Token"),
            scannedAt: String(row.scanned_at),
          });
        }
      }
      if (normTg) {
        const res = await db.execute({
          sql: `SELECT mint_address, symbol, name, telegram_url, scanned_at FROM token_scans WHERE mint_address != ? AND telegram_url = ? ORDER BY scanned_at DESC LIMIT 1`,
          args: [mintAddress, normTg],
        });
        const row = res.rows[0];
        if (row) {
          matches.push({
            type: "telegram",
            url: socials.telegramUrl || normTg,
            previousMint: String(row.mint_address),
            previousSymbol: String(row.symbol || "UNKNOWN"),
            previousName: String(row.name || "Unknown Token"),
            scannedAt: String(row.scanned_at),
          });
        }
      }
      if (normWeb && !genericRoots.has(normWeb)) {
        const res = await db.execute({
          sql: `SELECT mint_address, symbol, name, website_url, scanned_at FROM token_scans WHERE mint_address != ? AND website_url = ? ORDER BY scanned_at DESC LIMIT 1`,
          args: [mintAddress, normWeb],
        });
        const row = res.rows[0];
        if (row) {
          matches.push({
            type: "website",
            url: socials.websiteUrl || normWeb,
            previousMint: String(row.mint_address),
            previousSymbol: String(row.symbol || "UNKNOWN"),
            previousName: String(row.name || "Unknown Token"),
            scannedAt: String(row.scanned_at),
          });
        }
      }
      return matches;
    }
  } catch {
    // Fall through to in-memory store
  }

  const matches: RecycledSocialMatch[] = [];
  for (const rec of memoryScans.values()) {
    if (rec.mintAddress === mintAddress) continue;
    if (normX && rec.xUrl === normX && !matches.some((m) => m.type === "x")) {
      matches.push({
        type: "x",
        url: socials.xUrl || normX,
        previousMint: rec.mintAddress,
        previousSymbol: rec.symbol,
        previousName: rec.name,
        scannedAt: rec.scannedAt,
      });
    }
    if (normTg && rec.telegramUrl === normTg && !matches.some((m) => m.type === "telegram")) {
      matches.push({
        type: "telegram",
        url: socials.telegramUrl || normTg,
        previousMint: rec.mintAddress,
        previousSymbol: rec.symbol,
        previousName: rec.name,
        scannedAt: rec.scannedAt,
      });
    }
    if (
      normWeb &&
      !genericRoots.has(normWeb) &&
      rec.websiteUrl === normWeb &&
      !matches.some((m) => m.type === "website")
    ) {
      matches.push({
        type: "website",
        url: socials.websiteUrl || normWeb,
        previousMint: rec.mintAddress,
        previousSymbol: rec.symbol,
        previousName: rec.name,
        scannedAt: rec.scannedAt,
      });
    }
  }
  return matches;
}

export async function upsertTokenScan(input: {
  mintAddress: string;
  symbol: string;
  name: string;
  creatorWallet: string | null;
  xUrl: string | null;
  telegramUrl: string | null;
  websiteUrl: string | null;
  score: number;
  scannedAt: string;
}): Promise<void> {
  const normX = normalizeSocialUrl(input.xUrl, "x");
  const normTg = normalizeSocialUrl(input.telegramUrl, "telegram");
  const normWeb = normalizeSocialUrl(input.websiteUrl, "website");

  const prev = memoryScans.get(input.mintAddress);
  memoryScans.set(input.mintAddress, {
    mintAddress: input.mintAddress,
    symbol: input.symbol,
    name: input.name,
    creatorWallet: input.creatorWallet ?? prev?.creatorWallet ?? null,
    xUrl: normX ?? prev?.xUrl ?? null,
    telegramUrl: normTg ?? prev?.telegramUrl ?? null,
    websiteUrl: normWeb ?? prev?.websiteUrl ?? null,
    score: input.score,
    scannedAt: input.scannedAt,
  });

  try {
    const db = await ensureInitialized();
    if (!db) return;
    await db.execute({
      sql: `INSERT INTO token_scans (mint_address, symbol, name, creator_wallet, x_url, telegram_url, website_url, score, scanned_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(mint_address) DO UPDATE SET
          symbol = excluded.symbol,
          name = excluded.name,
          creator_wallet = COALESCE(excluded.creator_wallet, token_scans.creator_wallet),
          x_url = COALESCE(excluded.x_url, token_scans.x_url),
          telegram_url = COALESCE(excluded.telegram_url, token_scans.telegram_url),
          website_url = COALESCE(excluded.website_url, token_scans.website_url),
          score = excluded.score,
          scanned_at = excluded.scanned_at`,
      args: [
        input.mintAddress,
        input.symbol,
        input.name,
        input.creatorWallet,
        normX,
        normTg,
        normWeb,
        input.score,
        input.scannedAt,
      ],
    });
  } catch {
    // In-memory store already updated
  }
}

export async function getCreatorDeployments(
  creatorWallet: string | null,
  currentMintAddress: string,
  includeCurrent = false
): Promise<CreatorDeployment[]> {
  if (!creatorWallet) return [];

  try {
    const db = await ensureInitialized();
    if (db) {
      const deployments: CreatorDeployment[] = [];
      const seenMints = new Set<string>(includeCurrent ? [] : [currentMintAddress]);

      const depRes = await db.execute({
        sql: `SELECT mint_address, name, symbol, launch_date, peak_mcap_usd, creator_action, outcome
              FROM creator_deployments WHERE creator_wallet = ? ORDER BY launch_date DESC`,
        args: [creatorWallet],
      });

      for (const row of depRes.rows) {
        const mint = String(row.mint_address);
        if (seenMints.has(mint)) continue;
        seenMints.add(mint);
        deployments.push({
          mintAddress: mint,
          name: String(row.name),
          symbol: String(row.symbol),
          launchDate: String(row.launch_date),
          peakMarketCapUsd:
            row.peak_mcap_usd !== null ? Number(row.peak_mcap_usd) : null,
          creatorAction: String(row.creator_action),
          outcome: String(row.outcome) as CreatorDeployment["outcome"],
        });
      }

      const scanRes = await db.execute({
        sql: `SELECT mint_address, name, symbol, score, scanned_at FROM token_scans
              WHERE creator_wallet = ? AND mint_address != ? ORDER BY scanned_at DESC LIMIT 10`,
        args: [creatorWallet, currentMintAddress],
      });

      for (const row of scanRes.rows) {
        const mint = String(row.mint_address);
        if (seenMints.has(mint)) continue;
        seenMints.add(mint);
        const s = Number(row.score ?? 50);
        deployments.push({
          mintAddress: mint,
          name: String(row.name || "Unknown Token"),
          symbol: String(row.symbol || "UNKNOWN"),
          launchDate: String(row.scanned_at).slice(0, 10),
          peakMarketCapUsd: null,
          creatorAction: s < 40 ? "Flagged high risk at scan" : "Active on-chain",
          outcome: s < 40 ? "Dead -99%" : s >= 70 ? "Active / Blue-Chip" : "Monitoring",
        });
      }
      return deployments;
    }
  } catch {
    // Fall through to in-memory deployments
  }

  const list = memoryDeployments[creatorWallet] || [];
  return includeCurrent
    ? [...list]
    : list.filter((d) => d.mintAddress !== currentMintAddress);
}

export async function findDbDuplicatesBySymbol(
  symbol: string
): Promise<Array<{ mintAddress: string; name: string; symbol: string; scannedAt: string }>> {
  if (!symbol || symbol === "UNKNOWN") return [];

  try {
    const db = await ensureInitialized();
    if (db) {
      const res = await db.execute({
        sql: `SELECT mint_address, name, symbol, scanned_at FROM token_scans WHERE LOWER(symbol) = LOWER(?) ORDER BY scanned_at ASC LIMIT 10`,
        args: [symbol],
      });
      return res.rows.map((r) => ({
        mintAddress: String(r.mint_address),
        name: String(r.name || "Unknown"),
        symbol: String(r.symbol || symbol),
        scannedAt: String(r.scanned_at),
      }));
    }
  } catch {
    // Fall through to memory
  }

  const symLower = symbol.toLowerCase();
  return Array.from(memoryScans.values())
    .filter((r) => r.symbol.toLowerCase() === symLower)
    .slice(0, 10)
    .map((r) => ({
      mintAddress: r.mintAddress,
      name: r.name,
      symbol: r.symbol,
      scannedAt: r.scannedAt,
    }));
}

export async function findDbCopycat(
  mintAddress: string,
  symbol: string
): Promise<{ mintAddress: string; name: string; symbol: string } | null> {
  if (!symbol || symbol === "UNKNOWN") return null;

  try {
    const db = await ensureInitialized();
    if (db) {
      const res = await db.execute({
        sql: `SELECT mint_address, name, symbol FROM token_scans WHERE mint_address != ? AND LOWER(symbol) = LOWER(?) LIMIT 1`,
        args: [mintAddress, symbol],
      });
      const row = res.rows[0];
      if (!row) return null;
      return {
        mintAddress: String(row.mint_address),
        name: String(row.name || "Unknown"),
        symbol: String(row.symbol || symbol),
      };
    }
  } catch {
    // Fall through to memory
  }

  const symLower = symbol.toLowerCase();
  const match = Array.from(memoryScans.values()).find(
    (r) => r.mintAddress !== mintAddress && r.symbol.toLowerCase() === symLower
  );
  return match
    ? { mintAddress: match.mintAddress, name: match.name, symbol: match.symbol }
    : null;
}

export async function getCachedReport(
  mintAddress: string,
  maxAgeMs = 45_000
): Promise<ForensicReport | null> {
  try {
    const db = await ensureInitialized();
    if (db) {
      const res = await db.execute({
        sql: `SELECT report_json, scanned_at FROM scan_cache WHERE mint_address = ?`,
        args: [mintAddress],
      });
      const row = res.rows[0];
      if (row) {
        const scannedAtMs = Number(row.scanned_at);
        if (Date.now() - scannedAtMs <= maxAgeMs) {
          const parsed = JSON.parse(String(row.report_json)) as ForensicReport;
          return { ...parsed, cached: true };
        }
      }
    }
  } catch {
    // Fall through to memoryCache
  }

  const mem = memoryCache.get(mintAddress);
  if (mem && Date.now() - mem.scannedAt <= maxAgeMs) {
    return { ...mem.report, cached: true };
  }
  return null;
}

export async function saveCachedReport(
  mintAddress: string,
  report: ForensicReport
): Promise<void> {
  memoryCache.set(mintAddress, { report, scannedAt: Date.now() });

  try {
    const db = await ensureInitialized();
    if (!db) return;
    await db.execute({
      sql: `INSERT INTO scan_cache (mint_address, report_json, scanned_at)
        VALUES (?, ?, ?)
        ON CONFLICT(mint_address) DO UPDATE SET
          report_json = excluded.report_json,
          scanned_at = excluded.scanned_at`,
      args: [mintAddress, JSON.stringify(report), Date.now()],
    });
  } catch {
    // In-memory cache already updated
  }
}
