import { createClient, type Client } from "@libsql/client";
import type {
  CreatorDeployment,
  ForensicReport,
  RecycledSocialMatch,
} from "./types";

let clientInstance: Client | null = null;
let initPromise: Promise<void> | null = null;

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

function getClient(): Client {
  if (!clientInstance) {
    clientInstance = createClient({
      url: "file:vampfinder.db",
    });
  }
  return clientInstance;
}

async function ensureInitialized(): Promise<Client> {
  const db = getClient();
  if (!initPromise) {
    initPromise = (async () => {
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

      // Seed historical rugged token for $AIFROG recycled social detection
      await db.execute({
        sql: `INSERT OR IGNORE INTO token_scans
          (mint_address, symbol, name, creator_wallet, x_url, telegram_url, website_url, score, scanned_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          "7xKpRuggedFrog999999999999999999999999999999",
          "PEPEFROG",
          "Pepe Frog AI (Rugged)",
          AIFROG_CREATOR,
          "x.com/aifrog_sol_official",
          "t.me/aifrog_portal",
          "aifrog-ai.xyz",
          11,
          new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
        ],
      });

      // Seed $VAMP clean single-launch history (1 launch, 0 rugs, 0.5 SOL buy)
      await db.execute({
        sql: `INSERT OR IGNORE INTO creator_deployments
          (creator_wallet, mint_address, name, symbol, launch_date, peak_mcap_usd, creator_action, outcome)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          VAMP_CREATOR,
          VAMP_MINT,
          "VAMPFinder",
          "VAMP",
          "2026-12-01",
          4800000,
          "0.5 SOL initial dev buy · LP 100% burned",
          "Active / Blue-Chip",
        ],
      });

      // Seed $ZK256 creator deployment history
      const zkHistory = [
        [
          ZK256_CREATOR,
          "1xZkPriorRug55555555555555555555555555555555",
          "ZK99998888",
          "ZK99",
          "2026-12-08",
          145000,
          "Drained LP via sniper cluster",
          "Liquidity Pulled",
        ],
        [
          ZK256_CREATOR,
          "2xZkPriorDead4444444444444444444444444444444",
          "ZeroK Pump",
          "ZKPUMP",
          "2026-12-02",
          88000,
          "Dumped 100% in 19 mins",
          "Dead -99%",
        ],
      ] as const;

      for (const row of zkHistory) {
        await db.execute({
          sql: `INSERT OR IGNORE INTO creator_deployments
            (creator_wallet, mint_address, name, symbol, launch_date, peak_mcap_usd, creator_action, outcome)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [...row],
        });
      }

      // Seed creator deployment history for $AIFROG creator
      const aifrogHistory = [
        [
          AIFROG_CREATOR,
          "7xKpRuggedFrog999999999999999999999999999999",
          "Pepe Frog AI",
          "PEPEFROG",
          "2026-11-29",
          420000,
          "Dumped 100% in 12 mins",
          "Liquidity Pulled",
        ],
        [
          AIFROG_CREATOR,
          "4mNpRuggedDoge888888888888888888888888888888",
          "DogeGPT Solana",
          "DOGEGPT",
          "2026-11-18",
          185000,
          "Pulled LP after 4 hours",
          "Liquidity Pulled",
        ],
        [
          AIFROG_CREATOR,
          "2zQrDeadCat77777777777777777777777777777777",
          "Turbo Cat",
          "TCAT",
          "2026-11-04",
          94000,
          "Sold 92% via 6 sniper wallets",
          "Dead -99%",
        ],
        [
          AIFROG_CREATOR,
          "8vWxSurvivor66666666666666666666666666666666",
          "Solana Meme Index",
          "SMIDX",
          "2026-10-12",
          610000,
          "Exited position slowly",
          "Active / Blue-Chip",
        ],
      ] as const;

      for (const row of aifrogHistory) {
        await db.execute({
          sql: `INSERT OR IGNORE INTO creator_deployments
            (creator_wallet, mint_address, name, symbol, launch_date, peak_mcap_usd, creator_action, outcome)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [...row],
        });
      }

      // Seed creator deployment history for $PEPECAT creator
      const pepecatHistory = [
        [
          PEPECAT_CREATOR,
          "5pQrCatCoin111111111111111111111111111111111",
          "Whiskers Protocol",
          "WHISK",
          "2026-11-21",
          890000,
          "Still holding 3.1%",
          "Active / Blue-Chip",
        ],
        [
          PEPECAT_CREATOR,
          "3kMnDeadMeme22222222222222222222222222222222",
          "Laser Kitty",
          "LKITTY",
          "2026-10-28",
          110000,
          "Abandoned liquidity after 18h",
          "Dead -99%",
        ],
      ] as const;

      for (const row of pepecatHistory) {
        await db.execute({
          sql: `INSERT OR IGNORE INTO creator_deployments
            (creator_wallet, mint_address, name, symbol, launch_date, peak_mcap_usd, creator_action, outcome)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [...row],
        });
      }
    })();
  }
  await initPromise;
  return db;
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
  const db = await ensureInitialized();
  const normX = normalizeSocialUrl(socials.xUrl, "x");
  const normTg = normalizeSocialUrl(socials.telegramUrl, "telegram");
  const normWeb = normalizeSocialUrl(socials.websiteUrl, "website");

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

  if (normWeb) {
    const genericRoots = new Set(["pump.fun", "dexscreener.com", "raydium.io", "jup.ag"]);
    if (!genericRoots.has(normWeb)) {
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
  const db = await ensureInitialized();
  const normX = normalizeSocialUrl(input.xUrl, "x");
  const normTg = normalizeSocialUrl(input.telegramUrl, "telegram");
  const normWeb = normalizeSocialUrl(input.websiteUrl, "website");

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
}

export async function getCreatorDeployments(
  creatorWallet: string | null,
  currentMintAddress: string,
  includeCurrent = false
): Promise<CreatorDeployment[]> {
  if (!creatorWallet) return [];
  const db = await ensureInitialized();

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

export async function findDbDuplicatesBySymbol(
  symbol: string
): Promise<Array<{ mintAddress: string; name: string; symbol: string; scannedAt: string }>> {
  if (!symbol || symbol === "UNKNOWN") return [];
  const db = await ensureInitialized();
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

export async function findDbCopycat(
  mintAddress: string,
  symbol: string
): Promise<{ mintAddress: string; name: string; symbol: string } | null> {
  if (!symbol || symbol === "UNKNOWN") return null;
  const db = await ensureInitialized();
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

export async function getCachedReport(
  mintAddress: string,
  maxAgeMs = 45_000
): Promise<ForensicReport | null> {
  const db = await ensureInitialized();
  const res = await db.execute({
    sql: `SELECT report_json, scanned_at FROM scan_cache WHERE mint_address = ?`,
    args: [mintAddress],
  });
  const row = res.rows[0];
  if (!row) return null;

  const scannedAtMs = Number(row.scanned_at);
  if (Date.now() - scannedAtMs > maxAgeMs) return null;

  try {
    const parsed = JSON.parse(String(row.report_json)) as ForensicReport;
    return { ...parsed, cached: true };
  } catch {
    return null;
  }
}

export async function saveCachedReport(
  mintAddress: string,
  report: ForensicReport
): Promise<void> {
  const db = await ensureInitialized();
  await db.execute({
    sql: `INSERT INTO scan_cache (mint_address, report_json, scanned_at)
      VALUES (?, ?, ?)
      ON CONFLICT(mint_address) DO UPDATE SET
        report_json = excluded.report_json,
        scanned_at = excluded.scanned_at`,
    args: [mintAddress, JSON.stringify(report), Date.now()],
  });
}
