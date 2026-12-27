/**
 * Server-only Solana RPC failover helper.
 * Primary: process.env.HELIUS_RPC_URL (5.5s timeout)
 * Failover: process.env.ALCHEMY_RPC_URL (5.5s timeout) on timeout/error/429/5xx
 * Fallback (local dev only when env vars are unset): mainnet-beta public RPC
 *
 * Security: Never return, log, or expose RPC URLs or API keys.
 */

const RPC_TIMEOUT_MS = 5500;

interface RpcEndpoint {
  label: "primary" | "failover" | "public";
  url: string;
}

function getRpcEndpoints(): RpcEndpoint[] {
  const endpoints: RpcEndpoint[] = [];

  const helius = process.env.HELIUS_RPC_URL?.trim();
  const alchemy = process.env.ALCHEMY_RPC_URL?.trim();

  if (helius) {
    endpoints.push({ label: "primary", url: helius });
  }
  if (alchemy) {
    endpoints.push({ label: "failover", url: alchemy });
  }
  if (endpoints.length === 0) {
    endpoints.push({
      label: "public",
      url: "https://api.mainnet-beta.solana.com",
    });
  }

  return endpoints;
}

function shouldFailoverStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export async function solanaRpcCall<T = unknown>(
  method: string,
  params: unknown[]
): Promise<T | null> {
  const endpoints = getRpcEndpoints();

  for (let i = 0; i < endpoints.length; i++) {
    const endpoint = endpoints[i];
    const hasNext = i < endpoints.length - 1;

    try {
      const res = await fetch(endpoint.url, {
        method: "POST",
        signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params,
        }),
        cache: "no-store",
      });

      if (!res.ok) {
        if (hasNext && shouldFailoverStatus(res.status)) {
          continue;
        }
        return null;
      }

      const json = (await res.json()) as {
        result?: T;
        error?: { code?: number; message?: string };
      };

      if (json.error) {
        if (hasNext) continue;
        return null;
      }

      return json.result ?? null;
    } catch {
      // Timeout or network error — fail over to next configured RPC
      if (hasNext) continue;
      return null;
    }
  }

  return null;
}
