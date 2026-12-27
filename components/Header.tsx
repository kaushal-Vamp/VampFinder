"use client";

import React, { useEffect, useState } from "react";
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

export interface RecentScanEntry {
  address: string;
  symbol: string;
  score?: number;
  verdict?: string;
}

const DEFAULT_REAL_TOKENS: RecentScanEntry[] = [
  {
    symbol: "$BONK",
    address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  },
  {
    symbol: "$WIF",
    address: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  },
  {
    symbol: "$POPCAT",
    address: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
  },
  {
    symbol: "$JUP",
    address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  },
];

const RECENT_STORAGE_KEY = "vampfinder_recent_scans";

const NAV_LINKS = [
  { href: "/", label: "Scan" },
  { href: "/stream", label: "Stream" },
  { href: "/guides", label: "Guides" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export function pushRecentScanToStorage(entry: RecentScanEntry) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed: RecentScanEntry[] = raw ? JSON.parse(raw) : [];
    const filtered = parsed.filter((i) => i.address !== entry.address);
    const next = [entry, ...filtered].slice(0, 10);
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("vampfinder-recent-updated"));
  } catch {
    // Ignore storage quota errors
  }
}

function getScoreDot(score?: number): string {
  if (typeof score !== "number") return "bg-[#8b95a7]";
  if (score >= 70) return "bg-[#00ff88]";
  if (score >= 40) return "bg-[#ffb020]";
  return "bg-[#ff3b5c]";
}

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [resolving, setResolving] = useState(false);
  const [evmNotice, setEvmNotice] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [recentTokens, setRecentTokens] =
    useState<RecentScanEntry[]>(DEFAULT_REAL_TOKENS);

  useEffect(() => {
    const syncRecent = () => {
      try {
        const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
        if (!raw) {
          setRecentTokens(DEFAULT_REAL_TOKENS);
          return;
        }
        const stored: RecentScanEntry[] = JSON.parse(raw);
        const seen = new Set(stored.map((s) => s.address));
        const merged = [
          ...stored,
          ...DEFAULT_REAL_TOKENS.filter((d) => !seen.has(d.address)),
        ].slice(0, 10);
        setRecentTokens(merged);
      } catch {
        setRecentTokens(DEFAULT_REAL_TOKENS);
      }
    };

    syncRecent();
    window.addEventListener("vampfinder-recent-updated", syncRecent);
    window.addEventListener("storage", syncRecent);
    return () => {
      window.removeEventListener("vampfinder-recent-updated", syncRecent);
      window.removeEventListener("storage", syncRecent);
    };
  }, []);

  const navigateForInput = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    if (/^0x[a-fA-F0-9]{6,}$/.test(trimmed)) {
      setEvmNotice(true);
      return;
    }
    setEvmNotice(false);

    const upper = trimmed.toUpperCase().replace(/^\$/, "");
    const known = DEFAULT_REAL_TOKENS.find(
      (s) => s.symbol.replace("$", "") === upper
    );
    if (known) {
      router.push(`/token/${known.address}`);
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
      <div className="border-b vamp-divider bg-[#0b0e11] w-full overflow-hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-9 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="shrink-0 text-[10px] font-mono-data font-bold uppercase tracking-wider text-[var(--text-muted)] pr-2 border-r vamp-divider">
            Recently Scanned
          </span>
          {recentTokens.map((item) => (
            <Link
              key={item.address}
              href={`/token/${item.address}`}
              className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border vamp-divider bg-[#131720] hover:border-[#00ff88]/60 transition-colors"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${getScoreDot(item.score)}`} />
              <span className="font-mono-data text-[11px] font-bold text-[#f8fafc]">
                {item.symbol.startsWith("$") ? item.symbol : `$${item.symbol}`}
              </span>
              <span className="text-[10px] font-mono-data text-[var(--text-muted)]">
                {typeof item.score === "number" ? `${item.score}/100` : "Click to Scan"}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3.5 space-y-3 min-w-0">
        {/* Top Row: Brand, Nav Links, Theme Toggle */}
        <div className="flex items-center justify-between gap-3 min-w-0">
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

          <div className="flex items-center gap-2 min-w-0">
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
        <form onSubmit={handleSearch} className="space-y-2 min-w-0">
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
