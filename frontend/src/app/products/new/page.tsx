"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { Workspace } from "@/lib/types";

type ProductForm = {
  name: string;
  category: string;
  price: string;
  imageUrl: string;
  productUrl: string;
  shortDescription: string;
  description: string;
  ingredients: string;
  verifiedInfo: string;
  approvedClaims: string;
  prohibitedClaims: string;
  targetAudience: string;
  brandVoice: string;
  positioning: string;
};

const emptyForm: ProductForm = {
  name: "",
  category: "",
  price: "",
  imageUrl: "",
  productUrl: "",
  shortDescription: "",
  description: "",
  ingredients: "",
  verifiedInfo: "",
  approvedClaims: "",
  prohibitedClaims: "",
  targetAudience: "",
  brandVoice: "",
  positioning: "",
};

const inputClass = "mt-1 min-w-0 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm";
const labelClass = "block text-xs font-medium text-[#525866]";

function lines(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

export default function NewProductPage() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      setWorkspace(workspaces[0] || null);
      if (!workspaces.length) setError("Create a workspace in Settings before adding a product.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  function update<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    setError(null);
    setSubmitting(true);
    try {
      const parsedPrice = form.price.trim() ? Number(form.price) : undefined;
      const image = form.imageUrl.trim();
      await api.createProduct({
        workspace_id: workspace.id,
        name: form.name.trim(),
        category: form.category.trim() || undefined,
        price: parsedPrice != null && Number.isFinite(parsedPrice) ? parsedPrice : undefined,
        currency: "USD",
        short_description: form.shortDescription.trim() || undefined,
        description: form.description.trim(),
        image_url: image || undefined,
        images: image ? [image] : [],
        product_url: form.productUrl.trim() || undefined,
        ingredients: lines(form.ingredients),
        verified_info: form.verifiedInfo.trim() || undefined,
        approved_claims: lines(form.approvedClaims),
        prohibited_claims: lines(form.prohibitedClaims),
        target_audience: form.targetAudience.trim() || undefined,
        brand_voice: form.brandVoice.trim() || undefined,
        positioning: form.positioning.trim() || undefined,
      });
      router.push("/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Preparing product profile..." />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e2dc] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">Product Workspace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Add New Product</h1>
          <p className="mt-1 text-sm text-[#525866]">
            Create a product profile with verified details, claims, audience, and brand voice.
          </p>
        </div>
        <Link
          href="/products"
          className="rounded-lg border border-[#e5e2dc] bg-white px-4 py-2 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]"
        >
          Back to Products
        </Link>
      </header>

      {error ? (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleCreate} className="grid min-w-0 grid-cols-1 gap-4 rounded-xl border border-[#e5e2dc] bg-white p-5 sm:grid-cols-2 sm:p-6">
        <div>
          <label className={labelClass}>Product Name *</label>
          <input required value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g., Electrolyte Daily Mix" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Category</label>
          <input value={form.category} onChange={(e) => update("category", e.target.value)} placeholder="e.g., Hydration Supplement" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Price (USD)</label>
          <input type="number" step="0.01" min="0" value={form.price} onChange={(e) => update("price", e.target.value)} placeholder="38.00" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Product Image URL</label>
          <input type="url" value={form.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} placeholder="https://..." className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Website or Shopify Product URL</label>
          <input type="url" value={form.productUrl} onChange={(e) => update("productUrl", e.target.value)} placeholder="https://yourstore.com/products/..." className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Short Description</label>
          <input value={form.shortDescription} onChange={(e) => update("shortDescription", e.target.value)} placeholder="One-line summary for product cards" className={inputClass} />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Full Description *</label>
          <textarea required rows={3} value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Core formulation, how it works, and primary consumer use case." className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Ingredients (one per line)</label>
          <textarea rows={3} value={form.ingredients} onChange={(e) => update("ingredients", e.target.value)} placeholder={"Magnesium Bisglycinate (200 mg)\nL-Theanine (200 mg)"} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Verified Product Information</label>
          <textarea rows={3} value={form.verifiedInfo} onChange={(e) => update("verifiedInfo", e.target.value)} placeholder="Certifications, serving size, testing, manufacturing facts..." className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Approved Benefits & Claims (one per line)</label>
          <textarea rows={3} value={form.approvedClaims} onChange={(e) => update("approvedClaims", e.target.value)} placeholder="Supports a consistent daily routine" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Prohibited Claims (one per line)</label>
          <textarea rows={3} value={form.prohibitedClaims} onChange={(e) => update("prohibitedClaims", e.target.value)} placeholder="Claims the product must not make" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Target Audience</label>
          <input value={form.targetAudience} onChange={(e) => update("targetAudience", e.target.value)} placeholder="e.g., High-output professionals aged 28-48" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Brand Voice</label>
          <input value={form.brandVoice} onChange={(e) => update("brandVoice", e.target.value)} placeholder="e.g., Calm, evidence-minded, practical" className={inputClass} />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Positioning</label>
          <input value={form.positioning} onChange={(e) => update("positioning", e.target.value)} placeholder="Core differentiation vs alternatives" className={inputClass} />
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={submitting || !workspace}
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Product Profile"}
          </button>
          <Link href="/products" className="rounded-lg border border-[#e5e2dc] px-4 py-2 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
