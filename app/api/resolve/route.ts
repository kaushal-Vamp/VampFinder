import { NextRequest, NextResponse } from "next/server";
import { resolveSolanaQuery } from "@/lib/scanner";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  if (!q.trim()) {
    return NextResponse.json({ error: "Missing query" }, { status: 400 });
  }
  const mintAddress = await resolveSolanaQuery(q);
  return NextResponse.json({ mintAddress });
}
