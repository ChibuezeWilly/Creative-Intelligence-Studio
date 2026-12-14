"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { Product, ResearchInsight, ResearchSource, Workspace } from "@/lib/types";

export default function ResearchPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [insights, setInsights] = useState<ResearchInsight[]>([]);
  const [title, setTitle] = useState("");
  const [sourceType, setSourceType] = useState("review");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0] || null;
      setWorkspace(active);
      if (active) {
        const [p, s, i] = await Promise.all([
          api.listProducts(active.id),
          api.listSources(active.id),
          api.listInsights(active.id),
        ]);
        setProducts(p);
        setSources(s);
        setInsights(i);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load research");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !title.trim()) return;
    setSubmitting(true);
    try {
      await api.createSource({
        workspace_id: workspace.id,
        product_id: products[0]?.id,
        source_type: sourceType,
        title: title.trim(),
        source_url: sourceUrl.trim() || undefined,
        raw_content: rawContent.trim() || undefined,
      });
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

  if (loading) return <LoadingState label="Loading market & audience research..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="border-b border-[#e5e2dc] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
          Market & Audience Research
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sources & Extracted Insights</h1>
        <p className="mt-1 text-sm text-[#525866]">
          Every pain point, objection, and messaging pattern retains a direct link to its originating source.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#141619]">Research Sources ({sources.length})</h2>
          {sources.length === 0 ? (
            <EmptyState
              title="No research sources added"
              description="Add competitor ads, customer reviews, or research notes to ground opportunity discovery."
            />
          ) : (
            sources.map((src) => (
              <div key={src.id} className="rounded-xl border border-[#e5e2dc] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge>{src.source_type}</Badge>
                  <Badge variant="accent">{src.status}</Badge>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#141619]">{src.title}</h3>
                {src.raw_content ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525866]">{src.raw_content}</p>
                ) : null}
                {src.source_url ? (
                  <p className="mt-2 truncate text-[11px] text-[#1b4332]">{src.source_url}</p>
                ) : null}
              </div>
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#141619]">Extracted Insights ({insights.length})</h2>
          {insights.length === 0 ? (
            <EmptyState
              title="No insights extracted yet"
              description="Once sources are processed, pain points, hooks, and creative patterns appear here."
            />
          ) : (
            insights.map((ins) => (
              <div key={ins.id} className="rounded-xl border border-[#e5e2dc] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="accent">{ins.insight_type.replaceAll("_", " ")}</Badge>
                  {ins.confidence != null ? (
                    <span className="text-xs text-[#525866]">
                      Confidence: {Math.round(ins.confidence * 100)}%
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#141619]">{ins.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#525866]">{ins.description}</p>
                {ins.evidence_excerpt ? (
                  <blockquote className="mt-3 border-l-2 border-[#1b4332] pl-3 text-xs italic text-[#141619]">
                    “{ins.evidence_excerpt}”
                  </blockquote>
                ) : null}
              </div>
            ))
          )}
        </section>
      </div>

      {workspace ? (
        <form onSubmit={handleAddSource} className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#141619]">Add Research Source</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            >
              <option value="review">Customer Review</option>
              <option value="competitor_ad">Competitor Ad</option>
              <option value="article">Article</option>
              <option value="note">Research Note</option>
              <option value="creative_example">Creative Example</option>
            </select>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Source title"
              required
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="Source URL (optional)"
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
          </div>
          <textarea
            value={rawContent}
            onChange={(e) => setRawContent(e.target.value)}
            placeholder="Paste review excerpts, ad transcript, or research notes..."
            rows={3}
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Ingesting..." : "Save Research Source"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
