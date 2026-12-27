"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Globe,
  History,
  Lock,
  MessageCircle,
  Radio,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
  Wallet,
} from "lucide-react";
import { trackShareVerdict, trackTokenScan } from "@/lib/analytics";
import { pushRecentScanToStorage } from "./Header";
import { useTheme } from "./ThemeProvider";
import { getVerdictStyles, StatusPill, VerdictPill } from "./ScoreBadge";
import type { ForensicReport as ForensicReportType } from "@/lib/types";

function formatUsd(val: number | null): string {
  if (val === null || Number.isNaN(val)) return "Unverified";
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${Math.round(val).toLocaleString()}`;
}

function formatSecondsAgo(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `Scanned ${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Scanned ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `Scanned ${hrs}h ago`;
}

export function ForensicReport({
  report,
  onRescan,
  rescanning = false,
  compact = false,
}: {
  report: ForensicReportType;
  onRescan?: () => void;
  rescanning?: boolean;
  compact?: boolean;
}) {
  const { theme } = useTheme();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [sharedOk, setSharedOk] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    trackTokenScan({
      mintAddress: report.mintAddress,
      symbol: report.symbol,
      score: report.score,
      verdict: report.verdict,
      cached: report.cached,
    });
    pushRecentScanToStorage({
      address: report.mintAddress,
      symbol: report.symbol,
      score: report.score,
      verdict: report.verdict,
    });
  }, [report.mintAddress, report.scannedAt, report.score, report.symbol, report.verdict, report.cached]);

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const jupiterUrl = `https://jup.ag/swap/SOL-${report.mintAddress}`;
  const dexScreenerUrl = `https://dexscreener.com/solana/${report.mintAddress}`;
  const pumpFunUrl = `https://pump.fun/coin/${report.mintAddress}`;

  const handleShareVerdict = async () => {
    const shareUrl = `https://vampfinder.online/token/${report.mintAddress}`;
    const shareText = `VAMPFinder verdict for $${report.symbol}: ${report.score}/100 (${report.verdict})\nScan: ${shareUrl}\nTrade: ${jupiterUrl}`;

    trackShareVerdict({
      symbol: report.symbol,
      score: report.score,
      verdict: report.verdict,
    });

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `VAMPFinder — $${report.symbol} (${report.score}/100)`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall back to clipboard
      }
    }

    navigator.clipboard?.writeText(shareText);
    setSharedOk(true);
    setTimeout(() => setSharedOk(false), 2000);
  };

  const verdictStyle = getVerdictStyles(report.verdict);
  const { section1, section2, section3, section4 } = report;
  const { orderFlow, dexVisibility } = section4;

  const hasPendingUpstream =
    report.sources.dexScreener !== "ok" || report.sources.rugCheck !== "ok";

  const hasRecycled = section2.recycledSocials.length > 0;
  const telegramRecycled = section2.recycledSocials.find((r) => r.type === "telegram");
  const xRecycled = section2.recycledSocials.find((r) => r.type === "x");
  const webRecycled = section2.recycledSocials.find((r) => r.type === "website");

  const isHttps = section2.websiteUrl
    ? /^https:\/\//i.test(section2.websiteUrl)
    : false;

  const domainAgeLabel =
    section2.domainAgeDays === null
      ? "Not Linked (0 pts)"
      : section2.domainAgeDays === 0
        ? "Registered 18 mins ago"
        : section2.domainAgeDays > 365
          ? `Registered ${Math.floor(section2.domainAgeDays / 365)}+ years ago`
          : `Registered ${section2.domainAgeDays} days ago`;

  const socialChannels = [
    { key: "Telegram", url: section2.telegramUrl, recycled: Boolean(telegramRecycled) },
    { key: "Discord", url: section2.discordUrl, recycled: false },
    { key: "YouTube", url: section2.youtubeUrl, recycled: false },
    { key: "Instagram", url: section2.instagramUrl, recycled: false },
    { key: "TikTok", url: section2.tiktokUrl, recycled: false },
    { key: "Snapchat", url: section2.snapchatUrl, recycled: false },
  ];

  return (
    <div className={compact ? "space-y-6" : "max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8"}>
      {/* ================================================================= */}
      {/* SECTION 01 — PEOPLE & FACES BEHIND THE COIN (MUST APPEAR FIRST)   */}
      {/* ================================================================= */}
      <section className="space-y-4">
        <div className="vamp-card rounded-xl overflow-hidden min-w-0">
          <div className={`h-2 w-full ${verdictStyle.stripe}`} />

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                {report.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={report.logoUrl}
                    alt={report.symbol}
                    className="w-14 h-14 rounded-xl object-cover border vamp-divider shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl vamp-inner flex items-center justify-center font-mono-data text-sm font-bold text-[#4ADE80] shrink-0">
                    {report.symbol.slice(0, 4)}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded vamp-inner text-[var(--text-muted)]">
                      Section 01 · People &amp; Faces
                    </span>
                    <VerdictPill verdict={report.verdict} size="md" />
                    {report.isDemo && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono-data font-bold bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
                        DEMO / UNINDEXED
                      </span>
                    )}
                    {section1.isOfficialVampToken && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30">
                        Official VAMPFinder Demo
                      </span>
                    )}
                    <span className="font-mono-data text-xs text-[var(--text-muted)]">
                      {formatSecondsAgo(report.scannedAt, nowMs)}
                      {report.cached ? " (cached)" : ""}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                      {report.name}
                    </h1>
                    <span className="font-mono-data text-base font-bold text-[#4ADE80]">
                      ${report.symbol}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(report.mintAddress, "mint")}
                      className="inline-flex items-center gap-1.5 font-mono-data text-[11px] sm:text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] vamp-inner rounded-md px-2.5 py-1 transition-colors cursor-pointer max-w-full min-w-0"
                    >
                      <span className="truncate">{report.mintAddress}</span>
                      {copiedKey === "mint" ? (
                        <Check className="w-3.5 h-3.5 text-[#00ff88] shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>

                    {onRescan && (
                      <button
                        type="button"
                        onClick={onRescan}
                        disabled={rescanning}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-md vamp-inner hover:border-[#00ff88] transition-colors cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${rescanning ? "animate-spin" : ""}`}
                        />
                        {rescanning ? "Scanning..." : "Re-scan"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleShareVerdict}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-md border border-[#00ff88]/35 bg-[#00ff88]/10 text-[#00ff88] hover:bg-[#00ff88]/20 transition-colors cursor-pointer"
                    >
                      {sharedOk ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          Share Verdict + Trade Link
                        </>
                      )}
                    </button>
                  </div>

                  {/* Quick Trade & Chart Links */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={jupiterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#00ff88] text-[#0b0e11] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      Trade on Jupiter
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={dexScreenerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold vamp-inner text-[var(--text-primary)] hover:border-[#00ff88]/60 transition-colors whitespace-nowrap"
                    >
                      View on DexScreener
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={pumpFunUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold vamp-inner text-[var(--text-primary)] hover:border-[#00ff88]/60 transition-colors whitespace-nowrap"
                    >
                      View on Pump.fun
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              {/* VAMP Score Badge */}
              <div
                className={`self-start rounded-xl border px-5 py-3.5 text-center shrink-0 ${verdictStyle.bg} ${verdictStyle.border} ${verdictStyle.glow}`}
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                  VAMP Score
                </p>
                <div className="flex items-baseline justify-center gap-0.5 mt-0.5">
                  <span className={`font-mono-data text-4xl font-extrabold ${verdictStyle.text}`}>
                    {report.score}
                  </span>
                  <span className="font-mono-data text-xs text-[var(--text-muted)]">
                    /100
                  </span>
                </div>
              </div>
            </div>

            {hasPendingUpstream && (
              <div className="rounded-lg vamp-inner px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <StatusPill status="unknown" label="Unverified / Pending" />
                <span>
                  {report.sources.rugCheck !== "ok" &&
                    "RugCheck has not indexed this mint yet (0 points awarded for unverified checks). "}
                  {report.sources.dexScreener !== "ok" &&
                    "DEX Screener pair data is currently unavailable."}
                </span>
              </div>
            )}

            {/* Key Takeaways */}
            <div className="rounded-lg vamp-inner p-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Key Forensic Takeaways
              </p>
              <ul className="space-y-1.5">
                {section1.takeaways.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                  >
                    <span
                      className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${verdictStyle.dot}`}
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* + / - Score Ledger */}
            {section1.ledger.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Score Ledger (+ / - Breakdown)
                </p>
                <div className="flex flex-wrap gap-2">
                  {section1.ledger.map((item, idx) => {
                    const pillCls =
                      item.status === "earned"
                        ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                        : item.status === "deducted"
                          ? "bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/30"
                          : "vamp-inner text-[var(--text-muted)]";

                    const sign =
                      item.delta > 0 ? `+${item.delta}` : item.delta < 0 ? `${item.delta}` : "0";

                    return (
                      <span
                        key={idx}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${pillCls}`}
                      >
                        <span className="font-mono-data font-bold">{sign}</span>
                        <span>{item.label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* People & Faces Grid + Creator Wallet Strip */}
        <div className="vamp-card rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              People &amp; Faces Behind the Coin
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Publicly attributed individuals, roles, and identity verification status.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section1.people.map((person, idx) => {
              const isAnon = person.verification === "anonymous";
              const isVerified = person.verification === "verified";

              const cardBorder = isAnon
                ? "border-[#F43F5E]/40 bg-[#F43F5E]/10"
                : isVerified
                  ? "border-[#10B981]/35 bg-[#10B981]/10"
                  : "border-[#F59E0B]/35 bg-[#F59E0B]/10";

              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-4 flex items-start gap-3.5 ${cardBorder}`}
                >
                  {person.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={person.avatarUrl}
                      alt={person.name}
                      className="w-12 h-12 rounded-full border vamp-divider bg-[var(--bg-card)] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#F43F5E]/15 border border-[#F43F5E]/30 flex items-center justify-center shrink-0">
                      {isAnon ? (
                        <UserX className="w-5 h-5 text-[#F43F5E]" />
                      ) : (
                        <UserCheck className="w-5 h-5 text-[#10B981]" />
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-sm text-[var(--text-primary)]">
                        {person.name}
                      </p>
                      <StatusPill
                        status={isVerified ? "pass" : isAnon ? "fail" : "warn"}
                        label={
                          isVerified
                            ? "Publicly Attributed"
                            : isAnon
                              ? "Anonymous / Hidden Team"
                              : "Pseudonymous / Unverified"
                        }
                      />
                    </div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {person.role}
                      {person.xHandle && (
                        <>
                          {" · "}
                          <a
                            href={`https://x.com/${person.xHandle}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono-data text-[#4ADE80] underline"
                          >
                            @{person.xHandle}
                          </a>
                        </>
                      )}
                    </p>
                    {person.note && (
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        {person.note}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-lg vamp-inner p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wallet className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Creator Wallet
                </p>
                {section1.creatorWallet.address ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`https://solscan.io/account/${section1.creatorWallet.address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-data text-xs font-semibold text-[var(--text-primary)] hover:underline inline-flex items-center gap-1 break-all min-w-0"
                    >
                      <span className="truncate max-w-[220px] sm:max-w-none">{section1.creatorWallet.address}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(section1.creatorWallet.address!, "creator")
                      }
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label="Copy creator wallet"
                    >
                      {copiedKey === "creator" ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                ) : (
                  <span className="font-mono-data text-xs text-[var(--text-muted)]">
                    Not exposed / Renounced
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div>
                <span className="text-[var(--text-muted)]">Wallet Age: </span>
                <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                  {section1.creatorWallet.ageLabel}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Funding: </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {section1.creatorWallet.fundingSource}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 02 — SOCIAL PROOFS, MISLEADING CLAIMS & X RENAME HISTORY  */}
      {/* ================================================================= */}
      <section className="vamp-card rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b vamp-divider pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Section 02
            </span>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Social Proofs, Misleading Claims &amp; X Rename History
            </h2>
          </div>
          <span className="font-mono-data text-sm font-bold text-[#4ADE80]">
            Visibility: {section2.score} / {section2.maxScore} pts
          </span>
        </div>

        {/* High-Contrast Alert Banners */}
        {(hasRecycled || section2.xRenameHistory.changedRecently) && (
          <div className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-4 space-y-2">
            {hasRecycled && (
              <>
                <div className="flex items-center gap-2 text-sm font-bold text-[#F43F5E]">
                  <AlertOctagon className="w-4 h-4 shrink-0" />
                  <span>MISLEADING: Recycled Social Links Detected in vampfinder.db</span>
                </div>
                <ul className="space-y-1 text-xs text-[var(--text-primary)]">
                  {section2.recycledSocials.map((m, i) => (
                    <li key={i}>
                      <strong className="uppercase">{m.type}:</strong>{" "}
                      <span className="font-mono-data">{m.url}</span> was previously
                      used on{" "}
                      <Link
                        href={`/token/${m.previousMint}`}
                        className="underline font-bold text-[#4ADE80]"
                      >
                        {m.previousName} (${m.previousSymbol})
                      </Link>
                      .
                    </li>
                  ))}
                </ul>
              </>
            )}

            {section2.xRenameHistory.changedRecently && (
              <div className="flex items-center gap-2 text-xs font-bold text-[#F43F5E]">
                <History className="w-4 h-4 shrink-0" />
                <span>
                  X USERNAME CHANGED: @{section2.xHandle} has{" "}
                  {section2.xRenameHistory.usernameChangeCount} username changes (last
                  rename: {section2.xRenameHistory.lastRenameDate}).
                </span>
              </div>
            )}
          </div>
        )}

        {(section2.domainNewlyRegistered ||
          section2.copycatCollision?.detected ||
          section2.botNumericNameFlag) && (
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 space-y-1.5 text-xs text-[#F59E0B]">
            {section2.botNumericNameFlag && (
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Bot-Like Numeric Name Detected: 8+ consecutive digits found in token metadata.
                </span>
              </div>
            )}
            {section2.domainNewlyRegistered && (
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Newly Registered Website: {section2.domainHostname} ({domainAgeLabel})
                </span>
              </div>
            )}
            {section2.copycatCollision?.detected && (
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Copycat Ticker Collision: Earlier token{" "}
                  <Link
                    href={`/token/${section2.copycatCollision.matchedMint}`}
                    className="underline"
                  >
                    {section2.copycatCollision.matchedName} ($
                    {section2.copycatCollision.matchedSymbol})
                  </Link>{" "}
                  already exists.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Featured X (Twitter) + Rename History & Official Website Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* X (Twitter) + Rename History */}
          <div className="rounded-xl vamp-inner p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                X (Twitter) &amp; Rename Check
              </span>
              {section2.xUrl ? (
                <StatusPill
                  status={
                    xRecycled || section2.xRenameHistory.changedRecently
                      ? "fail"
                      : "pass"
                  }
                  label={
                    xRecycled
                      ? "Recycled Handle"
                      : section2.xRenameHistory.statusLabel
                  }
                />
              ) : (
                <StatusPill status="unknown" label="Not Linked (0 pts)" />
              )}
            </div>

            {section2.xUrl ? (
              <div className="space-y-2.5">
                <a
                  href={section2.xUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-data text-sm font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1.5"
                >
                  {section2.xHandle ? `@${section2.xHandle}` : section2.xUrl}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <div className="grid grid-cols-3 gap-2 text-[11px] rounded-lg border vamp-divider bg-[var(--bg-card)] p-2.5">
                  <div>
                    <p className="text-[var(--text-muted)]">Permanent ID</p>
                    <p className="font-mono-data font-semibold text-[var(--text-primary)] truncate">
                      {section2.xRenameHistory.permanentUserId || "Unverified"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Renames</p>
                    <p
                      className={`font-mono-data font-semibold ${
                        (section2.xRenameHistory.usernameChangeCount ?? 0) > 0
                          ? "text-[#F43F5E]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {section2.xRenameHistory.usernameChangeCount !== null
                        ? section2.xRenameHistory.usernameChangeCount
                        : "Check Manually"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Last Rename</p>
                    <p className="font-mono-data font-semibold text-[var(--text-primary)]">
                      {section2.xRenameHistory.lastRenameDate || "None / N/A"}
                    </p>
                  </div>
                </div>

                {section2.xHandle && (
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`https://x.com/search?q=from%3A${encodeURIComponent(section2.xHandle)}%20pump%20OR%20sol`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border vamp-divider bg-[var(--bg-card)] hover:border-[#4ADE80] transition-colors"
                    >
                      Search Past CAs on X
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={
                        section2.xRenameHistory.permanentUserId
                          ? `https://api.memory.lol/v1/tw/id/${section2.xRenameHistory.permanentUserId}`
                          : `https://web.archive.org/web/*/https://x.com/${encodeURIComponent(section2.xHandle)}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border vamp-divider bg-[var(--bg-card)] hover:border-[#4ADE80] transition-colors"
                    >
                      Check Archived Handles
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Not Linked (0 pts) — No X profile attached on DEX Screener.
              </p>
            )}
          </div>

          {/* Official Website */}
          <div className="rounded-xl vamp-inner p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" /> Official Website
              </span>
              {section2.websiteUrl ? (
                <StatusPill
                  status={
                    webRecycled || section2.domainNewlyRegistered
                      ? "fail"
                      : section2.domainAgeDays !== null && section2.domainAgeDays > 14
                        ? "pass"
                        : "unknown"
                  }
                  label={domainAgeLabel}
                />
              ) : (
                <StatusPill status="unknown" label="Not Linked (0 pts)" />
              )}
            </div>
            {section2.websiteUrl ? (
              <div className="space-y-1.5">
                <a
                  href={section2.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-data text-sm font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1.5 break-all"
                >
                  {section2.domainHostname || section2.websiteUrl}
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
                <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  HTTPS Status: {isHttps ? "Valid TLS/HTTPS" : "Unencrypted HTTP"}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Not Linked (0 pts) — No website URL claimed.
              </p>
            )}
          </div>
        </div>

        {/* Remaining 6 Channels (Telegram, Discord, YouTube, Instagram, TikTok, Snapchat) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {socialChannels.map((ch) => (
            <div
              key={ch.key}
              className="rounded-xl vamp-inner p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" /> {ch.key}
                </span>
                {ch.url ? (
                  <StatusPill
                    status={ch.recycled ? "fail" : "pass"}
                    label={ch.recycled ? "Recycled" : "Linked"}
                  />
                ) : (
                  <StatusPill status="unknown" label="Not Linked (0 pts)" />
                )}
              </div>
              {ch.url ? (
                <a
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-data text-xs font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1 break-all"
                >
                  {ch.url.replace(/^https?:\/\//, "")}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)]">
                  No {ch.key} link provided.
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 03 — DEV WALLET CHECK & CREATOR TOTAL COINS CREATED       */}
      {/* ================================================================= */}
      <section className="vamp-card rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b vamp-divider pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Section 03
            </span>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Dev Wallet Check &amp; Creator Total Coins Created
            </h2>
          </div>

          <StatusPill
            status={section3.hasPriorLaunches ? "warn" : "pass"}
            label={
              section3.hasPriorLaunches
                ? "Yes — Prior Launches Found"
                : "Clean — First Launch"
            }
          />
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg vamp-inner p-3.5">
            <p className="text-xs text-[var(--text-muted)]">Total Coins Created</p>
            <p className="font-mono-data text-2xl font-extrabold mt-1 text-[var(--text-primary)]">
              {section3.totalLaunched}
            </p>
          </div>
          <div className="rounded-lg vamp-inner p-3.5">
            <p className="text-xs text-[var(--text-muted)]">Survived (&gt;7d)</p>
            <p className="font-mono-data text-2xl font-extrabold text-[#10B981] mt-1">
              {section3.survivedCount}
            </p>
          </div>
          <div className="rounded-lg vamp-inner p-3.5">
            <p className="text-xs text-[var(--text-muted)]">Rugged / Dead (&lt;24h)</p>
            <p className="font-mono-data text-2xl font-extrabold text-[#F43F5E] mt-1">
              {section3.ruggedCount}
            </p>
          </div>
          <div
            className={`rounded-lg border p-3.5 ${
              section3.rugRatePct !== null && section3.rugRatePct > 50
                ? "border-[#F43F5E]/40 bg-[#F43F5E]/15"
                : "vamp-inner"
            }`}
          >
            <p className="text-xs text-[var(--text-muted)]">Creator Rug Rate %</p>
            <p
              className={`font-mono-data text-2xl font-extrabold mt-1 ${
                section3.rugRatePct !== null && section3.rugRatePct > 50
                  ? "text-[#F43F5E]"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {section3.rugRatePct !== null ? `${section3.rugRatePct}%` : "N/A"}
            </p>
          </div>
        </div>

        {section3.deployments.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border vamp-divider">
            <table className="w-full text-left text-xs">
              <thead className="vamp-inner text-[var(--text-muted)] uppercase tracking-wider border-b vamp-divider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Token &amp; Ticker</th>
                  <th className="py-3 px-4 font-semibold">Launch Date</th>
                  <th className="py-3 px-4 font-semibold">Peak MCap</th>
                  <th className="py-3 px-4 font-semibold">Creator Action</th>
                  <th className="py-3 px-4 font-semibold">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y vamp-divider">
                {section3.deployments.map((dep) => {
                  const isRug =
                    dep.outcome === "Liquidity Pulled" ||
                    dep.outcome === "Dead -99%";

                  return (
                    <tr
                      key={dep.mintAddress}
                      className={
                        isRug ? "bg-[#F43F5E]/10" : "bg-[var(--bg-card)]"
                      }
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/token/${dep.mintAddress}`}
                          className="font-bold text-[var(--text-primary)] hover:underline"
                        >
                          {dep.name}
                        </Link>
                        <span className="ml-1.5 font-mono-data text-[#4ADE80]">
                          ${dep.symbol}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono-data text-[var(--text-muted)]">
                        {dep.launchDate}
                      </td>
                      <td className="py-3 px-4 font-mono-data font-semibold">
                        {formatUsd(dep.peakMarketCapUsd)}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">
                        {dep.creatorAction}
                      </td>
                      <td className="py-3 px-4">
                        <StatusPill
                          status={
                            isRug
                              ? "fail"
                              : dep.outcome === "Active / Blue-Chip"
                                ? "pass"
                                : "unknown"
                          }
                          label={dep.outcome}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg vamp-inner p-4 space-y-1.5 text-xs">
            <p className="font-semibold text-[var(--text-primary)]">
              No prior token deployments indexed in vampfinder.db for this creator wallet.
            </p>
            {section3.rpcActivity ? (
              <p className="text-[var(--text-muted)] font-mono-data">
                Solana RPC Check (getSignaturesForAddress): {section3.rpcActivity.summary}
              </p>
            ) : (
              <p className="text-[var(--text-muted)]">
                Live RPC signature history unavailable or creator wallet not exposed.
              </p>
            )}
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* SECTION 04 — DUPLICACY, DEX SCREENER STATUS & ORDER FLOW (FOURTH) */}
      {/* ================================================================= */}
      <section className="vamp-card rounded-xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b vamp-divider pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Section 04
            </span>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Token Duplicacy, DEX Screener Status &amp; Order Flow
            </h2>
          </div>
          <span className="font-mono-data text-xs font-semibold text-[var(--text-muted)]">
            Contract {section4.pillar1Score} pts · Holders {section4.pillar2Score} pts
          </span>
        </div>

        {/* Duplicate & Related Coins Table */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Duplicate &amp; Related Coins Table
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Sorted oldest-first by launch timestamp. Cross-check Pump.fun mints against the official Pump.fun program ID.
              </p>
            </div>
            <StatusPill
              status={section4.isCopycatLaunch ? "fail" : "pass"}
              label={
                section4.isCopycatLaunch
                  ? "COPYCAT / DUPLICATE"
                  : "ORIGINAL / EARLIEST LAUNCH"
              }
            />
          </div>

          {section4.duplicacyMatches.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border vamp-divider">
              <table className="w-full text-left text-xs">
                <thead className="vamp-inner text-[var(--text-muted)] uppercase tracking-wider border-b vamp-divider">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Token &amp; Ticker</th>
                    <th className="py-2.5 px-3 font-semibold">Launch &amp; Age</th>
                    <th className="py-2.5 px-3 font-semibold">Mint Address</th>
                    <th className="py-2.5 px-3 font-semibold">Liquidity</th>
                    <th className="py-2.5 px-3 font-semibold">24h Vol</th>
                  </tr>
                </thead>
                <tbody className="divide-y vamp-divider">
                  {section4.duplicacyMatches.map((m) => {
                    const isOrig = m.status === "ORIGINAL / EARLIEST LAUNCH";
                    return (
                      <tr
                        key={m.mintAddress}
                        className={
                          m.mintAddress === report.mintAddress
                            ? "bg-[#4ADE80]/5"
                            : "bg-[var(--bg-card)]"
                        }
                      >
                        <td className="py-2.5 px-3">
                          <StatusPill
                            status={isOrig ? "pass" : "fail"}
                            label={isOrig ? "Original" : "Copycat"}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <Link
                            href={`/token/${m.mintAddress}`}
                            className="font-bold text-[var(--text-primary)] hover:underline"
                          >
                            {m.name}
                          </Link>
                          <span className="ml-1 font-mono-data text-[#4ADE80]">
                            ${m.symbol}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono-data text-[var(--text-muted)]">
                          {m.launchDateLabel} · {m.exactAgeLabel}
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => copyText(m.mintAddress, m.mintAddress)}
                            className="font-mono-data text-[11px] inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[#4ADE80] cursor-pointer"
                          >
                            {m.mintAddress.slice(0, 5)}...{m.mintAddress.slice(-4)}
                            {copiedKey === m.mintAddress ? (
                              <Check className="w-3 h-3 text-[#10B981]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 font-mono-data">
                          {formatUsd(m.liquidityUsd)}
                        </td>
                        <td className="py-2.5 px-3 font-mono-data">
                          {formatUsd(m.volume24hUsd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              No duplicate ticker matches returned.
            </p>
          )}
        </div>

        {/* DEX Screener Visibility & Boost Status Card */}
        <div className="rounded-xl vamp-inner p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#4ADE80]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                DEX Screener Visibility &amp; Boost Status
              </h3>
            </div>
            <a
              href={dexVisibility.dexUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4ADE80] hover:underline"
            >
              Open on DEX Screener <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusPill
              status={dexVisibility.indexed ? "pass" : "unknown"}
              label={dexVisibility.indexed ? "Indexed" : "Not Indexed"}
            />
            <StatusPill
              status="unknown"
              label={`Venue: ${dexVisibility.dexId || "Unknown"}`}
            />
            {dexVisibility.boostsActive > 0 && (
              <StatusPill
                status="warn"
                label={`Paid Boosts Active: ${dexVisibility.boostsActive}`}
              />
            )}
            {dexVisibility.hasProfile && (
              <StatusPill status="pass" label="Token Profile Listed" />
            )}
            {dexVisibility.isCto && (
              <StatusPill status="warn" label="CTO Flagged" />
            )}
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Note: DEX Screener boosts, profiles, and paid listings reflect marketing
            visibility only — never verified contract or team safety.
          </p>
        </div>

        {/* Volume & Order Flow Telemetry */}
        <div className="rounded-xl vamp-inner p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#4ADE80]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Volume &amp; Order Flow Telemetry
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                status={
                  orderFlow.orderFlowBias === "Buy-Dominated"
                    ? "pass"
                    : orderFlow.orderFlowBias === "Sell-Heavy"
                      ? "fail"
                      : orderFlow.orderFlowBias === "Balanced"
                        ? "warn"
                        : "unknown"
                }
                label={`Bias: ${orderFlow.orderFlowBias}`}
              />
              {orderFlow.highMicroBotChurn && (
                <StatusPill status="warn" label="High Micro-Bot Churn" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ["5m Volume", orderFlow.m5Usd],
                ["1h Volume", orderFlow.h1Usd],
                ["6h Volume", orderFlow.h6Usd],
                ["24h Volume", orderFlow.h24Usd],
              ] as const
            ).map(([label, val]) => (
              <div
                key={label}
                className="rounded-lg border vamp-divider bg-[var(--bg-card)] p-3"
              >
                <p className="text-[11px] text-[var(--text-muted)]">{label}</p>
                <p className="font-mono-data text-base font-extrabold mt-0.5 text-[var(--text-primary)]">
                  {formatUsd(val)}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border vamp-divider bg-[var(--bg-card)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">24h Buys / Sells</p>
              <p className="font-mono-data text-sm font-bold mt-1">
                {orderFlow.txns ? (
                  <>
                    <span className="text-[#10B981]">{orderFlow.txns.h24.buys}</span>
                    {" / "}
                    <span className="text-[#F43F5E]">{orderFlow.txns.h24.sells}</span>
                  </>
                ) : (
                  "Unverified"
                )}
              </p>
            </div>
            <div className="rounded-lg border vamp-divider bg-[var(--bg-card)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Buy Pressure %</p>
              <p className="font-mono-data text-sm font-bold mt-1">
                {orderFlow.buyPressurePct !== null
                  ? `${orderFlow.buyPressurePct.toFixed(1)}%`
                  : "Unverified"}
              </p>
            </div>
            <div className="rounded-lg border vamp-divider bg-[var(--bg-card)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Avg Order Size</p>
              <p className="font-mono-data text-sm font-bold mt-1">
                {orderFlow.avgOrderSizeUsd !== null
                  ? `$${Math.round(orderFlow.avgOrderSizeUsd).toLocaleString()}`
                  : "Unverified"}
              </p>
            </div>
            <div className="rounded-lg border vamp-divider bg-[var(--bg-card)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Vol / Liq Ratio</p>
              <p
                className={`font-mono-data text-sm font-bold mt-1 ${
                  orderFlow.volumeToLiquidityRatio !== null &&
                  orderFlow.volumeToLiquidityRatio > 10
                    ? "text-[#F59E0B]"
                    : "text-[var(--text-primary)]"
                }`}
              >
                {orderFlow.volumeToLiquidityRatio !== null
                  ? `${orderFlow.volumeToLiquidityRatio.toFixed(2)}x`
                  : "Unverified"}
              </p>
            </div>
          </div>

          {orderFlow.estimatedWhalePct !== null &&
            orderFlow.estimatedRetailPct !== null && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Estimated Large/Whale vs. Small/Retail Order Breakdown
                  </span>
                  <span className="font-mono-data text-[var(--text-muted)]">
                    Whale: {orderFlow.estimatedWhalePct}% · Retail:{" "}
                    {orderFlow.estimatedRetailPct}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-[var(--bg-card)] border vamp-divider overflow-hidden flex">
                  <div
                    className="h-full bg-[#38BDF8]"
                    style={{ width: `${orderFlow.estimatedWhalePct}%` }}
                  />
                  <div
                    className="h-full bg-[#4ADE80]"
                    style={{ width: `${orderFlow.estimatedRetailPct}%` }}
                  />
                </div>
              </div>
            )}

          {orderFlow.highMicroBotChurn && orderFlow.churnReason && (
            <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#F59E0B] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>High Micro-Bot Churn:</strong> {orderFlow.churnReason}
              </span>
            </div>
          )}
        </div>

        {/* Market Cards + Chart + Contract Authorities + Holder Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg vamp-inner p-4">
            <p className="text-xs text-[var(--text-muted)]">Price (USD)</p>
            <p className="font-mono-data text-lg font-extrabold mt-1">
              {section4.priceUsd ? `$${section4.priceUsd}` : "Unverified"}
            </p>
          </div>
          <div className="rounded-lg vamp-inner p-4 space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Liquidity (USD)</p>
            <p className="font-mono-data text-lg font-extrabold">
              {formatUsd(section4.liquidityUsd)}
            </p>
          </div>
          <div className="rounded-lg vamp-inner p-4">
            <p className="text-xs text-[var(--text-muted)]">Market Cap / FDV</p>
            <p className="font-mono-data text-lg font-extrabold mt-1">
              {formatUsd(section4.marketCapUsd)}
            </p>
          </div>
        </div>

        {section4.pairAddress ? (
          <div className="rounded-xl border vamp-divider overflow-hidden">
            <iframe
              title="DEX Screener Price Chart"
              src={`https://dexscreener.com/solana/${section4.pairAddress}?embed=1&theme=${theme}&trades=0&info=0`}
              className="w-full h-[360px] border-0"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="rounded-lg vamp-inner p-4 text-xs text-[var(--text-muted)]">
            Live DEX Screener chart embed unavailable for simulated/unindexed pairs.
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg vamp-inner p-4 space-y-2">
            <p className="text-xs text-[var(--text-muted)]">Mint Authority</p>
            <StatusPill
              status={
                section4.mintAuthority === "revoked"
                  ? "pass"
                  : section4.mintAuthority === "active"
                    ? "fail"
                    : "unknown"
              }
              label={
                section4.mintAuthority === "revoked"
                  ? "Revoked"
                  : section4.mintAuthority === "active"
                    ? "ACTIVE — Hard Fail"
                    : "Unverified / Pending"
              }
            />
          </div>
          <div className="rounded-lg vamp-inner p-4 space-y-2">
            <p className="text-xs text-[var(--text-muted)]">Freeze Authority</p>
            <StatusPill
              status={
                section4.freezeAuthority === "revoked"
                  ? "pass"
                  : section4.freezeAuthority === "active"
                    ? "fail"
                    : "unknown"
              }
              label={
                section4.freezeAuthority === "revoked"
                  ? "Revoked"
                  : section4.freezeAuthority === "active"
                    ? "ACTIVE — Hard Fail"
                    : "Unverified / Pending"
              }
            />
          </div>
          <div className="rounded-lg vamp-inner p-4 space-y-2">
            <p className="text-xs text-[var(--text-muted)]">Metadata</p>
            <StatusPill
              status={
                section4.metadataMutable === "immutable"
                  ? "pass"
                  : section4.metadataMutable === "mutable"
                    ? "warn"
                    : "unknown"
              }
              label={
                section4.metadataMutable === "immutable"
                  ? "Immutable"
                  : section4.metadataMutable === "mutable"
                    ? "Mutable"
                    : "Unverified / Pending"
              }
            />
          </div>
          <div className="rounded-lg vamp-inner p-4 space-y-2">
            <p className="text-xs text-[var(--text-muted)]">LP Lock / Burn</p>
            <StatusPill
              status={
                section4.lpLockedPct === null
                  ? "unknown"
                  : section4.lpLockedPct >= 80
                    ? "pass"
                    : "fail"
              }
              label={
                section4.lpLockedPct === null
                  ? "Unverified / Pending"
                  : section4.lpLockedPct >= 99
                    ? "100% Burned"
                    : `${section4.lpLockedPct.toFixed(1)}% Locked`
              }
            />
          </div>
        </div>

        {/* Holder & Bundle Breakdown */}
        <div className="rounded-xl vamp-inner p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Holder &amp; Insider Bundle Breakdown
            </h3>
            {section4.insiderSummary && (
              <span className="text-xs text-[var(--text-muted)]">
                {section4.insiderSummary}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                { label: "Block-0 / Jito Bundle %", val: section4.bundlePct, warnAt: 15, failAt: 25 },
                { label: "Top-10 Non-LP Holders %", val: section4.top10NonLpPct, warnAt: 25, failAt: 40 },
                { label: "Creator Holdings %", val: section4.creatorBalancePct, warnAt: 5, failAt: 10 },
                { label: "Organic Retail Holders %", val: section4.organicRetailPct, invert: true },
              ] as Array<{ label: string; val: number | null; warnAt?: number; failAt?: number; invert?: boolean }>
            ).map((item) => {
              const pct = item.val ?? 0;
              let barColor = "bg-[#10B981]";
              if (!item.invert) {
                if (item.failAt && pct >= item.failAt) barColor = "bg-[#F43F5E]";
                else if (item.warnAt && pct >= item.warnAt) barColor = "bg-[#F59E0B]";
              } else {
                if (pct < 50) barColor = "bg-[#F43F5E]";
                else if (pct < 70) barColor = "bg-[#F59E0B]";
              }

              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {item.label}
                    </span>
                    <span className="font-mono-data font-bold text-[var(--text-primary)]">
                      {item.val !== null ? `${item.val.toFixed(1)}%` : "Unverified"}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[var(--bg-card)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <aside className="rounded-xl vamp-card px-5 py-3 text-xs text-[var(--text-muted)] flex items-center justify-between gap-2.5">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-[#4ADE80]" />
          Point-in-time automated scan.
        </span>
        <Link href="/disclaimer" className="text-[#4ADE80] font-semibold hover:underline">
          Read Data &amp; Disclaimer Terms
        </Link>
      </aside>
    </div>
  );
}
