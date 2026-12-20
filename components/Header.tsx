"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Moon,
  Search,
  ShieldAlert,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";

const QUICK_SAMPLES = [
  {
    label: "$VAMP",
    badge: "Demo · Clean",
    address: "VAMPxOfficialDemo99999999999999999999999999",
    dot: "bg-[#4ADE80]",
  },
  {
    label: "$BONK",
    badge: "Live · Clean",
    address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    dot: "bg-[#10B981]",
  },
  {
    label: "$PEPECAT",
    badge: "Demo · Caution",
    address: "PEPECAT7xDemoCautionBundled11111111111111111",
    dot: "bg-[#F59E0B]",
  },
  {
    label: "$AIFROG",
    badge: "Demo · High Risk",
    address: "AIFrog9xDemoHighRisk111111111111111111111111",
    dot: "bg-[#F43F5E]",
  },
  {
    label: "$ZK256",
    badge: "Demo · Capped",
    address: "ZK256xDemoCritical9999999999999999999999999",
    dot: "bg-[#F43F5E]",
  },
];

const NAV_LINKS = [
  { href: "/", label: "Scanner" },
  { href: "/stream", label: "Live Stream" },
  { href: "/about", label: "About" },
  { href: "/methodology", label: "Methodology" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [resolving, setResolving] = useState(false);
  const [evmNotice, setEvmNotice] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (/^0x[a-fA-F0-9]{6,}$/.test(trimmed)) {
      setEvmNotice(true);
      return;
    }
    setEvmNotice(false);

    const upper = trimmed.toUpperCase().replace(/^\$/, "");
    const sample = QUICK_SAMPLES.find((s) => s.label.replace("$", "") === upper);
    if (sample) {
      router.push(`/token/${sample.address}`);
      return;
    }

    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) {
      router.push(`/token/${encodeURIComponent(trimmed)}`);
      return;
    }

    setResolving(true);
    try {
      const res = await fetch(`/api/resolve?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (data?.mintAddress) {
        router.push(`/token/${encodeURIComponent(data.mintAddress)}`);
      }
    } finally {
      setResolving(false);
    }
  };

  return (
    <header className="border-b vamp-divider bg-[var(--bg-card)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-3">
        {/* Top Row: Brand, Nav Links, Theme Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#4ADE80]/15 border border-[#4ADE80]/30">
              <ShieldAlert className="w-5 h-5 text-[#4ADE80]" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                  VAMPFinder
                </span>
                <span className="text-[10px] font-mono-data font-bold uppercase px-1.5 py-0.5 rounded bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30">
                  TERMINAL
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-[var(--text-muted)]">
                Token Forensics for Solana — Duplicacy, Dev Wallet History, X Rename Check &amp; Order Flow
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <nav className="flex flex-wrap items-center gap-1 text-xs">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                      active
                        ? "bg-[var(--bg-inner)] text-[#4ADE80] border vamp-divider"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border vamp-divider bg-[var(--bg-inner)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Matte</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search Bar with single active SOLANA pill */}
        <form onSubmit={handleSearch} className="space-y-2">
          <div className="flex items-center rounded-xl border vamp-divider bg-[var(--bg-canvas)] px-3 py-2 focus-within:border-[#4ADE80] transition-colors">
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#4ADE80]/15 border border-[#4ADE80]/30 text-[11px] font-mono-data font-bold text-[#4ADE80] mr-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
              SOLANA
            </span>
            <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Paste any Solana token mint address or ticker ($VAMP, $BONK, $AIFROG)..."
              className="w-full bg-transparent px-2.5 py-0.5 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={resolving || !query.trim()}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#4ADE80] text-[#0E1014] px-4 py-1.5 text-xs font-extrabold hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
            >
              {resolving ? "Scanning..." : "Scan Mint"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {evmNotice && (
            <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2 text-xs text-[#F59E0B] flex items-center justify-between gap-3">
              <span>
                EVM chains (Base, Ethereum, BNB) are not live yet—paste a Solana mint address to scan now.
              </span>
              <button
                type="button"
                onClick={() => setEvmNotice(false)}
                aria-label="Dismiss EVM notice"
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </form>

        {/* Quick-Test Sample Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Presets:
          </span>
          {QUICK_SAMPLES.map((s) => (
            <Link
              key={s.address}
              href={`/token/${s.address}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border vamp-divider bg-[var(--bg-inner)] hover:border-[#4ADE80] transition-colors"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
              <span className="font-mono-data font-bold text-[var(--text-primary)]">
                {s.label}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {s.badge}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
