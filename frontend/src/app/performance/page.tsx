"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { CreativePerformance } from "@/lib/types";

export default function PerformancePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<CreativePerformance[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0];
      if (active) {
        setRecords(await api.listPerformance(active.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load performance records");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading creative performance..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e2dc] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
            Review & Learn
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Creative Performance</h1>
          <p className="mt-1 text-sm text-[#525866]">
            Tracks brief-level spend, hook rate, hold rate, and ROAS. CSV upload & Meta Ads sync are scheduled for later phases.
          </p>
        </div>
        <Badge>Phase 1 Schema Ready</Badge>
      </header>

      {records.length === 0 ? (
        <EmptyState
          title="No performance metrics recorded"
          description="Manual entry and CSV performance feedback import will populate creative format comparisons here."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#e5e2dc] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e5e2dc] bg-[#faf9f6] uppercase tracking-wider text-[#525866]">
              <tr>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Spend</th>
                <th className="px-4 py-3">Impressions</th>
                <th className="px-4 py-3">Clicks</th>
                <th className="px-4 py-3">Conversions</th>
                <th className="px-4 py-3">Hook Rate</th>
                <th className="px-4 py-3">Hold Rate</th>
                <th className="px-4 py-3">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e2dc]">
              {records.map((row) => (
                <tr key={row.id} className="hover:bg-[#faf9f6]">
                  <td className="px-4 py-3 font-medium text-[#141619]">{row.channel}</td>
                  <td className="px-4 py-3">${row.spend.toFixed(2)}</td>
                  <td className="px-4 py-3">{row.impressions.toLocaleString()}</td>
                  <td className="px-4 py-3">{row.clicks.toLocaleString()}</td>
                  <td className="px-4 py-3">{row.conversions}</td>
                  <td className="px-4 py-3">{row.hook_rate != null ? `${row.hook_rate}%` : "—"}</td>
                  <td className="px-4 py-3">{row.hold_rate != null ? `${row.hold_rate}%` : "—"}</td>
                  <td className="px-4 py-3 font-semibold text-[#1b4332]">
                    {row.roas != null ? `${row.roas.toFixed(2)}x` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
