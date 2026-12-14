"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { Badge } from "@/components/Badge";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";

function formatPrice(price?: number | null, currency = "USD") {
  if (price == null) return "Price not set";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(price);
  } catch {
    return `$${price.toFixed(2)}`;
  }
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "",
    price: "",
    short_description: "",
    description: "",
    image_url: "",
    product_url: "",
    ingredients: "",
    verified_info: "",
    approved_claims: "",
    prohibited_claims: "",
    target_audience: "",
    brand_voice: "",
    positioning: "",
  });

  const load = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getProduct(productId);
      setProduct(data);
      setActiveImage(data.image_url || data.images?.[0] || null);
      setForm({
        name: data.name,
        category: data.category || "",
        price: data.price != null ? String(data.price) : "",
        short_description: data.short_description || "",
        description: data.description,
        image_url: data.image_url || "",
        product_url: data.product_url || "",
        ingredients: data.ingredients.join("\n"),
        verified_info: data.verified_info || "",
        approved_claims: data.approved_claims.join("\n"),
        prohibited_claims: data.prohibited_claims.join("\n"),
        target_audience: data.target_audience || "",
        brand_voice: data.brand_voice || "",
        positioning: data.positioning || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load product details");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSaving(true);
    try {
      const parsedPrice = form.price.trim() ? Number(form.price) : null;
      const updated = await api.updateProduct(product.id, {
        name: form.name.trim(),
        category: form.category.trim() || null,
        price: parsedPrice !== null && Number.isFinite(parsedPrice) ? parsedPrice : null,
        short_description: form.short_description.trim() || null,
        description: form.description.trim(),
        image_url: form.image_url.trim() || null,
        images: form.image_url.trim()
          ? Array.from(new Set([form.image_url.trim(), ...(product.images || [])]))
          : product.images,
        product_url: form.product_url.trim() || null,
        ingredients: form.ingredients.split("\n").map((s) => s.trim()).filter(Boolean),
        verified_info: form.verified_info.trim() || null,
        approved_claims: form.approved_claims.split("\n").map((s) => s.trim()).filter(Boolean),
        prohibited_claims: form.prohibited_claims.split("\n").map((s) => s.trim()).filter(Boolean),
        target_audience: form.target_audience.trim() || null,
        brand_voice: form.brand_voice.trim() || null,
        positioning: form.positioning.trim() || null,
      });
      setProduct(updated);
      setActiveImage(updated.image_url || updated.images?.[0] || null);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading product details..." />;
  if (error || !product) {
    return <ErrorState message={error || "Product not found"} onRetry={load} />;
  }

  const gallery = Array.from(
    new Set([product.image_url, ...(product.images || [])].filter((u): u is string => Boolean(u)))
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e2dc] pb-4">
        <Link
          href="/products"
          className="inline-flex items-center rounded-lg border border-[#e5e2dc] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]"
        >
          ← Back to Products
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="rounded-lg border border-[#e5e2dc] bg-white px-3.5 py-2 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]"
          >
            {editing ? "Cancel Edit" : "Edit Product"}
          </button>
          <Link
            href={`/research?product_id=${product.id}`}
            className="rounded-lg border border-[#1b4332] px-3.5 py-2 text-xs font-medium text-[#1b4332] hover:bg-[#eaf4ee]"
          >
            Research Intelligence
          </Link>
          <Link
            href={`/opportunities?product_id=${product.id}`}
            className="rounded-lg border border-[#1b4332] px-3.5 py-2 text-xs font-medium text-[#1b4332] hover:bg-[#eaf4ee]"
          >
            Creative Opportunities
          </Link>
          <Link
            href={`/studio?product_id=${product.id}`}
            className="rounded-lg bg-[#1b4332] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#143528]"
          >
            Open Studio
          </Link>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#141619]">Edit Product Profile</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#525866]">Product Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Price (USD)</label>
              <input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Primary Image URL</label>
              <input
                type="url"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Website / Shopify URL</label>
              <input
                type="url"
                value={form.product_url}
                onChange={(e) => setForm({ ...form, product_url: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Short Description</label>
              <input
                type="text"
                value={form.short_description}
                onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#525866]">Full Description</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Ingredients (one per line)</label>
              <textarea
                rows={3}
                value={form.ingredients}
                onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Verified Product Information</label>
              <textarea
                rows={3}
                value={form.verified_info}
                onChange={(e) => setForm({ ...form, verified_info: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Approved Claims (one per line)</label>
              <textarea
                rows={3}
                value={form.approved_claims}
                onChange={(e) => setForm({ ...form, approved_claims: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Prohibited Claims (one per line)</label>
              <textarea
                rows={3}
                value={form.prohibited_claims}
                onChange={(e) => setForm({ ...form, prohibited_claims: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Target Audience</label>
              <input
                type="text"
                value={form.target_audience}
                onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525866]">Brand Voice</label>
              <input
                type="text"
                value={form.brand_voice}
                onChange={(e) => setForm({ ...form, brand_voice: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#525866]">Positioning</label>
              <input
                type="text"
                value={form.positioning}
                onChange={(e) => setForm({ ...form, positioning: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <div className="overflow-hidden rounded-xl border border-[#e5e2dc] bg-[#f3f1ec] aspect-4/3">
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={activeImage} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-[#525866]">
                No product image
              </div>
            )}
          </div>
          {gallery.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {gallery.map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border ${
                    activeImage === img ? "border-[#1b4332] ring-2 ring-[#1b4332]/20" : "border-[#e5e2dc]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt={product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-7 space-y-5 rounded-xl border border-[#e5e2dc] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                {product.category ? (
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
                    {product.category}
                  </span>
                ) : null}
                {product.is_demo ? <Badge variant="demo">Demo</Badge> : null}
              </div>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141619]">
                {product.name}
              </h1>
            </div>
            <p className="text-2xl font-semibold text-[#1b4332]">
              {formatPrice(product.price, product.currency)}
            </p>
          </div>

          {product.short_description ? (
            <p className="text-sm font-medium text-[#141619]">{product.short_description}</p>
          ) : null}

          <p className="text-sm leading-relaxed text-[#525866]">{product.description}</p>

          {product.product_url ? (
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Product URL:{" "}
              </span>
              <a
                href={product.product_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-[#1b4332] underline"
              >
                {product.product_url}
              </a>
            </div>
          ) : null}

          {product.verified_info ? (
            <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                Verified Product Information
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#141619]">{product.verified_info}</p>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                Approved Benefits & Claims
              </p>
              <ul className="mt-2 space-y-1 text-xs text-[#141619]">
                {product.approved_claims.length ? (
                  product.approved_claims.map((item) => <li key={item}>• {item}</li>)
                ) : (
                  <li className="text-[#525866]">None listed</li>
                )}
              </ul>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                Prohibited Claims
              </p>
              <ul className="mt-2 space-y-1 text-xs text-amber-950">
                {product.prohibited_claims.length ? (
                  product.prohibited_claims.map((item) => <li key={item}>• {item}</li>)
                ) : (
                  <li>None listed</li>
                )}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#e5e2dc] pt-4 text-xs text-[#525866] md:grid-cols-3">
            <div>
              <span className="font-semibold text-[#141619]">Target Audience: </span>
              {product.target_audience || "—"}
            </div>
            <div>
              <span className="font-semibold text-[#141619]">Brand Voice: </span>
              {product.brand_voice || "—"}
            </div>
            <div>
              <span className="font-semibold text-[#141619]">Positioning: </span>
              {product.positioning || "—"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
