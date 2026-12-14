"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { CreativeBrief, Product, Workspace } from "@/lib/types";

export default function StudioPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [briefs, setBriefs] = useState<CreativeBrief[]>([]);

  const [title, setTitle] = useState("");
  const [creativeFormat, setCreativeFormat] = useState("myth_busting");
  const [hook, setHook] = useState("");
  const [script, setScript] = useState("");
  const [cta, setCta] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0] || null;
      setWorkspace(active);
      if (active) {
        const [p, b] = await Promise.all([api.listProducts(active.id), api.listBriefs(active.id)]);
        setProducts(p);
        setBriefs(b);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load creative studio");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateBrief(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !products[0] || !title.trim() || !script.trim()) return;
    setSubmitting(true);
    try {
      await api.createBrief({
        workspace_id: workspace.id,
        product_id: products[0].id,
        title: title.trim(),
        creative_format: creativeFormat,
        target_platform: "meta_video",
        hooks: hook.trim() ? [hook.trim()] : [],
        script: script.trim(),
        cta: cta.trim() || undefined,
      });
      setTitle("");
      setHook("");
      setScript("");
      setCta("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create creative brief");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading Creative Studio..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="border-b border-[#e5e2dc] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
          Creative Production Studio
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Briefs, Scripts & Claim Checks</h1>
        <p className="mt-1 text-sm text-[#525866]">
          AI proposes, deterministic validation checks against prohibited supplement claims, and humans approve.
        </p>
      </header>

      {briefs.length === 0 ? (
        <EmptyState
          title="No creative briefs yet"
          description="Create your first production-ready brief below."
        />
      ) : (
        <div className="space-y-5">
          {briefs.map((brief) => (
            <article key={brief.id} className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#141619]">{brief.title}</h2>
                  <p className="text-xs text-[#525866]">
                    {brief.target_platform} · {brief.creative_format.replaceAll("_", " ")}
                  </p>
                </div>
                <Badge variant={brief.compliance_flags.length > 0 ? "warning" : "accent"}>
                  {brief.compliance_flags.length > 0 ? "Compliance Flagged" : brief.status}
                </Badge>
              </div>

              {brief.compliance_flags.length > 0 ? (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="font-semibold">Deterministic Claim Review Required:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {brief.compliance_flags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {brief.hooks.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">Hooks</p>
                  <ul className="mt-1.5 space-y-1 text-sm text-[#141619]">
                    {brief.hooks.map((item) => (
                      <li key={item}>• “{item}”</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">Script</p>
                <pre className="mt-1.5 whitespace-pre-wrap rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4 font-sans text-xs leading-relaxed text-[#141619]">
                  {brief.script}
                </pre>
              </div>

              {brief.storyboard.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    Storyboard
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {brief.storyboard.map((scene, idx) => (
                      <div key={idx} className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3 text-xs">
                        <p className="font-semibold text-[#1b4332]">
                          Scene {scene.scene ?? idx + 1} ({scene.duration || "segment"})
                        </p>
                        <p className="mt-1 text-[#141619]">{scene.visual}</p>
                        {scene.overlay ? (
                          <p className="mt-1 text-[#525866]">Overlay: {scene.overlay}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {workspace && products[0] ? (
        <form onSubmit={handleCreateBrief} className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#141619]">Draft New Creative Brief</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief title"
              required
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
            <select
              value={creativeFormat}
              onChange={(e) => setCreativeFormat(e.target.value)}
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            >
              <option value="myth_busting">Myth-Busting</option>
              <option value="ugc_testimonial">UGC Testimonial</option>
              <option value="problem_solution">Problem-Solution</option>
              <option value="product_demonstration">Product Demonstration</option>
              <option value="founder_story">Founder Story</option>
            </select>
          </div>
          <input
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            placeholder="Opening hook (0-3s)"
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Full ad script (automatically checked against prohibited product claims)..."
            required
            rows={4}
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <input
            value={cta}
            onChange={(e) => setCta(e.target.value)}
            placeholder="Call to action (optional)"
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Validating & Saving..." : "Save Creative Brief"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
