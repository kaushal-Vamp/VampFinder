"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ForensicReport } from "@/components/ForensicReport";
import { ReportSkeleton } from "@/components/Skeletons";
import type { ForensicReport as ForensicReportType } from "@/lib/types";

export default function TokenReportPage() {
  const params = useParams<{ address: string }>();
  const address = params?.address ? decodeURIComponent(params.address) : "";

  const [report, setReport] = useState<ForensicReportType | null>(null);
  const [loading, setLoading] = useState(true);
  const [rescanning, setRescanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(
    async (fresh = false) => {
      if (!address) return;
      if (fresh) setRescanning(true);
      else setLoading(true);
      setError(null);

      try {
        const url = `/api/scan/${encodeURIComponent(address)}${fresh ? "?fresh=true" : ""}`;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Failed to fetch forensic report");
        }
        const data = (await res.json()) as ForensicReportType;
        setReport(data);
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Could not complete forensic scan for this address."
        );
      } finally {
        setLoading(false);
        setRescanning(false);
      }
    },
    [address]
  );

  useEffect(() => {
    fetchReport(false);
  }, [fetchReport]);

  if (loading) {
    return <ReportSkeleton />;
  }

  if (error || !report) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-4">
        <p className="text-xl font-bold text-[var(--text-primary)]">
          {error || "Report unavailable"}
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => fetchReport(true)}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-[#4ADE80] text-[#0E1014] cursor-pointer"
          >
            Retry Scan
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg text-xs font-semibold border vamp-divider"
          >
            Back to Terminal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[#4ADE80] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to VAMPFinder Terminal
        </Link>
      </div>
      <ForensicReport
        report={report}
        onRescan={() => fetchReport(true)}
        rescanning={rescanning}
      />
    </div>
  );
}
