import { NextRequest, NextResponse } from "next/server";
import {
  AIFROG_MINT,
  PEPECAT_MINT,
  VAMP_MINT,
  ZK256_MINT,
} from "@/lib/db";
import { scanSolanaToken } from "@/lib/scanner";
import type { ForensicReport } from "@/lib/types";

export const dynamic = "force-dynamic";

const BASE58_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const DEMO_ALLOWLIST = new Set([
  VAMP_MINT,
  AIFROG_MINT,
  PEPECAT_MINT,
  ZK256_MINT,
]);

// 90-second in-memory cache keyed by contract address (60-120s window)
const SCAN_CACHE_TTL_MS = 90_000;
const routeCache = new Map<string, { report: ForensicReport; ts: number }>();

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  try {
    const { address } = await context.params;
    const trimmed = (address || "").trim();

    if (
      !trimmed ||
      (!BASE58_MINT_RE.test(trimmed) && !DEMO_ALLOWLIST.has(trimmed))
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid Solana Base58 mint address. Expected 32-44 Base58 characters.",
        },
        { status: 400 }
      );
    }

    const fresh = req.nextUrl.searchParams.get("fresh") === "true";

    if (!fresh) {
      const hit = routeCache.get(trimmed);
      if (hit && Date.now() - hit.ts <= SCAN_CACHE_TTL_MS) {
        return NextResponse.json({ ...hit.report, cached: true });
      }
    }

    const report = await scanSolanaToken(trimmed, { fresh });
    routeCache.set(trimmed, { report, ts: Date.now() });

    return NextResponse.json(report);
  } catch (err) {
    console.error("Scan error:", err);
    return NextResponse.json(
      { error: "Failed to scan token. Please try again." },
      { status: 500 }
    );
  }
}
