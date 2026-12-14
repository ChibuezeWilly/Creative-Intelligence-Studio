"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { ProductContextBar } from "@/components/ProductContextBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import {
  CreativeBrief,
  CreativeOpportunity,
  CreativeVariation,
  Product,
  Workspace,
} from "@/lib/types";

export default function StudioPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [opportunities, setOpportunities] = useState<CreativeOpportunity[]>([]);
  const [briefs, setBriefs] = useState<CreativeBrief[]>([]);
  const [variationsByBrief, setVariationsByBrief] = useState<Record<string, CreativeVariation[]>>({});

  const [selectedProductId, setSelectedProductId] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("product_id") || ""
  );
  const [selectedOpportunityId, setSelectedOpportunityId] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("opportunity_id") || ""
  );
  const [creativeFormat, setCreativeFormat] = useState("myth_busting");
  const [targetPlatform, setTargetPlatform] = useState("meta_video");
  const [generationNotes, setGenerationNotes] = useState("");
  const [generating, setGenerating] = useState(false);

  // Inline editing state per brief
  const [editingBriefId, setEditingBriefId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    hooks: "",
    script: "",
    voiceover: "",
    on_screen_text: "",
    visual_direction: "",
    cta: "",
    storyboardJson: "[]",
  });
  const [busyBriefId, setBusyBriefId] = useState<string | null>(null);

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
        const [opps, b] = await Promise.all([
          api.listOpportunities(active.id, targetId || undefined),
          api.listBriefs(active.id, targetId || undefined),
        ]);
        setOpportunities(opps);
        setBriefs(b);

        const entries = await Promise.all(
          b.map(async (brief) => [brief.id, await api.listVariations(brief.id)] as const)
        );
        setVariationsByBrief(Object.fromEntries(entries));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load creative studio");
    } finally {
      setLoading(false);
    }
  }, [selectedProductId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleGenerateBrief(e: React.FormEvent) {
    e.preventDefault();
    const opp = opportunities.find((o) => o.id === selectedOpportunityId);
    const productId = opp?.product_id || selectedProductId || products[0]?.id;
    if (!workspace || !productId) return;
    setGenerating(true);
    setError(null);
    try {
      await api.generateBrief({
        workspace_id: workspace.id,
        product_id: productId,
        opportunity_id: opp?.id,
        creative_format: opp?.creative_format || creativeFormat,
        target_platform: targetPlatform,
        notes: generationNotes.trim() || undefined,
      });
      setGenerationNotes("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate creative brief");
    } finally {
      setGenerating(false);
    }
  }

  function startEdit(brief: CreativeBrief) {
    setEditingBriefId(brief.id);
    setEditForm({
      title: brief.title,
      hooks: (brief.hooks || []).join("\n"),
      script: brief.script,
      voiceover: brief.voiceover || "",
      on_screen_text: (brief.on_screen_text || []).join("\n"),
      visual_direction: brief.visual_direction || "",
      cta: brief.cta || "",
      storyboardJson: JSON.stringify(brief.storyboard || [], null, 2),
    });
  }

  async function handleSaveEdit(briefId: string) {
    setBusyBriefId(briefId);
    try {
      let parsedStoryboard = [];
      try {
        parsedStoryboard = JSON.parse(editForm.storyboardJson);
      } catch {
        parsedStoryboard = [];
      }
      await api.updateBrief(briefId, {
        title: editForm.title.trim(),
        hooks: editForm.hooks.split("\n").map((s) => s.trim()).filter(Boolean),
        script: editForm.script,
        voiceover: editForm.voiceover || null,
        on_screen_text: editForm.on_screen_text.split("\n").map((s) => s.trim()).filter(Boolean),
        visual_direction: editForm.visual_direction || null,
        cta: editForm.cta.trim() || null,
        storyboard: Array.isArray(parsedStoryboard) ? parsedStoryboard : [],
      });
      setEditingBriefId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save brief");
    } finally {
      setBusyBriefId(null);
    }
  }

  async function handleRegenerate(briefId: string) {
    setBusyBriefId(briefId);
    try {
      await api.regenerateBrief(briefId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to regenerate brief");
    } finally {
      setBusyBriefId(null);
    }
  }

  async function handleApprove(briefId: string) {
    setBusyBriefId(briefId);
    try {
      await api.approveBrief(briefId, "Creative Lead", "Approved in Creative Production Studio");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve brief");
    } finally {
      setBusyBriefId(null);
    }
  }

  if (loading) return <LoadingState label="Loading Creative Studio..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  function handleSelectProduct(pid: string) {
    setSelectedProductId(pid);
    setSelectedOpportunityId("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("product_id", pid);
      url.searchParams.delete("opportunity_id");
      window.history.replaceState({}, "", url.toString());
    }
  }

  return (
    <div className="space-y-8">
      <ProductContextBar
        products={products}
        selectedProductId={selectedProductId}
        onSelectProduct={handleSelectProduct}
        activeStep="studio"
      />

      <header className="border-b border-[#e5e2dc] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
          Creative Production Studio
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Hooks, Scripts, Storyboards & Variations
        </h1>
        <p className="mt-1 text-sm text-[#525866]">
          Select an opportunity to generate hooks, full ad scripts, scene-by-scene storyboards, voiceover, on-screen text, visual direction, CTAs, and variations. Edit, regenerate, save, and approve.
        </p>
      </header>

      {/* Generate from Opportunity */}
      <section className="rounded-xl border border-[#c8e0d2] bg-[#eaf4ee]/40 p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#141619]">
          Generate Production Brief from Opportunity
        </h2>
        <form onSubmit={handleGenerateBrief} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#525866]">
              Creative Opportunity (optional)
            </label>
            <select
              value={selectedOpportunityId}
              onChange={(e) => setSelectedOpportunityId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
            >
              <option value="">-- Generate directly from product --</option>
              {opportunities.map((opp) => (
                <option key={opp.id} value={opp.id}>
                  #{opp.priority_rank} [{opp.creative_format.replaceAll("_", " ")}] {opp.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525866]">Platform</label>
            <select
              value={targetPlatform}
              onChange={(e) => setTargetPlatform(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
            >
              <option value="meta_video">Meta Video (9:16)</option>
              <option value="tiktok">TikTok</option>
              <option value="youtube_shorts">YouTube Shorts</option>
              <option value="youtube_vsl">YouTube Long-Form VSL</option>
            </select>
          </div>

          {!selectedOpportunityId ? (
            <>
              <div>
                <label className="block text-xs font-medium text-[#525866]">Product</label>
                <select
                  value={selectedProductId || products[0]?.id || ""}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525866]">Creative Format</label>
                <select
                  value={creativeFormat}
                  onChange={(e) => setCreativeFormat(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                >
                  <option value="ugc_testimonial">UGC Testimonial</option>
                  <option value="mini_drama">Mini-Drama</option>
                  <option value="animated_storytelling">Animated Storytelling</option>
                  <option value="educational_explainer">Educational Explainer</option>
                  <option value="problem_solution">Problem-Solution</option>
                  <option value="product_demonstration">Product Demonstration</option>
                  <option value="myth_busting">Myth-Busting</option>
                  <option value="expert_led">Expert-Led Explanation</option>
                  <option value="founder_story">Founder Story</option>
                  <option value="long_form_vsl">Long-Form VSL</option>
                </select>
              </div>
            </>
          ) : null}

          <div className={selectedOpportunityId ? "md:col-span-3" : "md:col-span-1"}>
            <label className="block text-xs font-medium text-[#525866]">Director Notes</label>
            <input
              type="text"
              value={generationNotes}
              onChange={(e) => setGenerationNotes(e.target.value)}
              placeholder="e.g., emphasize morning energy, keep under 30s"
              className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={generating || products.length === 0}
              className="rounded-lg bg-[#1b4332] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
            >
              {generating
                ? "Generating Script, Storyboard & Variations..."
                : "Generate Full Brief & Storyboard"}
            </button>
          </div>
        </form>
      </section>

      {briefs.length === 0 ? (
        <EmptyState
          title="No creative briefs yet"
          description="Select an opportunity above and generate your first production-ready brief."
        />
      ) : (
        <div className="space-y-6">
          {briefs.map((brief) => {
            const isEditing = editingBriefId === brief.id;
            const isBusy = busyBriefId === brief.id;
            const variations = variationsByBrief[brief.id] || [];

            return (
              <article
                key={brief.id}
                className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#141619]">{brief.title}</h2>
                    <p className="text-xs text-[#525866]">
                      {brief.target_platform} · {brief.creative_format.replaceAll("_", " ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={brief.compliance_flags.length > 0 ? "warning" : "accent"}>
                      {brief.compliance_flags.length > 0 ? "Compliance Flagged" : brief.status}
                    </Badge>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => (isEditing ? setEditingBriefId(null) : startEdit(brief))}
                      className="rounded-lg border border-[#e5e2dc] px-3 py-1.5 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]"
                    >
                      {isEditing ? "Cancel" : "Edit"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRegenerate(brief.id)}
                      className="rounded-lg border border-[#e5e2dc] px-3 py-1.5 text-xs font-medium text-[#141619] hover:bg-[#faf9f6] disabled:opacity-50"
                    >
                      Regenerate
                    </button>
                    {brief.status !== "approved" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(brief.id)}
                        className="rounded-lg bg-[#1b4332] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
                      >
                        Approve Brief
                      </button>
                    ) : null}
                  </div>
                </div>

                {brief.compliance_flags.length > 0 ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                    <p className="font-semibold">Prohibited Claim Notice:</p>
                    <ul className="mt-1 list-disc pl-4">
                      {brief.compliance_flags.map((flag) => (
                        <li key={flag}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {isEditing ? (
                  <div className="space-y-4 rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-[#525866]">Title</label>
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#525866]">CTA</label>
                        <input
                          type="text"
                          value={editForm.cta}
                          onChange={(e) => setEditForm({ ...editForm, cta: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#525866]">
                          Hooks (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={editForm.hooks}
                          onChange={(e) => setEditForm({ ...editForm, hooks: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#525866]">
                          On-Screen Text (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={editForm.on_screen_text}
                          onChange={(e) =>
                            setEditForm({ ...editForm, on_screen_text: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-[#525866]">Full Ad Script</label>
                        <textarea
                          rows={5}
                          value={editForm.script}
                          onChange={(e) => setEditForm({ ...editForm, script: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#525866]">Voiceover</label>
                        <textarea
                          rows={3}
                          value={editForm.voiceover}
                          onChange={(e) => setEditForm({ ...editForm, voiceover: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#525866]">
                          Visual Direction
                        </label>
                        <textarea
                          rows={3}
                          value={editForm.visual_direction}
                          onChange={(e) =>
                            setEditForm({ ...editForm, visual_direction: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-[#525866]">
                          Storyboard JSON
                        </label>
                        <textarea
                          rows={5}
                          value={editForm.storyboardJson}
                          onChange={(e) =>
                            setEditForm({ ...editForm, storyboardJson: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#e5e2dc] bg-white px-3 py-2 font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveEdit(brief.id)}
                        className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528]"
                      >
                        Save Brief
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                          Hooks ({brief.hooks.length})
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs text-[#141619]">
                          {brief.hooks.map((h, i) => (
                            <li key={i}>• “{h}”</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4 space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                          On-Screen Text & CTA
                        </p>
                        <ul className="space-y-1 text-xs text-[#141619]">
                          {brief.on_screen_text.map((t, i) => (
                            <li key={i}>• {t}</li>
                          ))}
                        </ul>
                        {brief.cta ? (
                          <p className="pt-1 text-xs font-semibold text-[#1b4332]">
                            CTA: {brief.cta}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                          Full Ad Script
                        </p>
                        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#141619]">
                          {brief.script}
                        </p>
                      </div>
                      <div className="space-y-3">
                        {brief.voiceover ? (
                          <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                              Voiceover
                            </p>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#141619]">
                              {brief.voiceover}
                            </p>
                          </div>
                        ) : null}
                        {brief.visual_direction ? (
                          <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                              Visual Direction
                            </p>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#141619]">
                              {brief.visual_direction}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {brief.storyboard?.length ? (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                          Scene-by-Scene Storyboard
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          {brief.storyboard.map((scene, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3 text-xs space-y-1.5"
                            >
                              <div className="flex items-center justify-between font-semibold text-[#1b4332]">
                                <span>Scene {scene.scene ?? idx + 1}</span>
                                <span>{scene.duration || ""}</span>
                              </div>
                              <p className="text-[#141619]">{scene.visual}</p>
                              {scene.overlay ? (
                                <p className="text-[11px] font-medium text-[#525866]">
                                  Overlay: “{scene.overlay}”
                                </p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {variations.length > 0 ? (
                      <div className="space-y-2 border-t border-[#e5e2dc] pt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                          Alternative Creative Variations ({variations.length})
                        </p>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {variations.map((v) => (
                            <div
                              key={v.id}
                              className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4 text-xs space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-[#141619]">{v.label}</span>
                                <Badge>{v.status}</Badge>
                              </div>
                              <p className="font-medium text-[#1b4332]">Hook: “{v.hook}”</p>
                              <p className="text-[#525866]">{v.script}</p>
                              {v.cta ? (
                                <p className="text-[11px] font-medium text-[#141619]">
                                  CTA: {v.cta}
                                </p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
