export default function MethodologyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="vamp-card rounded-xl p-6 sm:p-8 space-y-5">
        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30">
          Scoring &amp; Methodology
        </span>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          Visibility-Only, Subtract-On-Spam Scoring (VAMP Score)
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          VAMPFinder never awards positive points for missing or unverified data.
          Missing socials, blank websites, or unindexed RugCheck fields receive{" "}
          <strong className="text-[var(--text-primary)]">0 points</strong>. Active
          spam or deception signals subtract points and trigger hard caps.
        </p>

        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Active Risk Deductions
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>Recycled social/website in vampfinder.db</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-15</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>Bot-like numeric name (8+ digits)</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-15</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>Coordinated insider/bundle &gt;= 15%</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-15</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>X (Twitter) username recently changed</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-12</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>High micro-bot churn (Vol/Liq &gt; 10x)</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-12</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>Copycat / duplicate launch</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-10</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>Website domain age &lt; 7 days (RDAP)</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-10</span>
            </li>
            <li className="rounded-lg vamp-inner p-3 flex justify-between">
              <span>Anonymous team + zero linked socials</span>
              <span className="font-mono-data font-bold text-[#F43F5E]">-10</span>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Hard Score Caps
          </h2>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-5">
            <li>
              <strong className="text-[#F43F5E]">&lt;= 15/100</strong> if Mint
              Authority or Freeze Authority is active.
            </li>
            <li>
              <strong className="text-[#F43F5E]">&lt;= 25/100</strong> if{" "}
              <code className="font-mono-data">bundlePct &gt;= 15%</code> with zero
              socials and <code className="font-mono-data">vol/liq &gt; 15x</code>.
            </li>
            <li>
              <strong className="text-[#F43F5E]">&lt;= 29/100</strong> if recycled
              social + bot numeric name, or heavy bundle with anonymous team.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
