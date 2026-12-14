"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Product } from "@/lib/types";

export function BackButton({
  fallbackHref = "/products",
  label = "Back",
}: {
  fallbackHref?: string;
  label?: string;
}) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e2dc] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:bg-[#faf9f6]"
    >
      <span aria-hidden="true">←</span>
      <span>{label}</span>
    </button>
  );
}

function formatPrice(price?: number | null, currency = "USD") {
  if (price == null) return null;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(price);
  } catch {
    return `$${price.toFixed(2)}`;
  }
}

export function ProductContextBar({
  products,
  selectedProductId,
  onSelectProduct,
  activeStep,
}: {
  products: Product[];
  selectedProductId: string;
  onSelectProduct: (productId: string) => void;
  activeStep: "research" | "opportunities" | "studio" | "performance";
}) {
  const activeProduct =
    products.find((p) => p.id === selectedProductId) || products[0] || null;
  const pid = activeProduct?.id || "";
  const cover = activeProduct?.image_url || activeProduct?.images?.[0];
  const briefSummary =
    activeProduct?.short_description ||
    (activeProduct?.description
      ? activeProduct.description.length > 140
        ? `${activeProduct.description.slice(0, 137)}...`
        : activeProduct.description
      : "");
  const formattedPrice = formatPrice(activeProduct?.price, activeProduct?.currency);

  const steps = [
    {
      id: "product",
      label: "1. Product",
      href: pid ? `/products/${pid}` : "/products",
    },
    {
      id: "research",
      label: "2. Research Intelligence",
      href: pid ? `/research?product_id=${pid}` : "/research",
    },
    {
      id: "opportunities",
      label: "3. Creative Opportunities",
      href: pid ? `/opportunities?product_id=${pid}` : "/opportunities",
    },
    {
      id: "studio",
      label: "4. Creative Studio",
      href: pid ? `/studio?product_id=${pid}` : "/studio",
    },
    {
      id: "performance",
      label: "5. Performance",
      href: pid ? `/performance?product_id=${pid}` : "/performance",
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackButton fallbackHref={pid ? `/products/${pid}` : "/products"} />
        {products.length > 0 ? (
          <div className="flex items-center gap-2">
            <label htmlFor="product-switcher" className="text-xs font-medium text-[#525866]">
              Active Product:
            </label>
            <select
              id="product-switcher"
              value={pid}
              onChange={(e) => onSelectProduct(e.target.value)}
              className="rounded-lg border border-[#e5e2dc] bg-white px-3 py-1.5 text-xs font-medium text-[#141619]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {activeProduct ? (
        <div className="rounded-xl border border-[#e5e2dc] bg-white p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cover}
                  alt={activeProduct.name}
                  className="h-14 w-14 shrink-0 rounded-lg border border-[#e5e2dc] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#e5e2dc] bg-[#f3f1ec] text-[10px] text-[#525866]">
                  No image
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/products/${activeProduct.id}`}
                    className="text-sm font-semibold text-[#141619] hover:text-[#1b4332] hover:underline"
                  >
                    {activeProduct.name}
                  </Link>
                  {activeProduct.category ? (
                    <span className="rounded-full bg-[#faf9f6] border border-[#e5e2dc] px-2 py-0.5 text-[11px] font-medium text-[#525866]">
                      {activeProduct.category}
                    </span>
                  ) : null}
                  {formattedPrice ? (
                    <span className="text-xs font-semibold text-[#1b4332]">
                      {formattedPrice}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-[#525866]">{briefSummary}</p>
                {activeProduct.target_audience ? (
                  <p className="mt-1 text-[11px] text-[#525866]">
                    <span className="font-semibold text-[#141619]">Audience:</span>{" "}
                    {activeProduct.target_audience}
                  </p>
                ) : null}
              </div>
            </div>

            <Link
              href={`/products/${activeProduct.id}`}
              className="shrink-0 rounded-lg border border-[#e5e2dc] bg-[#faf9f6] px-3 py-1.5 text-xs font-medium text-[#141619] hover:bg-[#f3f1ec]"
            >
              View Product Details
            </Link>
          </div>

          <nav
            aria-label="Product workflow steps"
            className="mt-4 flex flex-wrap gap-1.5 border-t border-[#e5e2dc] pt-3"
          >
            {steps.map((step) => {
              const isActive = step.id === activeStep;
              return (
                <Link
                  key={step.id}
                  href={step.href}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[#1b4332] text-white"
                      : "bg-[#faf9f6] text-[#525866] hover:bg-[#eaf4ee] hover:text-[#1b4332]"
                  }`}
                >
                  {step.label}
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </div>
  );
}
