"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, EmptyState, cn } from "@/components/ui";
import { ReceiptIcon, PlusIcon, XIcon, MapPinIcon, ClockIcon, ScooterIcon, StoreIcon } from "@/components/icons";
import {
  FULFILLMENT_LABEL,
  Modal,
  NoAccess,
  PAYMENT_LABEL,
  STATUS_LABEL,
  STATUS_BADGE,
  StatusBadge,
  formatDateTime,
  useCurrentUser,
} from "../_shared";
import {
  STATUS_TRANSITIONS,
  hasCapability,
  listTransactions,
  updateTransactionStatus,
  type Transaction,
  type TransactionStatus,
} from "@/lib/db";
import { formatIDR } from "@/lib/format";

const ACTIVE_STATUSES: TransactionStatus[] = ["paid", "preparing", "ready"];

const NEXT_LABEL: Partial<Record<TransactionStatus, string>> = {
  paid: "Mark paid",
  cancelled: "Cancel order",
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Complete order",
};

const FULFILLMENT_ICON: Record<string, React.ReactNode> = {
  pickup: <StoreIcon className="h-4 w-4" />,
  delivery: <ScooterIcon className="h-4 w-4" />,
};

export default function ActiveOrdersPage() {
  const user = useCurrentUser();
  const canView = user !== null && hasCapability(user, "orders.view");
  const canUpdate = user !== null && hasCapability(user, "orders.updateStatus");
  const actor = user ? { id: user.id, name: user.name } : null;

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [, bump] = useState(0);

  if (!canView) return <NoAccess feature="active orders (orders.view)" />;

  const allTxns = listTransactions();
  const activeTxns = allTxns.filter((t) => ACTIVE_STATUSES.includes(t.status));
  const sortedTxns = [...activeTxns].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const refresh = () => bump((n) => n + 1);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const advance = async (txnId: string, next: TransactionStatus) => {
    if (!actor) return;
    setBusyIds((prev) => new Set(prev).add(txnId));
    setError("");
    const res = updateTransactionStatus(txnId, next, actor);
    setBusyIds((prev) => {
      const nextSet = new Set(prev);
      nextSet.delete(txnId);
      return nextSet;
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    refresh();
  };

  if (sortedTxns.length === 0) {
    return (
      <div className="space-y-8">
        <header className="flex items-center justify-between">
          <div>
            <p className="section-kicker">Dashboard</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-espresso-900">Active Orders</h1>
          </div>
        </header>
        <EmptyState
          icon={<ReceiptIcon className="h-12 w-12" />}
          title="No active orders"
          body="Orders will appear here when customers place them. Completed orders are hidden."
          action={<Link href="/ordal/transactions"><Button variant="secondary" size="sm">View all transactions</Button></Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <p className="section-kicker">Dashboard</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-espresso-900">Active Orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {sortedTxns.length} order{sortedTxns.length !== 1 ? "s" : ""} in progress
          </p>
        </div>
      </header>

      {error && (
        <div className="rounded-2xl bg-error/10 border border-error/20 px-4 py-3 text-sm text-error" role="alert">
          {error}
        </div>
      )}

      <div className="space-y-4" role="list" aria-label="Active orders">
        {sortedTxns.map((txn) => {
          const isExpanded = expandedIds.has(txn.id);
          const isBusy = busyIds.has(txn.id);
          const nextStatuses = STATUS_TRANSITIONS[txn.status];
          const fulfillmentIcon = FULFILLMENT_ICON[txn.fulfillment] ?? <MapPinIcon className="h-4 w-4" />;

          return (
            <Card key={txn.id} className="overflow-hidden transition-shadow hover:shadow-lg" role="listitem">
              <button
                type="button"
                onClick={() => toggleExpand(txn.id)}
                className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-espresso-500 focus:ring-offset-2"
                aria-expanded={isExpanded}
              >
                <div className="flex-1 min-w-0 flex items-center gap-3">
                  <div className="inline-flex flex-col items-center gap-1 rounded-full border border-espresso-200 bg-cream-50 px-3 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Order</span>
                    <span className="font-display text-base font-semibold text-caramel-600">{txn.number}</span>
                  </div>
                  <StatusBadge status={txn.status} />
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    {fulfillmentIcon}
                    <span>{FULFILLMENT_LABEL[txn.fulfillment] ?? txn.fulfillment}</span>
                    <span className="mx-1">·</span>
                    <ClockIcon className="h-4 w-4" />
                    <span>{formatDateTime(txn.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-right shrink-0">
                  <div className="text-sm">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="font-semibold text-espresso-900">{formatIDR(txn.total)}</p>
                  </div>
                  <span
                    className={cn(
                      "transition-transform duration-200 text-espresso-400",
                      isExpanded && "rotate-180",
                    )}
                  >
                    {isExpanded ? <XIcon className="h-5 w-5" /> : <PlusIcon className="h-5 w-5" />}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-espresso-100 bg-cream-50 p-5 animate-in slide-down fade-in duration-200">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="field-label">Items</p>
                      <ul className="divide-y divide-border rounded-2xl border border-border">
                        {txn.items.map((item, i) => (
                          <li key={i} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                            <div>
                              {item.variantLabel && <p className="text-xs text-muted-foreground">{item.variantLabel}</p>}
                              {item.variantPrice !== undefined && item.variantPrice > 0 && (
                                <p className="text-xs text-caramel-600">Variant +{formatIDR(item.variantPrice)}</p>
                              )}
                              <p className="text-xs text-muted-foreground">{item.qty} × {formatIDR(item.unitPrice)}</p>
                              {item.addOns.length > 0 && (
                                <p className="text-xs text-caramel-600">
                                  {item.addOns.map((a) => `${a.label} +${formatIDR(a.price)}`).join(", ")}
                                </p>
                              )}
                              {item.note && <p className="mt-1 text-xs italic text-muted-foreground">"{item.note}"</p>}
                            </div>
                            <p className="font-semibold text-espresso-900">
                              {formatIDR(
                                (item.unitPrice + (item.variantPrice ?? 0) + item.addOns.reduce((s, a) => s + a.price, 0)) *
                                  item.qty,
                              )}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="space-y-1.5 border-t border-border pt-4 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Subtotal</span>
                          <span>{formatIDR(txn.subtotal)}</span>
                        </div>
                        {txn.taxAmount > 0 && (
                          <div className="flex justify-between text-muted-foreground">
                            <span>Tax ({txn.taxRatePercent}%{txn.priceIncludesTax ? ", included" : ", added"})</span>
                            <span>{formatIDR(txn.taxAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-espresso-900">
                          <span>Total</span>
                          <span>{formatIDR(txn.total)}</span>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        <p className="field-label">Payment</p>
                        <p className="text-sm text-espresso-900">{PAYMENT_LABEL[txn.paymentMethod] ?? txn.paymentMethod}</p>

                        <p className="field-label">Customer</p>
                        <p className="text-sm text-espresso-900">{txn.cashierName}</p>

                        <p className="field-label">Status History</p>
                        <ol className="relative space-y-3 border-l border-border pl-4">
                          {[...txn.statusHistory].sort((a, b) => a.at.localeCompare(b.at)).map((change, i) => (
                            <li key={i} className="relative">
                              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-espresso-500" />
                              <p className="text-sm font-semibold text-espresso-900">
                                {change.from === null ? "Created" : `${STATUS_LABEL[change.from]} → ${STATUS_LABEL[change.to]}`}
                              </p>
                              <p className="text-xs text-muted-foreground">{formatDateTime(change.at)} · {change.byName}</p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>

                  {canUpdate && nextStatuses.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-border">
                      <p className="field-label mb-2">Advance Status</p>
                      <div className="flex flex-wrap gap-2">
                        {nextStatuses.map((next) => (
                          <Button
                            key={next}
                            variant={next === "completed" ? "primary" : "secondary"}
                            size="sm"
                            disabled={isBusy}
                            onClick={() => advance(txn.id, next)}
                          >
                            {isBusy ? "Saving…" : NEXT_LABEL[next] ?? `Set ${STATUS_LABEL[next]}`}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}