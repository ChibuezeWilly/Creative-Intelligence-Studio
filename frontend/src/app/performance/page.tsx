"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/Badge";
import { ProductContextBar } from "@/components/ProductContextBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import {
  CreativeBrief,
  CreativePerformance,
  CreativePerformanceSummary,
  Product,
  Workspace,
} from "@/lib/types";

const SAMPLE_CSV = `brief_title,channel,spend,impressions,clicks,conversions,roas,hook_rate,hold_rate,notes
Why Your Sleep Gummy Leaves You Groggy,meta_ads,950,42000,1180,52,2.85,36.4,16.2,Strong 3s thumbstop`;

export default function PerformancePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("product_id") || ""
  );
  const [briefs, setBriefs] = useState<CreativeBrief[]>([]);
  const [records, setRecords] = useState<CreativePerformance[]>([]);
  const [summary, setSummary] = useState<CreativePerformanceSummary | null>(null);

  // Manual entry
  const [briefId, setBriefId] = useState("");
  const [channel, setChannel] = useState("meta_ads");
  const [spend, setSpend] = useState("500");
  const [impressions, setImpressions] = useState("25000");
  const [clicks, setClicks] = useState("650");
  const [conversions, setConversions] = useState("28");
  const [roas, setRoas] = useState("2.4");
  const [hookRate, setHookRate] = useState("33.5");
  const [holdRate, setHoldRate] = useState("14.0");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // CSV import
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);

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
        const [b, r, s] = await Promise.all([
          api.listBriefs(active.id, targetId || undefined),
          api.listPerformance(active.id),
          api.summarizePerformance(active.id),
        ]);
        setBriefs(b);
        setRecords(r);
        setSummary(s);
        if (b.length > 0 && !briefId) {
          setBriefId(b[0].id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load performance records");
    } finally {
      setLoading(false);
    }
  }, [briefId, selectedProductId]);

  useEffect(() => {
    load();
  }, [load]);

  const briefMap = useMemo(() => {
    const map = new Map<string, CreativeBrief>();
    for (const b of briefs) map.set(b.id, b);
    return map;
  }, [briefs]);

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetBriefId = briefId || briefs[0]?.id;
    if (!workspace || !targetBriefId) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.createPerformance({
        workspace_id: workspace.id,
        brief_id: targetBriefId,
        channel,
        spend: Number(spend) || 0,
        impressions: Number(impressions) || 0,
        clicks: Number(clicks) || 0,
        conversions: Number(conversions) || 0,
        roas: roas ? Number(roas) : undefined,
        hook_rate: hookRate ? Number(hookRate) : undefined,
        hold_rate: holdRate ? Number(holdRate) : undefined,
        notes: notes.trim() || undefined,
      });
      setNotes("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save performance record");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !csvText.trim()) return;
    setImporting(true);
    setError(null);
    try {
      await api.importPerformanceCsv(workspace.id, csvText);
      setCsvText("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import CSV");
    } finally {
      setImporting(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  if (loading) return <LoadingState label="Loading creative performance..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const feedbackQuery = summary?.learnings?.length
    ? encodeURIComponent(summary.learnings.join(" "))
    : "";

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
        activeStep="performance"
      />

      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e2dc] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
            Creative Feedback
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Performance Comparison & Learnings
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            Enter metrics manually or upload a CSV to compare creative formats and feed results into your next round of opportunities.
          </p>
        </div>
        <Link
          href={
            selectedProductId
              ? `/opportunities?product_id=${selectedProductId}${feedbackQuery ? `&feedback=${feedbackQuery}` : ""}`
              : feedbackQuery
              ? `/opportunities?feedback=${feedbackQuery}`
              : "/opportunities"
          }
          className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528]"
        >
          Use Learnings for Next Round →
        </Link>
      </header>

      {/* Format Comparison & Learnings */}
      {summary ? (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#e5e2dc] bg-white p-4">
              <p className="text-xs text-[#525866]">Total Spend</p>
              <p className="mt-1 text-2xl font-semibold text-[#141619]">
                ${summary.total_spend.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[#e5e2dc] bg-white p-4">
              <p className="text-xs text-[#525866]">Total Conversions</p>
              <p className="mt-1 text-2xl font-semibold text-[#141619]">
                {summary.total_conversions}
              </p>
            </div>
            <div className="rounded-xl border border-[#e5e2dc] bg-white p-4">
              <p className="text-xs text-[#525866]">Overall Avg ROAS</p>
              <p className="mt-1 text-2xl font-semibold text-[#1b4332]">
                {summary.overall_roas != null ? `${summary.overall_roas.toFixed(2)}x` : "—"}
              </p>
            </div>
          </div>

          {summary.learnings.length > 0 ? (
            <div className="rounded-xl border border-[#c8e0d2] bg-[#eaf4ee]/40 p-4 text-xs space-y-1.5">
              <p className="font-semibold uppercase tracking-wider text-[#1b4332]">
                Synthesized Creative Learnings
              </p>
              <ul className="space-y-1 text-[#141619]">
                {summary.learnings.map((l, idx) => (
                  <li key={idx}>• {l}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary.by_format.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[#e5e2dc] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e5e2dc] bg-[#faf9f6] uppercase tracking-wider text-[#525866]">
                  <tr>
                    <th className="px-4 py-3">Creative Format</th>
                    <th className="px-4 py-3">Tests</th>
                    <th className="px-4 py-3">Spend</th>
                    <th className="px-4 py-3">CTR</th>
                    <th className="px-4 py-3">Avg Hook Rate</th>
                    <th className="px-4 py-3">Avg Hold Rate</th>
                    <th className="px-4 py-3">Avg ROAS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e2dc]">
                  {summary.by_format.map((row) => (
                    <tr key={row.creative_format} className="hover:bg-[#faf9f6]">
                      <td className="px-4 py-3 font-medium text-[#141619]">
                        <div className="flex items-center gap-2">
                          <span>{row.creative_format.replaceAll("_", " ")}</span>
                          {summary.top_format === row.creative_format ? (
                            <Badge variant="accent">Top</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">{row.records}</td>
                      <td className="px-4 py-3">${row.total_spend.toFixed(2)}</td>
                      <td className="px-4 py-3">{row.ctr.toFixed(2)}%</td>
                      <td className="px-4 py-3">
                        {row.avg_hook_rate != null ? `${row.avg_hook_rate}%` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.avg_hold_rate != null ? `${row.avg_hold_rate}%` : "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1b4332]">
                        {row.avg_roas != null ? `${row.avg_roas.toFixed(2)}x` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Manual Entry & CSV Upload */}
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#141619]">Manual Performance Entry</h2>
          <form onSubmit={handleManualSubmit} className="grid min-w-0 grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-[#525866]">Creative Brief</label>
              <select
                value={briefId}
                onChange={(e) => setBriefId(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              >
                {briefs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.creative_format.replaceAll("_", " ")})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              >
                <option value="meta_ads">Meta Ads</option>
                <option value="tiktok_ads">TikTok Ads</option>
                <option value="youtube_ads">YouTube Ads</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Spend ($)</label>
              <input
                type="number"
                step="0.01"
                value={spend}
                onChange={(e) => setSpend(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Impressions</label>
              <input
                type="number"
                value={impressions}
                onChange={(e) => setImpressions(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Clicks</label>
              <input
                type="number"
                value={clicks}
                onChange={(e) => setClicks(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Conversions</label>
              <input
                type="number"
                value={conversions}
                onChange={(e) => setConversions(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">ROAS (x)</label>
              <input
                type="number"
                step="0.01"
                value={roas}
                onChange={(e) => setRoas(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Hook Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={hookRate}
                onChange={(e) => setHookRate(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Hold Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={holdRate}
                onChange={(e) => setHoldRate(e.target.value)}
                className="mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-[#525866]">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key observation from this creative test"
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div className="col-span-2">
              <button
                type="submit"
                disabled={submitting || briefs.length === 0}
                className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save Performance Record"}
              </button>
            </div>
          </form>
        </section>

        <section className="min-w-0 rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="min-w-0 text-base font-semibold text-[#141619]">CSV Performance Upload</h2>
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-xs font-medium text-[#1b4332] hover:underline"
            >
              Load Sample CSV
            </button>
          </div>
          <p className="min-w-0 break-words text-xs text-[#525866]">
            Upload a `.csv` file or paste CSV rows with columns:{" "}
            <code className="break-all">brief_title,channel,spend,impressions,clicks,conversions,roas,hook_rate,hold_rate,notes</code>
          </p>
          <form onSubmit={handleCsvImport} className="min-w-0 space-y-3">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileSelect}
              className="block min-w-0 max-w-full text-xs text-[#525866] file:mr-3 file:rounded-lg file:border file:border-[#e5e2dc] file:bg-[#faf9f6] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#141619]"
            />
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={SAMPLE_CSV}
              className="block min-w-0 max-w-full w-full rounded-lg border border-[#e5e2dc] px-3 py-2 font-mono text-xs"
            />
            <button
              type="submit"
              disabled={importing || !csvText.trim() || briefs.length === 0}
              className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
            >
              {importing ? "Importing CSV..." : "Import CSV Performance"}
            </button>
          </form>
        </section>
      </div>

      {/* Individual Records Table */}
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
                <th className="px-4 py-3">Brief</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Spend</th>
                <th className="px-4 py-3">Impressions</th>
                <th className="px-4 py-3">Clicks</th>
                <th className="px-4 py-3">Conv.</th>
                <th className="px-4 py-3">Hook Rate</th>
                <th className="px-4 py-3">Hold Rate</th>
                <th className="px-4 py-3">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e2dc]">
              {records.map((row) => {
                const brief = briefMap.get(row.brief_id);
                return (
                  <tr key={row.id} className="hover:bg-[#faf9f6]">
                    <td className="px-4 py-3 font-medium text-[#141619]">
                      {brief?.title || row.brief_id.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 text-[#525866]">
                      {brief ? brief.creative_format.replaceAll("_", " ") : "—"}
                    </td>
                    <td className="px-4 py-3">{row.channel}</td>
                    <td className="px-4 py-3">${row.spend.toFixed(2)}</td>
                    <td className="px-4 py-3">{row.impressions.toLocaleString()}</td>
                    <td className="px-4 py-3">{row.clicks.toLocaleString()}</td>
                    <td className="px-4 py-3">{row.conversions}</td>
                    <td className="px-4 py-3">
                      {row.hook_rate != null ? `${row.hook_rate}%` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {row.hold_rate != null ? `${row.hold_rate}%` : "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1b4332]">
                      {row.roas != null ? `${row.roas.toFixed(2)}x` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
