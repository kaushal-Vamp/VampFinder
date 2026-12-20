"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, RefreshCw } from "lucide-react";
import { VerdictPill } from "@/components/ScoreBadge";
import { FeedSkeleton } from "@/components/Skeletons";
import type { FeedFilterCategory, FeedItem } from "@/lib/types";

const FILTER_TABS: Array<{ id: FeedFilterCategory; label: string }> = [
  { id: "all", label: "All Scanned" },
  { id: "good", label: "Good to Go (70+)" },
  { id: "caution", label: "Caution (40-69)" },
  { id: "high_risk", label: "High Risk (0-39)" },
];

function formatUsdCompact(val: number | null): string {
  if (val === null || Number.isNaN(val)) return "—";
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${Math.round(val)}`;
}

export default function LiveStreamPage() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FeedFilterCategory>("all");

  const loadFeed = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/feed", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const filtered = useMemo(() => {
    if (activeTab === "all") return items;
    return items.filter((i) => i.category === activeTab);
  }, [items, activeTab]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="vamp-card rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
              Live Scanned Stream
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Latest Solana token profiles &amp; boosts from DEX Screener, screened live with VAMP Score.
            </p>
          </div>
          <button
            type="button"
            onClick={loadFeed}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg vamp-inner hover:border-[#4ADE80] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Stream
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count =
              tab.id === "all"
                ? items.length
                : items.filter((i) => i.category === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#4ADE80] text-[#0E1014] border-[#4ADE80]"
                    : "vamp-inner text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {loading ? (
          <FeedSkeleton />
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <Link
                key={item.mintAddress}
                href={`/token/${item.mintAddress}`}
                className="block rounded-xl vamp-inner p-4 hover:border-[#4ADE80] transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[var(--text-primary)]">
                        {item.name}
                      </span>
                      <span className="font-mono-data text-xs font-bold text-[#4ADE80]">
                        ${item.symbol}
                      </span>
                    </div>
                    <p className="font-mono-data text-[11px] text-[var(--text-muted)] mt-0.5">
                      {item.mintAddress} · Liq {formatUsdCompact(item.liquidityUsd)} · MCap{" "}
                      {formatUsdCompact(item.marketCapUsd)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <VerdictPill verdict={item.verdict} />
                    <span className="font-mono-data text-base font-extrabold">
                      {item.score}/100
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#4ADE80]" />
                  </div>
                </div>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  {item.summaryFlag}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
