"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Info, ScanSearch } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const isGuides = pathname.startsWith("/guides");
  const isAbout = pathname.startsWith("/about");
  const isScan = !isGuides && !isAbout;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t vamp-divider bg-[#0b0e11]/95 backdrop-blur-md"
    >
      <div className="grid grid-cols-3 h-14 max-w-lg mx-auto">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isScan ? "text-[#00ff88]" : "text-[var(--text-muted)]"
          }`}
        >
          <ScanSearch className="w-4 h-4" />
          <span>Scan</span>
        </Link>
        <Link
          href="/guides"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isGuides ? "text-[#00ff88]" : "text-[var(--text-muted)]"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Guides</span>
        </Link>
        <Link
          href="/about"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isAbout ? "text-[#00ff88]" : "text-[var(--text-muted)]"
          }`}
        >
          <Info className="w-4 h-4" />
          <span>About</span>
        </Link>
      </div>
    </nav>
  );
}
