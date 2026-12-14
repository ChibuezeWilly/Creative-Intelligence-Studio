"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/Badge";
import { ProductContextBar } from "@/components/ProductContextBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { Product, ResearchInsight, ResearchSource, Workspace } from "@/lib/types";

const INSIGHT_CATEGORIES: Array<{ key: string; label: string }> = [
  { key: "all", label: "All Findings" },
  { key: "pain_point", label: "Pain Points & Objections" },
  { key: "hook", label: "Hooks & Messaging Angles" },
  { key: "positioning", label: "Competitor Positioning" },
  { key: "creative_pattern", label: "Creative Formats & Patterns" },
  { key: "unexplored_opportunity", label: "Unexplored Opportunities" },
];

export default function ResearchPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [insights, setInsights] = useState<ResearchInsight[]>([]);

  const [selectedProductId, setSelectedProductId] = useState(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("product_id") || ""
  );
  const [activeCategory, setActiveCategory] = useState("all");

  // Automated Web Research state (Exa + Tavily + Google)
  const [researchQuery, setResearchQuery] = useState("");
  const [providers, setProviders] = useState<string[]>(["exa", "tavily", "google"]);
  const [runningWebResearch, setRunningWebResearch] = useState(false);
  const [providerStatus, setProviderStatus] = useState<Record<string, string> | null>(null);

  // Manual source ingestion state
  const [title, setTitle] = useState("");
  const [sourceType, setSourceType] = useState("competitor_ad");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [extractingId, setExtractingId] = useState<string | null>(null);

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
        const [s, i] = await Promise.all([
          api.listSources(active.id, targetId || undefined),
          api.listInsights(active.id, targetId || undefined),
        ]);
        setSources(s);
        setInsights(i);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load research");
    } finally {
      setLoading(false);
    }
  }, [selectedProductId]);

  useEffect(() => {
    load();
  }, [load]);

  const sourceMap = useMemo(() => {
    const map = new Map<string, ResearchSource>();
    for (const src of sources) map.set(src.id, src);
    return map;
  }, [sources]);

  const filteredInsights = useMemo(() => {
    if (activeCategory === "all") return insights;
    return insights.filter((item) => item.insight_type === activeCategory);
  }, [insights, activeCategory]);

  function toggleProvider(name: string) {
    setProviders((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  }

  async function handleRunWebResearch(e: React.FormEvent) {
    e.preventDefault();
    const targetProductId = selectedProductId || products[0]?.id;
    if (!workspace || !targetProductId || providers.length === 0) return;
    setRunningWebResearch(true);
    setError(null);
    try {
      const res = await api.runResearch({
        workspace_id: workspace.id,
        product_id: targetProductId,
        query: researchQuery.trim() || undefined,
        providers,
        max_results_per_provider: 3,
      });
      setProviderStatus(res.provider_status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Web research failed");
    } finally {
      setRunningWebResearch(false);
    }
  }

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !title.trim()) return;
    setSubmitting(true);
    try {
      const created = await api.createSource({
        workspace_id: workspace.id,
        product_id: selectedProductId || products[0]?.id,
        source_type: sourceType,
        title: title.trim(),
        source_url: sourceUrl.trim() || undefined,
        raw_content: rawContent.trim() || undefined,
      });
      if (rawContent.trim()) {
        await api.extractSourceInsights(created.id);
      }
      setTitle("");
      setSourceUrl("");
      setRawContent("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save research source");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleExtractSource(sourceId: string) {
    setExtractingId(sourceId);
    try {
      await api.extractSourceInsights(sourceId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extract insights");
    } finally {
      setExtractingId(null);
    }
  }

  if (loading) return <LoadingState label="Loading market & audience research..." />;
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
        activeStep="research"
      />

      <header className="border-b border-[#e5e2dc] pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
              Research Intelligence
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              Sources & Extracted Insights
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Run live research via Exa, Tavily, and Google or add competitor ads, reviews, and notes. Every finding retains its source and feeds directly into Creative Opportunities.
            </p>
          </div>
          <Link
            href={
              activeProduct
                ? `/opportunities?product_id=${activeProduct.id}`
                : "/opportunities"
            }
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528]"
          >
            Use Research in Discover Opportunities →
          </Link>
        </div>
      </header>

      {/* Automated Exa + Tavily + Google Research */}
      <section
        id="new-research"
        className="rounded-xl border border-[#c8e0d2] bg-[#eaf4ee]/40 p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#141619]">
            Live Web Research (Exa + Tavily + Google)
          </h2>
          <p className="mt-1 text-xs text-[#525866]">
            Automatically searches competitor positioning, customer pain points, reviews, and creative angles for{" "}
            <span className="font-semibold text-[#141619]">
              {activeProduct?.name || "selected product"}
            </span>
            .
          </p>
        </div>

        <form onSubmit={handleRunWebResearch} className="space-y-3">
          <div className="flex flex-col gap-3 md:flex-row">
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              placeholder={
                activeProduct
                  ? `${activeProduct.name} customer reviews, competitor ads, pain points`
                  : "Enter product or competitor research query..."
              }
              className="flex-1 rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={runningWebResearch || providers.length === 0 || !activeProduct}
              className="rounded-lg bg-[#1b4332] px-5 py-2 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
            >
              {runningWebResearch ? "Running Exa, Tavily & Google..." : "Run Multi-Provider Research"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#141619]">
            <span className="font-semibold text-[#525866]">Providers:</span>
            {[
              { id: "exa", label: "Exa AI" },
              { id: "tavily", label: "Tavily" },
              { id: "google", label: "Google Research" },
            ].map((item) => (
              <label key={item.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={providers.includes(item.id)}
                  onChange={() => toggleProvider(item.id)}
                  className="accent-[#1b4332]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </form>

        {providerStatus ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-2">
              {Object.entries(providerStatus).map(([prov, msg]) => (
                <Badge key={prov} variant={msg.startsWith("ok") ? "accent" : "warning"}>
                  {prov}: {msg}
                </Badge>
              ))}
            </div>
            {activeProduct ? (
              <Link
                href={`/opportunities?product_id=${activeProduct.id}`}
                className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528]"
              >
                Use Live Search Results in Discover Opportunities →
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sources Column */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141619]">
              Research Sources ({sources.length})
            </h2>
            <Link href="/products" className="text-xs font-medium text-[#1b4332] hover:underline">
              Back to Products
            </Link>
          </div>

          {sources.length === 0 ? (
            <EmptyState
              title="No sources yet"
              description="Run Exa/Tavily/Google research above or add a competitor ad URL, review, or note below."
            />
          ) : (
            <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
              {sources.map((source) => (
                <article
                  key={source.id}
                  className="rounded-xl border border-[#e5e2dc] bg-white p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge>{source.source_type.replaceAll("_", " ")}</Badge>
                      {typeof source.metadata_json?.provider === "string" ? (
                        <Badge variant="accent">{source.metadata_json.provider}</Badge>
                      ) : null}
                    </div>
                    <Badge variant={source.status === "analyzed" ? "accent" : undefined}>
                      {source.status}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-[#141619]">{source.title}</h3>
                  {source.source_url ? (
                    <a
                      href={source.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-xs text-[#1b4332] underline"
                    >
                      {source.source_url}
                    </a>
                  ) : null}
                  {source.raw_content ? (
                    <p className="text-xs leading-relaxed text-[#525866] line-clamp-4">
                      {source.raw_content}
                    </p>
                  ) : null}
                  {source.raw_content && source.status !== "analyzed" ? (
                    <button
                      type="button"
                      disabled={extractingId === source.id}
                      onClick={() => handleExtractSource(source.id)}
                      className="rounded-md border border-[#1b4332] px-2.5 py-1 text-[11px] font-medium text-[#1b4332] hover:bg-[#eaf4ee]"
                    >
                      {extractingId === source.id ? "Extracting..." : "Extract Insights"}
                    </button>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Extracted Insights Column */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold text-[#141619]">
            Extracted & Organized Findings ({filteredInsights.length})
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {INSIGHT_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeCategory === cat.key
                    ? "bg-[#1b4332] text-white"
                    : "border border-[#e5e2dc] bg-white text-[#525866] hover:text-[#141619]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {filteredInsights.length === 0 ? (
            <EmptyState
              title="No insights in this category"
              description="Run multi-provider research or add a source with content to extract structured insights."
            />
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {filteredInsights.map((insight) => {
                const origin = insight.source_id ? sourceMap.get(insight.source_id) : undefined;
                return (
                  <article
                    key={insight.id}
                    className="rounded-xl border border-[#e5e2dc] bg-white p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="accent">
                        {insight.insight_type.replaceAll("_", " ")}
                      </Badge>
                      {insight.confidence != null ? (
                        <span className="text-xs text-[#525866]">
                          {Math.round(insight.confidence * 100)}% confidence
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-[#141619]">{insight.title}</h3>
                    <p className="text-xs leading-relaxed text-[#525866]">{insight.description}</p>
                    {insight.evidence_excerpt ? (
                      <blockquote className="border-l-2 border-[#1b4332] pl-3 text-xs italic text-[#141619]">
                        “{insight.evidence_excerpt}”
                      </blockquote>
                    ) : null}
                    {origin ? (
                      <div className="pt-1 text-[11px] text-[#525866]">
                        <span className="font-semibold text-[#141619]">Source: </span>
                        {origin.source_url ? (
                          <a
                            href={origin.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#1b4332] underline"
                          >
                            {origin.title}
                          </a>
                        ) : (
                          <span>{origin.title}</span>
                        )}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Manual Source Addition */}
      <section className="rounded-xl border border-[#e5e2dc] bg-white p-6">
        <h2 className="text-base font-semibold text-[#141619]">
          Add Manual Source (Competitor Ad, Review, Article, Creative Example, or Note)
        </h2>
        <form onSubmit={handleAddSource} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#525866]">Source Type</label>
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
            >
              <option value="competitor_ad">Competitor Ad URL</option>
              <option value="review">Customer Review</option>
              <option value="article">Article / Study</option>
              <option value="creative_example">Existing Creative Example</option>
              <option value="note">Research Note</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525866]">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Competitor Meta Ad — Split Screen Hook"
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#525866]">Source URL</label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#525866]">
              Raw Content / Transcript / Notes (auto-extracts insights on save)
            </label>
            <textarea
              rows={3}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              placeholder="Paste ad copy, customer reviews, transcript, or research notes..."
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
            >
              {submitting ? "Saving & Extracting..." : "Save Source & Extract Insights"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
