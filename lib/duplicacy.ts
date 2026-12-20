import { findDbDuplicatesBySymbol } from "./db";
import type { DuplicateCoinMatch } from "./types";

interface DexSearchPair {
  chainId?: string;
  pairCreatedAt?: number;
  baseToken?: { address?: string; name?: string; symbol?: string };
  liquidity?: { usd?: number };
  volume?: { h24?: number };
}

function formatAgeLabel(createdAtMs: number | null): {
  launchDateLabel: string;
  exactAgeLabel: string;
} {
  if (!createdAtMs || createdAtMs <= 0) {
    return { launchDateLabel: "Unknown", exactAgeLabel: "Unknown" };
  }
  const launchDateLabel = new Date(createdAtMs).toISOString().slice(0, 10);
  const diffMs = Math.max(0, Date.now() - createdAtMs);
  const mins = Math.floor(diffMs / 60_000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);

  let exactAgeLabel = `${mins}m ago`;
  if (days >= 365) {
    exactAgeLabel = `${(days / 365).toFixed(1)}y old`;
  } else if (days >= 1) {
    exactAgeLabel = `${days}d ${hrs % 24}h old`;
  } else if (hrs >= 1) {
    exactAgeLabel = `${hrs}h ${mins % 60}m old`;
  }

  return { launchDateLabel, exactAgeLabel };
}

/**
 * Queries DEX Screener search and vampfinder.db for all Solana tokens sharing
 * the same ticker/symbol or near-identical name, sorted oldest-first by pairCreatedAt.
 */
export async function detectTokenDuplicacy(input: {
  mintAddress: string;
  symbol: string;
  name: string;
  currentPairCreatedAt: number | null;
  currentLiquidityUsd: number | null;
  currentVolume24hUsd: number | null;
}): Promise<{
  matches: DuplicateCoinMatch[];
  isCopycatLaunch: boolean;
}> {
  const { mintAddress, symbol, name } = input;
  if (!symbol || symbol === "UNKNOWN") {
    return { matches: [], isCopycatLaunch: false };
  }

  const byMint = new Map<
    string,
    {
      mintAddress: string;
      name: string;
      symbol: string;
      pairCreatedAt: number | null;
      liquidityUsd: number | null;
      volume24hUsd: number | null;
    }
  >();

  // Always include current token
  byMint.set(mintAddress, {
    mintAddress,
    name,
    symbol,
    pairCreatedAt: input.currentPairCreatedAt,
    liquidityUsd: input.currentLiquidityUsd,
    volume24hUsd: input.currentVolume24hUsd,
  });

  try {
    const res = await fetch(
      `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(symbol)}`,
      {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: "application/json", "User-Agent": "VAMPFinder/1.0" },
        cache: "no-store",
      }
    );
    if (res.ok) {
      const json = (await res.json()) as { pairs?: DexSearchPair[] };
      const symLower = symbol.toLowerCase();
      const nameLower = name.toLowerCase();

      for (const p of json.pairs || []) {
        if (p.chainId !== "solana" || !p.baseToken?.address) continue;
        const pSym = (p.baseToken.symbol || "").toLowerCase();
        const pName = (p.baseToken.name || "").toLowerCase();

        const exactSymbol = pSym === symLower;
        const nearName =
          nameLower.length >= 4 &&
          (pName.includes(nameLower) || nameLower.includes(pName));

        if (!exactSymbol && !nearName) continue;

        const existing = byMint.get(p.baseToken.address);
        const liq = p.liquidity?.usd ?? null;
        if (!existing || (liq ?? 0) > (existing.liquidityUsd ?? 0)) {
          byMint.set(p.baseToken.address, {
            mintAddress: p.baseToken.address,
            name: p.baseToken.name || symbol,
            symbol: p.baseToken.symbol || symbol,
            pairCreatedAt: p.pairCreatedAt ?? existing?.pairCreatedAt ?? null,
            liquidityUsd: liq,
            volume24hUsd: p.volume?.h24 ?? null,
          });
        }
      }
    }
  } catch {
    // Graceful fallback to local DB matches
  }

  // Merge local DB matches
  const dbRows = await findDbDuplicatesBySymbol(symbol);
  for (const row of dbRows) {
    if (!byMint.has(row.mintAddress)) {
      byMint.set(row.mintAddress, {
        mintAddress: row.mintAddress,
        name: row.name,
        symbol: row.symbol,
        pairCreatedAt: new Date(row.scannedAt).getTime(),
        liquidityUsd: null,
        volume24hUsd: null,
      });
    }
  }

  const list = Array.from(byMint.values());
  if (list.length <= 1) {
    const only = list[0];
    const { launchDateLabel, exactAgeLabel } = formatAgeLabel(
      only?.pairCreatedAt ?? null
    );
    return {
      matches: only
        ? [
            {
              status: "ORIGINAL / EARLIEST LAUNCH",
              mintAddress: only.mintAddress,
              name: only.name,
              symbol: only.symbol,
              pairCreatedAt: only.pairCreatedAt,
              launchDateLabel,
              exactAgeLabel,
              liquidityUsd: only.liquidityUsd,
              volume24hUsd: only.volume24hUsd,
            },
          ]
        : [],
      isCopycatLaunch: false,
    };
  }

  // Sort oldest-first by pairCreatedAt (nulls at the end)
  list.sort((a, b) => {
    const ta = a.pairCreatedAt ?? Number.MAX_SAFE_INTEGER;
    const tb = b.pairCreatedAt ?? Number.MAX_SAFE_INTEGER;
    return ta - tb;
  });

  const matches: DuplicateCoinMatch[] = list.slice(0, 8).map((item, idx) => {
    const { launchDateLabel, exactAgeLabel } = formatAgeLabel(item.pairCreatedAt);
    return {
      status: idx === 0 ? "ORIGINAL / EARLIEST LAUNCH" : "COPYCAT / DUPLICATE",
      mintAddress: item.mintAddress,
      name: item.name,
      symbol: item.symbol,
      pairCreatedAt: item.pairCreatedAt,
      launchDateLabel,
      exactAgeLabel,
      liquidityUsd: item.liquidityUsd,
      volume24hUsd: item.volume24hUsd,
    };
  });

  const currentMatch = matches.find((m) => m.mintAddress === mintAddress);
  const isCopycatLaunch = currentMatch?.status === "COPYCAT / DUPLICATE";

  return { matches, isCopycatLaunch };
}
