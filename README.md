# Vett — Solana Meme Coin Forensic & Misleading-Claim Scanner

> *"Verify the people, the social claims, and the creator history before you buy."*

**Vett** is a full-stack Solana token forensic scanner built with Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons, and SQLite via `@libsql/client` (`file:vett.db`) — requiring zero native C++ compilation and **$0 in paid API keys**.

---

## Quick Start

```bash
npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 4-Section Forensic Report Hierarchy

1. **Section 01 — People & Faces Behind the Coin:** Verdict Hero Banner (`0–100` score, status pill, timestamp + re-scan, 3–4 takeaways), People & Faces Grid (`Verified Public Identity`, `Pseudonymous / Unverified`, or `Anonymous / Hidden Team`), and Creator Wallet strip.
2. **Section 02 — Social Proofs & Misleading Claim Detector:** Recycled social link alerts (SQLite-backed), 2x2 Social Profile Cards (X with 1-click *"Search Past CAs on X"*, Official Website with RDAP domain age, Telegram duplicate check, Discord/GitHub/Docs), and copycat ticker collision warnings.
3. **Section 03 — Coins Previously Created by This Creator:** Summary KPIs (Total Launched, Survived >7d, Rugged/Dead <24h, Creator Rug Rate %) and Deployment History Table.
4. **Section 04 — All Details of the Coin:** 4-card Market Metric Strip (Price, Liquidity + Liq/MCap ratio, Market Cap / FDV, 24h Volume + Buy/Sell txns & wash-trading flag), interactive DEX Screener chart, Contract Authority & Security Grid, and Holder & Insider Bundle Breakdown.
