declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackTokenScan(params: {
  mintAddress: string;
  symbol: string;
  score: number;
  verdict: string;
  cached?: boolean;
}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  window.gtag("event", "token_scan_complete", {
    token_symbol: params.symbol,
    token_mint_prefix: params.mintAddress.slice(0, 8),
    vamp_score: params.score,
    verdict: params.verdict,
    cached: Boolean(params.cached),
  });
}

export function trackShareVerdict(params: {
  symbol: string;
  score: number;
  verdict: string;
}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  window.gtag("event", "share_verdict", {
    token_symbol: params.symbol,
    vamp_score: params.score,
    verdict: params.verdict,
  });
}
