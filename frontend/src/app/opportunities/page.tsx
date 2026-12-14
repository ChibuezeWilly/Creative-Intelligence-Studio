"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { CreativeOpportunity } from "@/lib/types";

export default function OpportunitiesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [opportunities, setOpportunities] = useState<CreativeOpportunity[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0];
      if (active) {
        setOpportunities(await api.listOpportunities(active.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load opportunities");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading creative opportunities..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-[#e5e2dc] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
            Creative Opportunity Discovery
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Ranked Testing Directions</h1>
          <p className="mt-1 text-sm text-[#525866]">
            Distinct ad formats, audience angles, opening hooks, and testable hypotheses backed by research evidence.
          </p>
        </div>
        <Link
          href="/studio"
          className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white"
        >
          Draft Brief in Studio
        </Link>
      </header>

      {opportunities.length === 0 ? (
        <EmptyState
          title="No creative opportunities yet"
          description="Add product details and research sources to discover ranked creative angles."
        />
      ) : (
        <div className="space-y-4">
          {opportunities.map((opp) => (
            <article key={opp.id} className="rounded-xl border border-[#e5e2dc] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="accent">Rank #{opp.priority_rank}</Badge>
                  <Badge>{opp.creative_format.replaceAll("_", " ")}</Badge>
                </div>
                <Badge>{opp.status}</Badge>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-[#141619]">{opp.title}</h2>
              <p className="mt-1 text-xs font-medium text-[#525866]">
                Target Audience: {opp.target_audience}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg bg-[#faf9f6] p-4 border border-[#e5e2dc]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Opening Hook
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#141619]">“{opp.opening_hook}”</p>
                </div>
                <div className="rounded-lg bg-[#faf9f6] p-4 border border-[#e5e2dc]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Rationale
                  </p>
                  <p className="mt-1.5 text-xs text-[#141619]">{opp.rationale}</p>
                </div>
                <div className="rounded-lg bg-[#faf9f6] p-4 border border-[#e5e2dc]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Testing Hypothesis
                  </p>
                  <p className="mt-1.5 text-xs text-[#141619]">{opp.testing_hypothesis}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
