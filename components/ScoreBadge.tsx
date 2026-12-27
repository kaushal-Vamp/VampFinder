import type { VerdictType } from "@/lib/types";

export function getVerdictStyles(verdict: VerdictType) {
  switch (verdict) {
    case "GOOD TO GO":
      return {
        text: "text-[#00ff88] light:text-[#00a85a]",
        bg: "bg-[#00ff88]/10",
        border: "border-[#00ff88]/35",
        stripe: "bg-[#00ff88]",
        glow: "shadow-[0_0_24px_rgba(0,255,136,0.18)]",
        dot: "bg-[#00ff88]",
      };
    case "CAUTION":
      return {
        text: "text-[#ffb020]",
        bg: "bg-[#ffb020]/10",
        border: "border-[#ffb020]/35",
        stripe: "bg-[#ffb020]",
        glow: "shadow-[0_0_24px_rgba(255,176,32,0.18)]",
        dot: "bg-[#ffb020]",
      };
    case "HIGH RISK / SPAM":
    default:
      return {
        text: "text-[#ff3b5c]",
        bg: "bg-[#ff3b5c]/10",
        border: "border-[#ff3b5c]/35",
        stripe: "bg-[#ff3b5c]",
        glow: "shadow-[0_0_24px_rgba(255,59,92,0.22)]",
        dot: "bg-[#ff3b5c]",
      };
  }
}

export function VerdictPill({
  verdict,
  size = "sm",
}: {
  verdict: VerdictType;
  size?: "sm" | "md";
}) {
  const styles = getVerdictStyles(verdict);
  const pad = size === "md" ? "px-3 py-1 text-[11px]" : "px-2.5 py-0.5 text-[10px]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold tracking-wide uppercase border whitespace-nowrap ${pad} ${styles.bg} ${styles.text} ${styles.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />
      {verdict}
    </span>
  );
}

export function StatusPill({
  status,
  label,
}: {
  status: "pass" | "warn" | "fail" | "unknown";
  label: string;
}) {
  const cls =
    status === "pass"
      ? "bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/30"
      : status === "warn"
        ? "bg-[#ffb020]/10 text-[#ffb020] border-[#ffb020]/30"
        : status === "fail"
          ? "bg-[#ff3b5c]/10 text-[#ff3b5c] border-[#ff3b5c]/30"
          : "bg-[var(--bg-inner)] text-[var(--text-muted)] border-[var(--border-hairline)]";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
}
