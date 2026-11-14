"use client";

import { useState } from "react";
import Image from "next/image";
import type { Product } from "@/lib/products";
import { formatIDR } from "@/lib/format";
import { isUnoptimizedImage } from "@/lib/image";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/lib/i18n";
import { CheckIcon, CupIcon } from "@/components/icons";
import { cn } from "@/components/ui";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { dict } = useLocale();
  const [variantId, setVariantId] = useState<string | undefined>(
    product.variants[0]?.id,
  );
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    const variant = product.variants.find((v) => v.id === variantId);
    addItem(product, variant);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article className="card card-hover group flex flex-col overflow-hidden">
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-gradient-to-br from-cream-100 via-cream-50 to-espresso-200/60">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized={isUnoptimizedImage(product.image)}
          />
        ) : (
          <>
            <div className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/40 blur-md transition-transform duration-500 group-hover:scale-125" />
            <CupIcon className="h-20 w-20 text-espresso-400/70 transition-transform duration-500 group-hover:scale-110" />
            <span className="absolute bottom-2.5 right-3 rounded-full bg-white/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso-500">
              {dict.productCard.photoSoon}
            </span>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-espresso-900">
            {product.name}
          </h3>
          <p className="whitespace-nowrap font-display text-base font-semibold text-caramel-600">
            {formatIDR(product.price)}
          </p>
        </div>

        {product.variants.length > 0 && (
          <div className="flex gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                aria-pressed={variantId === v.id}
                className={cn(
                  "chip text-xs",
                  variantId === v.id ? "chip-active" : "chip-idle",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={handleAdd}
          className={cn(
            "btn btn-primary btn-md mt-auto w-full",
            added && "bg-success hover:bg-success",
          )}
        >
          {added ? (
            <>
              <CheckIcon className="h-4 w-4" /> {dict.productCard.added}
            </>
          ) : (
            dict.productCard.addToCart
          )}
        </button>
        <p className="sr-only" role="status">
          {added ? `${product.name} — ${dict.productCard.added}` : ""}
        </p>
      </div>
    </article>
  );
}
