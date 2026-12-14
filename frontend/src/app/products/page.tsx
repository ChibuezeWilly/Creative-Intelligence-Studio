"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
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

export default function ProductsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const workspaces = await api.listWorkspaces();
      const active = workspaces[0] || null;
      setProducts(active ? await api.listProducts(active.id) : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading product catalog..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e2dc] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
            Product Workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Products & Catalog</h1>
          <p className="mt-1 text-sm text-[#525866]">
            Select a product to view its verified profile, claims, audience, research, and creative briefs.
          </p>
        </div>
        <Link
          href="/products/new"
          className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528]"
        >
          Add New Product
        </Link>
      </header>

      {products.length === 0 ? (
        <EmptyState
          title="No products configured"
          description="Add your first product profile to get started with research and creative briefs."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const cover = product.image_url || product.images?.[0];
            const summary =
              product.short_description ||
              (product.description.length > 130
                ? `${product.description.slice(0, 127)}...`
                : product.description);

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#e5e2dc] bg-white shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="relative h-52 w-full overflow-hidden bg-[#f3f1ec]">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-medium text-[#525866]">
                      No product image
                    </div>
                  )}
                  {product.is_demo ? (
                    <div className="absolute right-3 top-3">
                      <Badge variant="demo">Demo</Badge>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {product.category ? (
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1b4332]">
                          {product.category}
                        </p>
                      ) : null}
                      <h2 className="mt-0.5 break-words text-base font-semibold text-[#141619]">
                        {product.name}
                      </h2>
                    </div>
                    <span className="shrink-0 text-base font-semibold text-[#141619]">
                      {formatPrice(product.price, product.currency)}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#525866]">{summary}</p>

                  <div className="mt-auto flex items-center justify-between pt-5">
                    <Link
                      href={`/products/${product.id}`}
                      className="inline-flex items-center rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143528]"
                    >
                      View Product
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
