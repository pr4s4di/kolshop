"use client";

import { useState } from "react";
import Image from "next/image";
import type { Product } from "@/lib/products";
import { formatIDR } from "@/lib/format";
import { isUnoptimizedImage } from "@/lib/image";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/lib/i18n";
import { CheckIcon, CupIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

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
    <Card
      role="article"
      className="group flex flex-col gap-4 pt-0 transition-shadow duration-300 hover:shadow-cozy-lg"
    >
      <div className="relative grid aspect-4/3 place-items-center overflow-hidden bg-linear-to-br from-muted via-background to-border/60">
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
            <div className="absolute -top-6 -right-6 size-24 rounded-full bg-card/40 blur-md transition-transform duration-500 group-hover:scale-125" />
            <CupIcon className="size-20 text-muted-foreground/40 transition-transform duration-500 group-hover:scale-110" />
            <Badge variant="secondary" className="absolute right-3 bottom-2.5 uppercase tracking-wider">
              {dict.productCard.photoSoon}
            </Badge>
          </>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-foreground">
            {product.name}
          </h3>
          <p className="whitespace-nowrap font-display text-base font-semibold text-primary">
            {formatIDR(product.price)}
          </p>
        </div>

        {product.variants.length > 0 && (
          <ToggleGroup
            value={variantId ? [variantId] : []}
            onValueChange={(next) => {
              if (next[0]) setVariantId(next[0]);
            }}
            spacing={2}
            variant="outline"
            aria-label={product.name}
            className="flex-wrap"
          >
            {product.variants.map((v) => (
              <ToggleGroupItem
                key={v.id}
                value={v.id}
                className="h-8 rounded-full px-3 text-xs aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {v.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}

        <Button
          type="button"
          onClick={handleAdd}
          className={cn("mt-auto w-full", added && "bg-success text-success-foreground hover:bg-success/90")}
        >
          {added ? (
            <>
              <CheckIcon data-icon="inline-start" /> {dict.productCard.added}
            </>
          ) : (
            dict.productCard.addToCart
          )}
        </Button>
        <p className="sr-only" role="status">
          {added ? `${product.name} — ${dict.productCard.added}` : ""}
        </p>
      </CardContent>
    </Card>
  );
}
