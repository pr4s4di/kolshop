"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { BeanIcon, ClockIcon, SteamIcon } from "@/components/icons";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/components/ui";
import { listProducts, listCategories } from "@/lib/db";
import type { Product as DbProduct, Category } from "@/lib/db/types";
import type { Product, Variant } from "@/lib/products";

function toProductCardProduct(dbProduct: DbProduct, categories: Category[]): Product {
  const category = categories.find((c) => c.id === dbProduct.categoryId)?.name ?? "Coffee";
  return {
    id: dbProduct.id,
    name: dbProduct.name,
    category: category as "Coffee" | "Non-Coffee",
    variants: dbProduct.variants.map((v) => ({ id: v.id, label: v.label })),
    price: dbProduct.price,
  };
}

export default function Home() {
  const { dict } = useLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");

  useEffect(() => {
    const dbProducts = listProducts();
    const dbCategories = listCategories().filter((c) => c.active);
    const adapted = dbProducts
      .filter((p) => p.active)
      .map((p) => toProductCardProduct(p, dbCategories));
    setProducts(adapted);
    setCategories(dbCategories);
  }, []);

  const filteredProducts = selectedCategoryId === "all"
    ? products
    : products.filter((p) => p.category === categories.find((c) => c.id === selectedCategoryId)?.name);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
      {/* Cozy intro band — keeps the shop immediately visible below */}
      <section className="relative mt-6 overflow-hidden rounded-[2rem] border border-espresso-200/70 bg-gradient-to-br from-cream-100 via-cream-50 to-espresso-200/50 px-6 py-10 sm:px-10 sm:py-12">
        <SteamIcon className="absolute top-6 right-8 h-10 w-10 text-espresso-300/50" />
        <BeanIcon className="absolute right-24 bottom-6 h-8 w-8 text-espresso-300/40" />
        <p className="section-kicker">{dict.home.brewKicker}</p>
        <h1 className="mt-2 max-w-md font-display text-4xl font-semibold tracking-tight text-espresso-900 sm:text-5xl">
          {dict.home.heroTitleGood} <span className="text-caramel-600">{dict.home.heroTitleCozy}</span>
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          {dict.home.heroBody}
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-espresso-200/80 bg-white/70 px-4 py-2 text-xs font-semibold text-espresso-800">
          <ClockIcon className="h-4 w-4 text-caramel-600" />
          {dict.home.openHours}
        </div>
      </section>

      <div className="mb-6 mt-10 flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold text-espresso-900">
          {dict.home.menuHeading}
        </h2>
        <p className="text-xs font-medium text-muted-foreground">
          {dict.home.menuCount.replace("{count}", String(filteredProducts.length))}
        </p>
      </div>

      {/* Category filter chips */}
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button
          type="button"
          onClick={() => setSelectedCategoryId("all")}
          className={cn(
            "chip text-sm",
            selectedCategoryId === "all" ? "chip-active" : "chip-idle",
          )}
          aria-pressed={selectedCategoryId === "all"}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => setSelectedCategoryId(category.id)}
            className={cn(
              "chip text-sm",
              selectedCategoryId === category.id ? "chip-active" : "chip-idle",
            )}
            aria-pressed={selectedCategoryId === category.id}
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </main>
  );
}