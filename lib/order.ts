import type { CartLine } from "@/components/cart-provider";
import { createLocalStore } from "@/lib/local-store";

export type DeliveryInfo =
  | { method: "pickup"; hour: string }
  | {
      method: "deliver";
      recipient: string;
      phone: string;
      email: string;
      address: string;
      mapPoint: { lat: number; lng: number };
    };

export type OrderDraft = {
  items: CartLine[];
  subtotal: number;
  delivery: DeliveryInfo;
  createdAt: string;
};

export type ConfirmedOrder = OrderDraft & {
  orderNumber: string;
  paidAt: string;
};

const DRAFT_KEY = "kolshop.order.draft";
const CONFIRMED_KEY = "kolshop.order.confirmed";

function parseDraft(raw: string | null): OrderDraft | null {
  try {
    return raw ? (JSON.parse(raw) as OrderDraft) : null;
  } catch {
    return null;
  }
}

export const draftStore = createLocalStore<OrderDraft | null>(
  DRAFT_KEY,
  parseDraft,
  null,
);

export function saveDraft(order: OrderDraft) {
  draftStore.write(order);
}

export function loadDraft(): OrderDraft | null {
  return draftStore.getSnapshot();
}

export function clearDraft() {
  draftStore.write(null);
}

function parseConfirmed(raw: string | null): ConfirmedOrder | null {
  try {
    return raw ? (JSON.parse(raw) as ConfirmedOrder) : null;
  } catch {
    return null;
  }
}

export const confirmedStore = createLocalStore<ConfirmedOrder | null>(
  CONFIRMED_KEY,
  parseConfirmed,
  null,
);

export function saveConfirmedOrder(order: ConfirmedOrder) {
  confirmedStore.write(order);
}

export function loadConfirmedOrder(): ConfirmedOrder | null {
  return confirmedStore.getSnapshot();
}

export function generateOrderNumber(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const rand = Math.floor(Math.random() * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, "0");
  return `KS-${stamp}${rand}`;
}

export const PICKUP_HOURS = Array.from({ length: 13 }, (_, i) => 9 + i);

export function formatHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? "AM" : "PM";
  return `${h12}:00 ${suffix}`;
}
