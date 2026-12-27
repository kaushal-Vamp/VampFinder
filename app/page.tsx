"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { ForensicReport } from "@/components/ForensicReport";
import { VerdictPill } from "@/components/ScoreBadge";
import { ReportSkeleton } from "@/components/Skeletons";
import type {
  FeedFilterCategory,
  FeedItem,
  ForensicReport as ForensicReportType,
} from "@/lib/types";

const DEFAULT_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"; // $BONK

const FILTER_TABS: Array<{ id: FeedFilterCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "good", label: "Good to Go" },
  { id: "caution", label: "Caution" },
  { id: "high_risk", label: "High Risk" },
];

function formatUsdCompact(val: number | null): string {
  if (val === null || Number.isNaN(val)) return "—";
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${Math.round(val)}`;
}

export default function TerminalHomePage() {
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FeedFilterCategory>("all");

  const [selectedMint, setSelectedMint] = useState<string>(DEFAULT_MINT);
  const [report, setReport] = useState<ForensicReportType | null>(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);
  const [rescanning, setRescanning] = useState(false);

  const loadFeed = useCallback(async () => {
    setFeedLoading(true);
    try {
      const res = await fetch("/api/feed", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const items: FeedItem[] = Array.isArray(data.items) ? data.items : [];
        setFeedItems(items);
        if (items.length > 0) {
          setSelectedMint((prev) =>
            items.some((i) => i.mintAddress === prev) ? prev : items[0].mintAddress
          );
        }
      }
    } finally {
      setFeedLoading(false);
    }
  }, []);

  const loadReport = useCallback(async (mint: string, fresh = false) => {
    if (fresh) setRescanning(true);
    else setReportLoading(true);
    setReportError(null);
    try {
      const res = await fetch(
        `/api/scan/${encodeURIComponent(mint)}${fresh ? "?fresh=true" : ""}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as ForensicReportType;
      setReport(data);
    } catch {
      setReportError("Unable to load forensic report. Click Retry to scan again.");
    } finally {
      setReportLoading(false);
      setRescanning(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    loadReport(selectedMint, false);
  }, [selectedMint, loadReport]);

  const filteredItems = useMemo(() => {
    if (activeTab === "all") return feedItems;
    return feedItems.filter((item) => item.category === activeTab);
  }, [feedItems, activeTab]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 overflow-x-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left Column on Desktop / Below Verdict on Mobile: Token Board */}
        <aside className="order-2 lg:order-1 lg:col-span-4 vamp-card rounded-2xl p-4 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                Solana Token Board
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tap any token to inspect its 4-section audit
              </p>
            </div>
            <button
              type="button"
              onClick={loadFeed}
              disabled={feedLoading}
              aria-label="Refresh board"
              className="p-1.5 rounded-lg vamp-inner text-[var(--text-muted)] hover:text-[#00ff88] cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${feedLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#00ff88] text-[#0b0e11] border-[#00ff88]"
                      : "vamp-inner text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 lg:max-h-[920px] lg:overflow-y-auto lg:pr-1">
            {feedLoading && feedItems.length === 0 ? (
              <div className="space-y-2 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-xl vamp-inner" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-xl vamp-inner p-4 text-xs text-[var(--text-muted)] text-center">
                No tokens in this filter.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = item.mintAddress === selectedMint;
                return (
                  <button
                    key={item.mintAddress}
                    type="button"
                    onClick={() => setSelectedMint(item.mintAddress)}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer min-w-0 ${
                      isSelected
                        ? "border-[#00ff88] bg-[#00ff88]/10"
                        : "vamp-inner hover:border-[var(--text-muted)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-xs text-[var(--text-primary)] truncate">
                            {item.name}
                          </span>
                          <span className="font-mono-data text-[11px] font-bold text-[#00ff88] shrink-0">
                            ${item.symbol}
                          </span>
                        </div>
                        <p className="font-mono-data text-[10px] text-[var(--text-muted)] mt-0.5 truncate">
                          Liq {formatUsdCompact(item.liquidityUsd)} · MCap{" "}
                          {formatUsdCompact(item.marketCapUsd)}
                        </p>
                      </div>
                      <span className="font-mono-data text-sm font-extrabold text-[var(--text-primary)] shrink-0">
                        {item.score}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <VerdictPill verdict={item.verdict} />
                      {item.isOfficialVamp && (
                        <span className="text-[10px] font-mono-data font-bold text-[#00ff88]">
                          OFFICIAL
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Column on Desktop / First on Mobile: 4-Section Forensic Report */}
        <section className="order-1 lg:order-2 lg:col-span-8 min-w-0">
          {reportLoading ? (
            <ReportSkeleton />
          ) : reportError || !report ? (
            <div className="vamp-card rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {reportError || "Report unavailable"}
              </p>
              <button
                type="button"
                onClick={() => loadReport(selectedMint, true)}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#00ff88] text-[#0b0e11] cursor-pointer"
              >
                Retry Scan
              </button>
            </div>
          ) : (
            <ForensicReport
              report={report}
              compact
              onRescan={() => loadReport(selectedMint, true)}
              rescanning={rescanning}
            />
          )}
        </section>
      </div>
    </div>
  );
}
