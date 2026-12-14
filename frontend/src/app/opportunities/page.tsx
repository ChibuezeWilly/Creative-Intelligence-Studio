"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { ProductContextBar } from "@/components/ProductContextBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { CreativeOpportunity, Product, Workspace } from "@/lib/types";

export default function OpportunitiesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [opportunities, setOpportunities] = useState<CreativeOpportunity[]>([]);
  const [researchCount, setResearchCount] = useState<{ sources: number; insights: number }>({
    sources: 0,
    insights: 0,
  });
  const [selectedProductId, setSelectedProductId] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("product_id") || ""
  );
  const [feedbackNotes, setFeedbackNotes] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("feedback") || ""
  );
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0] || null;
      setWorkspace(active);
      if (active) {
        const p = await api.listProducts(active.id);
        setProducts(p);
        const targetId = selectedProductId || p[0]?.id || "";
        if (!selectedProductId && targetId) {
          setSelectedProductId(targetId);
        }
        const [opps, srcs, ins] = await Promise.all([
          api.listOpportunities(active.id, targetId || undefined),
          api.listSources(active.id, targetId || undefined),
          api.listInsights(active.id, targetId || undefined),
        ]);
        setOpportunities(opps);
        setResearchCount({ sources: srcs.length, insights: ins.length });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load opportunities");
    } finally {
      setLoading(false);
    }
  }, [selectedProductId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const targetProductId = selectedProductId || products[0]?.id;
    if (!workspace || !targetProductId) return;
    setGenerating(true);
    setError(null);
    try {
      await api.generateOpportunities({
        workspace_id: workspace.id,
        product_id: targetProductId,
        count: 5,
        feedback_notes: feedbackNotes.trim() || undefined,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate creative opportunities");
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <LoadingState label="Loading creative opportunities..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const activeProduct = products.find((p) => p.id === (selectedProductId || products[0]?.id));

  function handleSelectProduct(pid: string) {
    setSelectedProductId(pid);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("product_id", pid);
      window.history.replaceState({}, "", url.toString());
    }
  }

  return (
    <div className="space-y-8">
      <ProductContextBar
        products={products}
        selectedProductId={selectedProductId}
        onSelectProduct={handleSelectProduct}
        activeStep="opportunities"
      />

      <header className="flex flex-col justify-between gap-4 border-b border-[#e5e2dc] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
            Creative Opportunity Discovery
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Ranked Testing Directions</h1>
          <p className="mt-1 text-sm text-[#525866]">
            Using {researchCount.sources} research sources and {researchCount.insights} extracted insights for{" "}
            <span className="font-semibold text-[#141619]">{activeProduct?.name || "selected product"}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={activeProduct ? `/research?product_id=${activeProduct.id}` : "/research"}
            className="rounded-lg border border-[#e5e2dc] bg-white px-4 py-2 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]"
          >
            Add More Web Research
          </Link>
          <Link
            href={activeProduct ? `/studio?product_id=${activeProduct.id}` : "/studio"}
            className="rounded-lg border border-[#1b4332] px-4 py-2 text-xs font-medium text-[#1b4332] hover:bg-[#eaf4ee]"
          >
            Open Studio →
          </Link>
        </div>
      </header>

      <section className="rounded-xl border border-[#c8e0d2] bg-[#eaf4ee]/40 p-5">
        <form onSubmit={handleGenerate} className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-[#141619]">
              Generate Ranked Opportunities for {activeProduct?.name || "Product"}
            </label>
            <input
              type="text"
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              placeholder="Optional direction or performance feedback (e.g., focus on myth-busting & UGC testimonial)"
              className="mt-1.5 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={generating || !activeProduct}
            className="rounded-lg bg-[#1b4332] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
          >
            {generating ? "Generating Directions..." : "Generate Ranked Directions"}
          </button>
        </form>
      </section>

      {opportunities.length === 0 ? (
        <EmptyState
          title="No creative opportunities yet"
          description="Click 'Generate Ranked Directions' above to discover tailored creative formats and testing hypotheses."
        />
      ) : (
        <div className="space-y-4">
          {opportunities.map((opp) => (
            <article key={opp.id} className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="accent">Rank #{opp.priority_rank}</Badge>
                  <Badge>{opp.creative_format.replaceAll("_", " ")}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{opp.status}</Badge>
                  <Link
                    href={`/studio?opportunity_id=${opp.id}&product_id=${opp.product_id}`}
                    className="rounded-lg bg-[#1b4332] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#143528]"
                  >
                    Generate Brief in Studio →
                  </Link>
                </div>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-[#141619]">{opp.title}</h2>
                <p className="mt-1 text-xs font-medium text-[#525866]">
                  Target Audience: {opp.target_audience}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Opening Hook
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#141619]">“{opp.opening_hook}”</p>
                </div>
                <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Rationale
                  </p>
                  <p className="mt-1.5 text-xs text-[#141619]">{opp.rationale}</p>
                </div>
                <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Testing Hypothesis
                  </p>
                  <p className="mt-1.5 text-xs text-[#141619]">{opp.testing_hypothesis}</p>
                </div>
              </div>

              {opp.supporting_evidence?.length ? (
                <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-[11px] text-[#525866]">
                    Supporting Evidence
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[#141619]">
                    {opp.supporting_evidence.map((ev, idx) => (
                      <li key={idx}>
                        • <span className="font-medium">{ev.source_title || "Source"}:</span>{" "}
                        {ev.excerpt || ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
