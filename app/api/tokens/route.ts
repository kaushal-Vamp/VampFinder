import { NextResponse } from "next/server";
import { fetchLiveSolanaFeed } from "@/lib/scanner";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await fetchLiveSolanaFeed();
    return NextResponse.json({ items, updatedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Tokens route error:", err);
    return NextResponse.json({
      items: [],
      updatedAt: new Date().toISOString(),
      fallback: true,
    });
  }
}
