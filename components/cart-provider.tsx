"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cartLineKey, type Product, type Variant } from "@/lib/products";
import { createLocalStore } from "@/lib/local-store";

const STORAGE_KEY = "kolshop.cart";

export type CartLine = {
  key: string;
  productId: string;
  name: string;
  variantId?: string;
  variantLabel?: string;
  price: number;
  image?: string;
  qty: number;
  note?: string;
};
type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  addItem: (product: Product, variant?: Variant) => void;
  removeLine: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  setNote: (key: string, note: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function isValidCartLine(v: unknown): v is CartLine {
  if (typeof v !== "object" || v === null) return false;
  const l = v as Record<string, unknown>;
  return (
    typeof l.key === "string" &&
    typeof l.productId === "string" &&
    typeof l.name === "string" &&
    typeof l.price === "number" &&
    Number.isFinite(l.price) &&
    typeof l.qty === "number" &&
    Number.isFinite(l.qty) &&
    l.qty > 0 &&
    (l.variantId === undefined || typeof l.variantId === "string") &&
    (l.variantLabel === undefined || typeof l.variantLabel === "string") &&
    (l.image === undefined || typeof l.image === "string") &&
    (l.note === undefined || typeof l.note === "string")
  );
}

function parseCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCartLine);
  } catch {
    return [];
  }
}

const EMPTY_LINES: CartLine[] = [];

const cartStore = createLocalStore<CartLine[]>(STORAGE_KEY, parseCart, EMPTY_LINES);

export function CartProvider({ children }: { children: ReactNode }) {
  const lines = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    () => EMPTY_LINES,
  );
  const addItem = useCallback((product: Product, variant?: Variant) => {
    const key = cartLineKey(product.id, variant?.id);
    const next = [...cartStore.getSnapshot()];
    const existing = next.find((l) => l.key === key);
    if (existing) {
      existing.qty += 1;
      if (!existing.image && product.image) {
        existing.image = product.image;
      }
    } else {
      next.push({
        key,
        productId: product.id,
        name: product.name,
        variantId: variant?.id,
        variantLabel: variant?.label,
        price: product.price,
        image: product.image,
        qty: 1,
      });
    }
    cartStore.write(next);
  }, []);

  const removeLine = useCallback((key: string) => {
    cartStore.write(cartStore.getSnapshot().filter((l) => l.key !== key));
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    cartStore.write(
      qty <= 0
        ? cartStore.getSnapshot().filter((l) => l.key !== key)
        : cartStore.getSnapshot().map((l) =>
            l.key === key ? { ...l, qty } : l,
          ),
    );
  }, []);
  const setNote = useCallback((key: string, note: string) => {
    const trimmed = note.trim();
    cartStore.write(
      cartStore.getSnapshot().map((l) => {
        if (l.key !== key) return l;
        if (!trimmed) {
          const rest = { ...l };
          delete rest.note;
          return rest;
        }
        return { ...l, note: trimmed };
      }),
    );
  }, []);

  const clear = useCallback(() => cartStore.write([]), []);

  const { count, subtotal } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const l of lines) {
      count += l.qty;
      subtotal += l.qty * l.price;
    }
    return { count, subtotal };
  }, [lines]);

  const value = useMemo(
    () => ({ lines, count, subtotal, addItem, removeLine, setQty, setNote, clear }),
    [lines, count, subtotal, addItem, removeLine, setQty, setNote, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
