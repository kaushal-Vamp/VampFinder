export default function DisclaimerPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="vamp-card rounded-xl p-6 sm:p-8 space-y-4">
        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
          Disclaimer &amp; Data Limitations
        </span>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          Available Data Only — No Guarantee
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          VAMPFinder aggregates point-in-time public data from DEX Screener,
          RugCheck, RDAP domain registries, Solana mainnet RPC, and local scan
          history stored in <code className="font-mono-data">vampfinder.db</code>.
        </p>
        <ul className="space-y-2 text-xs text-[var(--text-secondary)] list-disc pl-5 leading-relaxed">
          <li>
            VAMPFinder only displays public data available at scan time with no
            guarantee of accuracy, completeness, liquidity safety, or future token
            performance.
          </li>
          <li>
            Order-size breakdowns (Large/Whale vs. Small/Retail) are estimates
            derived from aggregate DEX volume and transaction counts.
          </li>
          <li>
            X (Twitter) rename history requires optional API credentials; when
            unconfigured, VAMPFinder marks rename checks as{" "}
            <strong className="text-[var(--text-primary)]">
              Not Verified / Check Manually
            </strong>{" "}
            and provides direct archive links.
          </li>
          <li>
            Nothing on VAMPFinder constitutes financial, legal, or investment
            advice.
          </li>
        </ul>
      </div>
    </div>
  );
}
