"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { Product, Workspace } from "@/lib/types";

export default function ProductsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [approvedClaims, setApprovedClaims] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0] || null;
      setWorkspace(active);
      if (active) {
        setProducts(await api.listProducts(active.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !name.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      await api.createProduct({
        workspace_id: workspace.id,
        name: name.trim(),
        category: category.trim() || undefined,
        description: description.trim(),
        approved_claims: approvedClaims
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      });
      setName("");
      setCategory("");
      setDescription("");
      setApprovedClaims("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading product intelligence..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="border-b border-[#e5e2dc] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
          Product Intelligence
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Products & Approved Claims</h1>
        <p className="mt-1 text-sm text-[#525866]">
          Verified product facts, ingredients, brand voice, and claim guardrails used during creative validation.
        </p>
      </header>

      {products.length === 0 ? (
        <EmptyState
          title="No products configured"
          description="Add your first product below so research insights and creative briefs stay grounded in approved claims."
        />
      ) : (
        <div className="space-y-4">
          {products.map((product) => (
            <article key={product.id} className="rounded-xl border border-[#e5e2dc] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#141619]">{product.name}</h2>
                    {product.is_demo ? <Badge variant="demo">Demo</Badge> : null}
                  </div>
                  {product.category ? (
                    <p className="text-xs text-[#525866]">{product.category}</p>
                  ) : null}
                </div>
                {product.product_url ? (
                  <span className="text-xs text-[#525866]">{product.product_url}</span>
                ) : null}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#141619]">{product.description}</p>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    Ingredients
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-[#141619]">
                    {product.ingredients.length ? (
                      product.ingredients.map((item) => <li key={item}>• {item}</li>)
                    ) : (
                      <li className="text-[#525866]">None listed</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-lg border border-[#c8e0d2] bg-[#eaf4ee]/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
                    Approved Claims
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-[#141619]">
                    {product.approved_claims.length ? (
                      product.approved_claims.map((item) => <li key={item}>✓ {item}</li>)
                    ) : (
                      <li className="text-[#525866]">None listed</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                    Prohibited Claims
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-amber-950">
                    {product.prohibited_claims.length ? (
                      product.prohibited_claims.map((item) => <li key={item}>✕ {item}</li>)
                    ) : (
                      <li className="text-[#525866]">None listed</li>
                    )}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {workspace ? (
        <form onSubmit={handleCreate} className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#141619]">Add Product Profile</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product name"
              required
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (e.g. Sleep Supplement)"
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Verified product description..."
            required
            rows={3}
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <textarea
            value={approvedClaims}
            onChange={(e) => setApprovedClaims(e.target.value)}
            placeholder="Approved claims (one per line)"
            rows={2}
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Product Profile"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
