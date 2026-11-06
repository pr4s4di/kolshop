import { isValidCartLine, type CartLine } from "@/components/cart-provider";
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

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function isValidMapPoint(v: unknown): boolean {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    typeof p.lat === "number" &&
    Number.isFinite(p.lat) &&
    typeof p.lng === "number" &&
    Number.isFinite(p.lng)
  );
}

function isValidDelivery(v: unknown): boolean {
  if (typeof v !== "object" || v === null) return false;
  const d = v as Record<string, unknown>;
  if (d.method === "pickup") {
    return typeof d.hour === "string" && d.hour.length > 0;
  }
  if (d.method === "deliver") {
    return (
      isNonEmptyString(d.recipient) &&
      isNonEmptyString(d.phone) &&
      isNonEmptyString(d.email) &&
      isNonEmptyString(d.address) &&
      isValidMapPoint(d.mapPoint)
    );
  }
  return false;
}

function isValidDraft(v: unknown): v is OrderDraft {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    Array.isArray(o.items) &&
    o.items.every(isValidCartLine) &&
    typeof o.subtotal === "number" &&
    Number.isFinite(o.subtotal) &&
    isValidDelivery(o.delivery) &&
    typeof o.createdAt === "string"
  );
}

function parseDraft(raw: string | null): OrderDraft | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidDraft(parsed) ? parsed : null;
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

function isValidConfirmed(v: unknown): v is ConfirmedOrder {
  if (!isValidDraft(v)) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.orderNumber === "string" &&
    o.orderNumber.length > 0 &&
    typeof o.paidAt === "string" &&
    o.paidAt.length > 0
  );
}

function parseConfirmed(raw: string | null): ConfirmedOrder | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidConfirmed(parsed) ? parsed : null;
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
  // 6 random bytes -> base36 (crypto-safe; Math.random is not).
  // 6 bytes < 2^48 < Number.MAX_SAFE_INTEGER, so Number math stays exact.
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let n = 0;
  for (const b of bytes) n = n * 256 + b;
  return `KS-${n.toString(36).toUpperCase().padStart(8, "0")}`;
}

export const PICKUP_HOURS = Array.from({ length: 13 }, (_, i) => 9 + i);

export function formatHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? "AM" : "PM";
  return `${h12}:00 ${suffix}`;
}
