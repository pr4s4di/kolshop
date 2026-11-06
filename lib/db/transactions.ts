import { createLocalStore } from "../local-store";
import { formatIDR } from "../format";
import { logAction } from "./logs";
import { getSettings } from "./settings";
import { STATUS_TRANSITIONS } from "./types";
import type {
  AddOn,
  Fulfillment,
  PaymentMethod,
  Result,
  StatusChange,
  Transaction,
  TransactionLine,
  TransactionStatus,
} from "./types";

const TRANSACTIONS_KEY = "kolshop.db.transactions";

const STATUSES: readonly TransactionStatus[] = ["pending", "paid", "preparing", "ready", "completed", "cancelled"];
const METHODS: readonly PaymentMethod[] = ["cash", "card", "qris"];

function isStatus(v: unknown): v is TransactionStatus {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

function isValidAddOn(v: unknown): v is AddOn {
  if (typeof v !== "object" || v === null) return false;
  const a = v as Record<string, unknown>;
  return typeof a.id === "string" && typeof a.label === "string" && typeof a.price === "number";
}

function isValidTransactionLine(v: unknown): v is TransactionLine {
  if (typeof v !== "object" || v === null) return false;
  const l = v as Record<string, unknown>;
  return (
    typeof l.productId === "string" &&
    typeof l.name === "string" &&
    (l.variantId === undefined || typeof l.variantId === "string") &&
    (l.variantLabel === undefined || typeof l.variantLabel === "string") &&
    (l.variantPrice === undefined ||
      (typeof l.variantPrice === "number" && Number.isFinite(l.variantPrice) && l.variantPrice >= 0)) &&
    typeof l.qty === "number" &&
    typeof l.unitPrice === "number" &&
    Array.isArray(l.addOns) && l.addOns.every(isValidAddOn) &&
    (l.note === undefined || typeof l.note === "string")
  );
}

function isValidStatusChange(v: unknown): v is StatusChange {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    (s.from === null || isStatus(s.from)) &&
    isStatus(s.to) &&
    typeof s.at === "string" &&
    typeof s.byUserId === "string" &&
    typeof s.byName === "string"
  );
}

function normalizeTransaction(v: unknown): Transaction | null {
  if (typeof v !== "object" || v === null) return null;
  const t = v as Record<string, unknown>;
  if (
    typeof t.id !== "string" ||
    typeof t.number !== "string" ||
    typeof t.createdAt !== "string" ||
    typeof t.cashierId !== "string" ||
    typeof t.cashierName !== "string" ||
    !Array.isArray(t.items) || !t.items.every(isValidTransactionLine) ||
    typeof t.subtotal !== "number" ||
    typeof t.total !== "number" ||
    typeof t.paymentMethod !== "string" || !(METHODS as readonly string[]).includes(t.paymentMethod) ||
    !isStatus(t.status) ||
    !Array.isArray(t.statusHistory) || !t.statusHistory.every(isValidStatusChange)
  ) {
    return null;
  }
  return {
    id: t.id,
    number: t.number,
    createdAt: t.createdAt,
    cashierId: t.cashierId,
    cashierName: t.cashierName,
    items: t.items,
    subtotal: t.subtotal,
    total: t.total,
    fulfillment: t.fulfillment === "delivery" ? "delivery" : "pickup",
    taxRatePercent: typeof t.taxRatePercent === "number" ? t.taxRatePercent : 0,
    priceIncludesTax: typeof t.priceIncludesTax === "boolean" ? t.priceIncludesTax : false,
    taxAmount: typeof t.taxAmount === "number" ? t.taxAmount : 0,
    paymentMethod: t.paymentMethod as PaymentMethod,
    status: t.status,
    statusHistory: t.statusHistory,
  };
}

function parseTransactions(raw: string | null): Transaction[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeTransaction)
      .filter((t): t is Transaction => t !== null);
  } catch {
    return [];
  }
}

export const transactionsStore = createLocalStore<Transaction[]>(TRANSACTIONS_KEY, parseTransactions, []);

export function listTransactions(filter?: { status?: TransactionStatus }): Transaction[] {
  const txs = transactionsStore.getSnapshot();
  if (filter?.status) return txs.filter((t) => t.status === filter.status);
  return [...txs];
}

export function findTransactionByNumber(number: string): Transaction | undefined {
  return transactionsStore.getSnapshot().find((t) => t.number === number);
}

function localYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function nextOrderNumber(): string {
  const prefix = `ORD-${localYmd(new Date())}-`;
  const count = transactionsStore.getSnapshot().filter((t) => t.number.startsWith(prefix)).length;
  return `${prefix}${String(count + 1).padStart(3, "0")}`;
}

export function createOrder(input: {
  items: TransactionLine[];
  paymentMethod: PaymentMethod;
  cashier: { id: string; name: string };
  fulfillment?: Fulfillment;
}): Result<Transaction> {
  if (input.items.length === 0) return { ok: false, error: "order must have at least one item" };
  for (const line of input.items) {
    if (!Number.isInteger(line.qty) || line.qty < 1) {
      return { ok: false, error: "quantity must be a positive integer" };
    }
    if (line.unitPrice < 0) return { ok: false, error: "unit price cannot be negative" };
  }
  const subtotal = input.items.reduce((sum, line) => {
    const addOnSum = line.addOns.reduce((s, a) => s + a.price, 0);
    return sum + (line.unitPrice + (line.variantPrice ?? 0) + addOnSum) * line.qty;
  }, 0);
  const settings = getSettings();
  const rate = settings.taxRatePercent;
  let taxAmount = 0;
  let total = subtotal;
  if (rate > 0) {
    if (settings.priceIncludesTax) {
      taxAmount = Math.floor(subtotal - subtotal / (1 + rate / 100));
    } else {
      taxAmount = Math.round(subtotal * (rate / 100));
      total = subtotal + taxAmount;
    }
  }
  const fulfillment = input.fulfillment ?? "pickup";
  const now = new Date().toISOString();
  const transaction: Transaction = {
    id: crypto.randomUUID(),
    number: nextOrderNumber(),
    createdAt: now,
    cashierId: input.cashier.id,
    cashierName: input.cashier.name,
    items: input.items,
    subtotal,
    total,
    fulfillment,
    taxRatePercent: rate,
    priceIncludesTax: settings.priceIncludesTax,
    taxAmount,
    paymentMethod: input.paymentMethod,
    status: "paid",
    statusHistory: [
      { from: null, to: "paid", at: now, byUserId: input.cashier.id, byName: input.cashier.name },
    ],
  };
  transactionsStore.write([...transactionsStore.getSnapshot(), transaction]);
  logAction({
    actorId: input.cashier.id,
    actorName: input.cashier.name,
    action: "transaction.create",
    targetType: "transaction",
    targetId: transaction.id,
    detail: `Created order ${transaction.number} (${transaction.items.length} line(s), total ${formatIDR(transaction.total)}, ${fulfillment}`,
  });
  return { ok: true, value: transaction };
}
export function createCustomerOrder(input: {
  items: TransactionLine[];
  paymentMethod: PaymentMethod;
  customerOrderNumber: string;
  fulfillment?: Fulfillment;
}): Result<Transaction> {
  if (input.items.length === 0) return { ok: false, error: "order must have at least one item" };
  for (const line of input.items) {
    if (!Number.isInteger(line.qty) || line.qty < 1) {
      return { ok: false, error: "quantity must be a positive integer" };
    }
    if (line.unitPrice < 0) return { ok: false, error: "unit price cannot be negative" };
  }
  const subtotal = input.items.reduce((sum, line) => {
    const addOnSum = line.addOns.reduce((s, a) => s + a.price, 0);
    return sum + (line.unitPrice + (line.variantPrice ?? 0) + addOnSum) * line.qty;
  }, 0);
  const settings = getSettings();
  const rate = settings.taxRatePercent;
  let taxAmount = 0;
  let total = subtotal;
  if (rate > 0) {
    if (settings.priceIncludesTax) {
      taxAmount = Math.floor(subtotal - subtotal / (1 + rate / 100));
    } else {
      taxAmount = Math.round(subtotal * (rate / 100));
      total = subtotal + taxAmount;
    }
  }
  const fulfillment = input.fulfillment ?? "pickup";
  const now = new Date().toISOString();
  const transaction: Transaction = {
    id: crypto.randomUUID(),
    number: input.customerOrderNumber,
    createdAt: now,
    cashierId: "customer",
    cashierName: "Online Customer",
    items: input.items,
    subtotal,
    total,
    fulfillment,
    taxRatePercent: rate,
    priceIncludesTax: settings.priceIncludesTax,
    taxAmount,
    paymentMethod: input.paymentMethod,
    status: "paid",
    statusHistory: [
      { from: null, to: "paid", at: now, byUserId: "customer", byName: "Online Customer" },
    ],
  };
  transactionsStore.write([...transactionsStore.getSnapshot(), transaction]);
  logAction({
    actorId: "customer",
    actorName: "Online Customer",
    action: "transaction.create",
    targetType: "transaction",
    targetId: transaction.id,
    detail: `Created customer order ${transaction.number} (${transaction.items.length} line(s), total ${formatIDR(transaction.total)}, ${fulfillment}`,
  });
  return { ok: true, value: transaction };
}

export function updateTransactionStatus(
  id: string,
  next: TransactionStatus,
  actor: { id: string; name: string },
): Result<Transaction> {
  const txs = transactionsStore.getSnapshot();
  const index = txs.findIndex((t) => t.id === id);
  if (index === -1) return { ok: false, error: "transaction not found" };
  const current = txs[index];
  if (!STATUS_TRANSITIONS[current.status].includes(next)) {
    return { ok: false, error: "invalid transition" };
  }
  const updated: Transaction = {
    ...current,
    status: next,
    statusHistory: [
      ...current.statusHistory,
      { from: current.status, to: next, at: new Date().toISOString(), byUserId: actor.id, byName: actor.name },
    ],
  };
  const copy = [...txs];
  copy[index] = updated;
  transactionsStore.write(copy);
  logAction({
    actorId: actor.id,
    actorName: actor.name,
    action: "transaction.status_change",
    targetType: "transaction",
    targetId: id,
    detail: `Order ${current.number} status ${current.status} → ${next}`,
  });
  return { ok: true, value: updated };
}
