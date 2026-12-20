import type { VerdictType } from "@/lib/types";

export function getVerdictStyles(verdict: VerdictType) {
  switch (verdict) {
    case "GOOD TO GO":
      return {
        text: "text-[#059669] dark:text-[#10B981]",
        bg: "bg-[#ECFDF5] dark:bg-[#059669]/15",
        border: "border-[#059669]/30",
        stripe: "bg-[#059669]",
        glow: "shadow-[0_0_24px_rgba(5,150,105,0.22)]",
        dot: "bg-[#059669]",
      };
    case "CAUTION":
      return {
        text: "text-[#D97706] dark:text-[#F59E0B]",
        bg: "bg-[#FFFBEB] dark:bg-[#D97706]/15",
        border: "border-[#D97706]/35",
        stripe: "bg-[#D97706]",
        glow: "shadow-[0_0_24px_rgba(217,119,6,0.22)]",
        dot: "bg-[#D97706]",
      };
    case "HIGH RISK / SPAM":
    default:
      return {
        text: "text-[#E11D48] dark:text-[#F43F5E]",
        bg: "bg-[#FFF1F2] dark:bg-[#E11D48]/15",
        border: "border-[#E11D48]/35",
        stripe: "bg-[#E11D48]",
        glow: "shadow-[0_0_24px_rgba(225,29,72,0.25)]",
        dot: "bg-[#E11D48]",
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
  const pad = size === "md" ? "px-3.5 py-1 text-xs" : "px-2.5 py-0.5 text-[11px]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold tracking-wide uppercase border ${pad} ${styles.bg} ${styles.text} ${styles.border}`}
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
      ? "bg-[#ECFDF5] dark:bg-[#059669]/15 text-[#059669] dark:text-[#10B981] border-[#059669]/30"
      : status === "warn"
        ? "bg-[#FFFBEB] dark:bg-[#D97706]/15 text-[#D97706] dark:text-[#F59E0B] border-[#D97706]/30"
        : status === "fail"
          ? "bg-[#FFF1F2] dark:bg-[#E11D48]/15 text-[#E11D48] dark:text-[#F43F5E] border-[#E11D48]/30"
          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      {label}
    </span>
  );
}
