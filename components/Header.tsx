"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ClipboardPaste,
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
    dot: "bg-[#00ff88]",
    tone: "text-[#00ff88]",
  },
  {
    label: "$BONK",
    badge: "Live · Clean",
    address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    dot: "bg-[#00ff88]",
    tone: "text-[#00ff88]",
  },
  {
    label: "$PEPECAT",
    badge: "Demo · Caution",
    address: "PEPECAT7xDemoCautionBundled11111111111111111",
    dot: "bg-[#ffb020]",
    tone: "text-[#ffb020]",
  },
  {
    label: "$AIFROG",
    badge: "Demo · High Risk",
    address: "AIFrog9xDemoHighRisk111111111111111111111111",
    dot: "bg-[#ff3b5c]",
    tone: "text-[#ff3b5c]",
  },
  {
    label: "$ZK256",
    badge: "Demo · Capped",
    address: "ZK256xDemoCritical9999999999999999999999999",
    dot: "bg-[#ff3b5c]",
    tone: "text-[#ff3b5c]",
  },
];

const NAV_LINKS = [
  { href: "/", label: "Scan" },
  { href: "/stream", label: "Stream" },
  { href: "/guides", label: "Guides" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [resolving, setResolving] = useState(false);
  const [evmNotice, setEvmNotice] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const navigateForInput = async (raw: string) => {
    const trimmed = raw.trim();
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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await navigateForInput(query);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setQuery(text.trim());
        setPasteNotice(null);
      } else {
        setPasteNotice("Clipboard is empty.");
        setTimeout(() => setPasteNotice(null), 2000);
      }
    } catch {
      setPasteNotice("Allow clipboard access or paste manually.");
      setTimeout(() => setPasteNotice(null), 2500);
    }
  };

  return (
    <header className="border-b vamp-divider bg-[var(--bg-card)] w-full overflow-x-hidden">
      {/* Compact Top "Recently Scanned" Ticker Strip */}
      <div className="border-b vamp-divider bg-[#0b0e11]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-9 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="shrink-0 text-[10px] font-mono-data font-bold uppercase tracking-wider text-[var(--text-muted)] pr-2 border-r vamp-divider">
            Recently Scanned
          </span>
          {QUICK_SAMPLES.map((item) => (
            <Link
              key={item.address}
              href={`/token/${item.address}`}
              className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border vamp-divider bg-[#131720] hover:border-[#00ff88]/60 transition-colors"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
              <span className="font-mono-data text-[11px] font-bold text-[#f8fafc]">
                {item.label}
              </span>
              <span className={`hidden sm:inline text-[10px] font-medium ${item.tone}`}>
                {item.badge}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3.5 space-y-3">
        {/* Top Row: Brand, Nav Links, Theme Toggle */}
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 shrink-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#00ff88]/10 border border-[#00ff88]/30 shrink-0">
              <ShieldAlert className="w-4 h-4 text-[#00ff88]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                  VAMPFinder
                </span>
                <span className="text-[9px] font-mono-data font-bold uppercase px-1.5 py-0.5 rounded bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30">
                  SOL
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-[var(--text-muted)] truncate">
                Solana Token Forensics — Rug Check, Duplicacy &amp; Order Flow
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <nav className="hidden md:flex items-center gap-1 text-xs">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? "bg-[var(--bg-inner)] text-[#00ff88] border vamp-divider"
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
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border vamp-divider bg-[var(--bg-inner)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#ffb020]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 1-Tap Contract Address Search Bar with Paste Button */}
        <form onSubmit={handleSearch} className="space-y-2">
          <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl border vamp-divider bg-[var(--bg-canvas)] p-1.5 sm:px-2.5 focus-within:border-[#00ff88] transition-colors min-w-0">
            <Search className="hidden sm:block w-4 h-4 text-[var(--text-muted)] shrink-0 ml-1" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Paste Solana Contract Address (CA) or ticker..."
              className="w-full min-w-0 bg-transparent px-2 py-1.5 text-xs sm:text-sm font-mono-data text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handlePaste}
              title="Paste from clipboard"
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border vamp-divider bg-[var(--bg-inner)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#00ff88]/50 px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Paste</span>
            </button>
            <button
              type="submit"
              disabled={resolving || !query.trim()}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#00ff88] text-[#0b0e11] px-3 sm:px-4 py-1.5 text-xs font-extrabold hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
            >
              {resolving ? "..." : "Scan"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pasteNotice && (
            <p className="text-[11px] text-[#ffb020]">{pasteNotice}</p>
          )}

          {evmNotice && (
            <div className="rounded-lg border border-[#ffb020]/40 bg-[#ffb020]/10 px-3 py-2 text-xs text-[#ffb020] flex items-center justify-between gap-2">
              <span className="min-w-0">
                EVM chains (Base, Ethereum, BNB) are not live yet—paste a Solana mint address to scan now.
              </span>
              <button
                type="button"
                onClick={() => setEvmNotice(false)}
                aria-label="Dismiss EVM notice"
                className="shrink-0 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </form>
      </div>
    </header>
  );
}
