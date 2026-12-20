import { NextResponse } from "next/server";
import { fetchLiveSolanaFeed } from "@/lib/scanner";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await fetchLiveSolanaFeed();
    return NextResponse.json({ items, updatedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Feed error:", err);
    return NextResponse.json(
      { error: "Failed to fetch live Solana feed.", items: [] },
      { status: 500 }
    );
  }
}
