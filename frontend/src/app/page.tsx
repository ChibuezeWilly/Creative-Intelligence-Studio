"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { KpiCard } from "@/components/KpiCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import {
  CreativeBrief,
  CreativeOpportunity,
  Product,
  ResearchInsight,
  ResearchSource,
  Workspace,
} from "@/lib/types";

export default function OverviewPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [insights, setInsights] = useState<ResearchInsight[]>([]);
  const [opportunities, setOpportunities] = useState<CreativeOpportunity[]>([]);
  const [briefs, setBriefs] = useState<CreativeBrief[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0] || null;
      setWorkspace(active);
      if (!active) {
        setLoading(false);
        return;
      }
      const [p, s, i, o, b] = await Promise.all([
        api.listProducts(active.id),
        api.listSources(active.id),
        api.listInsights(active.id),
        api.listOpportunities(active.id),
        api.listBriefs(active.id),
      ]);
      setProducts(p);
      setSources(s);
      setInsights(i);
      setOpportunities(o);
      setBriefs(b);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading Creative Intelligence overview..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!workspace) {
    return (
      <EmptyState
        title="No workspace found"
        description="Create a brand workspace in Settings to begin configuring products and research."
        action={
          <Link
            href="/settings"
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white"
          >
            Go to Settings
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-[#e5e2dc] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
              Executive Overview
            </p>
            {workspace.is_demo ? <Badge variant="demo">Demo Data</Badge> : null}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141619]">
            {workspace.name}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#525866]">{workspace.description}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/research"
            className="rounded-lg border border-[#e5e2dc] bg-white px-3.5 py-2 text-xs font-medium text-[#141619] hover:bg-[#f3f1ec]"
          >
            Add Research
          </Link>
          <Link
            href="/studio"
            className="rounded-lg bg-[#1b4332] px-3.5 py-2 text-xs font-medium text-white hover:opacity-95"
          >
            Open Creative Studio
          </Link>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Products" value={products.length} sublabel="Verified claim profiles" />
        <KpiCard
          label="Research Sources"
          value={sources.length}
          sublabel={`${insights.length} extracted insights`}
        />
        <KpiCard
          label="Opportunities"
          value={opportunities.length}
          sublabel="Ranked creative angles"
        />
        <KpiCard
          label="Creative Briefs"
          value={briefs.length}
          sublabel="Production-ready scripts"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#e5e2dc] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141619]">Top Creative Opportunities</h2>
            <Link href="/opportunities" className="text-xs font-medium text-[#1b4332] hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {opportunities.length === 0 ? (
              <p className="text-xs text-[#525866]">No opportunities discovered yet.</p>
            ) : (
              opportunities.map((opp) => (
                <div key={opp.id} className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1b4332]">
                      #{opp.priority_rank} · {opp.creative_format.replaceAll("_", " ")}
                    </span>
                    <Badge>{opp.status}</Badge>
                  </div>
                  <h3 className="mt-1.5 text-sm font-medium text-[#141619]">{opp.title}</h3>
                  <p className="mt-1 text-xs text-[#525866]">{opp.testing_hypothesis}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#e5e2dc] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141619]">Recent Creative Briefs</h2>
            <Link href="/studio" className="text-xs font-medium text-[#1b4332] hover:underline">
              Open Studio
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {briefs.length === 0 ? (
              <p className="text-xs text-[#525866]">No creative briefs drafted yet.</p>
            ) : (
              briefs.map((brief) => (
                <div key={brief.id} className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#525866]">
                      {brief.target_platform} · {brief.creative_format.replaceAll("_", " ")}
                    </span>
                    <Badge variant={brief.compliance_flags.length > 0 ? "warning" : "accent"}>
                      {brief.compliance_flags.length > 0 ? "Needs Claim Review" : brief.status}
                    </Badge>
                  </div>
                  <h3 className="mt-1.5 text-sm font-medium text-[#141619]">{brief.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#525866]">{brief.script}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
