"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, PackageCheck, PackageX, Search, ShieldAlert } from "lucide-react";
import { fetchProducts } from "@/lib/api";
import type { Product } from "@/lib/types";

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchProducts({
      q: query.trim() || undefined,
      category: selectedCategory || undefined,
      inStock: inStockOnly,
    })
      .then((res) => {
        setProducts(res.products);
        if (res.categories.length > 0) setCategories(res.categories);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load catalog"))
      .finally(() => setLoading(false));
  }, [query, selectedCategory, inStockOnly]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-espresso">
            Homestead Home &amp; Kitchen Catalog
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Live SQLite inventory (<code className="font-mono text-xs">homestead.db</code>
            ) — includes 2 deliberately out-of-stock SKUs (<code className="font-mono text-xs">HS-009</code>,{" "}
            <code className="font-mono text-xs">HS-020</code>) and high-value items above ₹1,500.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search (e.g. 'gift under 1200')..."
              className="w-64 rounded-xl border border-stone-200 bg-linen py-2 pl-9 pr-3 text-sm text-espresso placeholder:text-stone-400 focus:border-terracotta focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-linen px-3 py-2 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-stone-300 text-terracotta focus:ring-terracotta"
            />
            In stock only
          </label>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedCategory("")}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
            selectedCategory === ""
              ? "border-espresso bg-espresso text-linen"
              : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          All categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
              selectedCategory === cat
                ? "border-espresso bg-espresso text-linen"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-2xl border border-stone-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => {
            const outOfStock = p.stock_qty === 0;
            const valueCap = p.price_inr > 1500;
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-stone-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-sand px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-700">
                      {p.id} • {p.category}
                    </span>
                    <span className="font-mono text-base font-bold text-espresso">
                      ₹{p.price_inr.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <h2 className="mt-2.5 text-base font-semibold text-espresso">
                    {p.name}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                    {p.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-stone-600">
                    {p.material && (
                      <span className="rounded-md border border-stone-200 bg-linen px-2 py-0.5">
                        {p.material}
                      </span>
                    )}
                    {p.size && (
                      <span className="rounded-md border border-stone-200 bg-linen px-2 py-0.5">
                        {p.size}
                      </span>
                    )}
                    {p.color_variants.map((cv) => (
                      <span
                        key={cv}
                        className="rounded-md border border-stone-200 bg-linen px-2 py-0.5"
                      >
                        {cv}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {outOfStock ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                        <PackageX className="h-3.5 w-3.5" />
                        Out of Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                        <PackageCheck className="h-3.5 w-3.5" />
                        {p.stock_qty} in stock
                      </span>
                    )}
                    {valueCap && (
                      <span
                        title="Exceeds ₹1,500 value cap — requires two-step confirmation"
                        className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                      >
                        <ShieldAlert className="h-3 w-3" />
                        2-Step Cap
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/?ask=${encodeURIComponent(
                      `I'm interested in the ${p.name} (${p.id}).`
                    )}`}
                    className="inline-flex items-center gap-1 rounded-xl bg-espresso px-3 py-1.5 text-xs font-medium text-linen transition hover:bg-stone-800"
                  >
                    Ask CartTalk
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
