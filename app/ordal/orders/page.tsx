"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { SectionHeading } from "@/components/section-heading";
import { cn } from "@/lib/utils";
import { ReceiptIcon, PlusIcon, XIcon, MapPinIcon, ClockIcon, ScooterIcon, StoreIcon } from "@/components/icons";
import {
  FULFILLMENT_LABEL,
  NoAccess,
  PAYMENT_LABEL,
  STATUS_LABEL,
  StatusBadge,
  formatDateTime,
  useCurrentUser,
} from "../_shared";
import {
  STATUS_TRANSITIONS,
  hasCapability,
  listTransactions,
  updateTransactionStatus,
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
  pickup: <StoreIcon className="size-4" />,
  delivery: <ScooterIcon className="size-4" />,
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
      <div className="flex flex-col gap-8">
        <header className="flex items-center justify-between">
          <SectionHeading kicker="Dashboard" title="Active Orders" />
        </header>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptIcon />
            </EmptyMedia>
            <EmptyTitle>No active orders</EmptyTitle>
            <EmptyDescription>Orders will appear here when customers place them. Completed orders are hidden.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/ordal/transactions" />}>
              View all transactions
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-center justify-between">
        <SectionHeading
          kicker="Dashboard"
          title="Active Orders"
          description={`${sortedTxns.length} order${sortedTxns.length !== 1 ? "s" : ""} in progress`}
        />
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      <div className="flex flex-col gap-4" role="list" aria-label="Active orders">
        {sortedTxns.map((txn) => {
          const isExpanded = expandedIds.has(txn.id);
          const isBusy = busyIds.has(txn.id);
          const nextStatuses = STATUS_TRANSITIONS[txn.status];
          const fulfillmentIcon = FULFILLMENT_ICON[txn.fulfillment] ?? <MapPinIcon className="size-4" />;

          return (
            <Card key={txn.id} className="gap-0 overflow-hidden py-0 transition-shadow hover:shadow-lg" role="listitem">
              <button
                type="button"
                onClick={() => toggleExpand(txn.id)}
                className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-expanded={isExpanded}
              >
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                  <div className="inline-flex flex-col items-center gap-1 rounded-full border border-border bg-muted px-3 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Order</span>
                    <span className="font-display text-base font-semibold text-primary">{txn.number}</span>
                  </div>
                  <StatusBadge status={txn.status} />
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    {fulfillmentIcon}
                    <span>{FULFILLMENT_LABEL[txn.fulfillment] ?? txn.fulfillment}</span>
                    <span className="mx-1">·</span>
                    <ClockIcon className="size-4" />
                    <span>{formatDateTime(txn.createdAt)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4 text-right">
                  <div className="text-sm">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="font-semibold text-foreground">{formatIDR(txn.total)}</p>
                  </div>
                  <span
                    className={cn(
                      "text-muted-foreground transition-transform duration-200",
                      isExpanded && "rotate-180",
                    )}
                  >
                    {isExpanded ? <XIcon className="size-5" /> : <PlusIcon className="size-5" />}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-border bg-muted/50 p-5 animate-in slide-down fade-in duration-200">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Items</p>
                      <ul className="divide-y divide-border rounded-2xl border border-border">
                        {txn.items.map((item, i) => (
                          <li key={i} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                            <div>
                              {item.variantLabel && <p className="text-xs text-muted-foreground">{item.variantLabel}</p>}
                              {item.variantPrice !== undefined && item.variantPrice > 0 && (
                                <p className="text-xs text-primary">Variant +{formatIDR(item.variantPrice)}</p>
                              )}
                              <p className="text-xs text-muted-foreground">{item.qty} × {formatIDR(item.unitPrice)}</p>
                              {item.addOns.length > 0 && (
                                <p className="text-xs text-primary">
                                  {item.addOns.map((a) => `${a.label} +${formatIDR(a.price)}`).join(", ")}
                                </p>
                              )}
                              {item.note && <p className="mt-1 text-xs italic text-muted-foreground">&quot;{item.note}&quot;</p>}
                            </div>
                            <p className="font-semibold text-foreground">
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
                      <Separator className="my-4" />
                      <div className="flex flex-col gap-1.5 text-sm">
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
                        <div className="flex justify-between font-bold text-foreground">
                          <span>Total</span>
                          <span>{formatIDR(txn.total)}</span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-foreground">Payment</p>
                        <p className="text-sm text-foreground">{PAYMENT_LABEL[txn.paymentMethod] ?? txn.paymentMethod}</p>

                        <p className="text-sm font-semibold text-foreground">Customer</p>
                        <p className="text-sm text-foreground">{txn.cashierName}</p>

                        <p className="text-sm font-semibold text-foreground">Status History</p>
                        <ol className="relative flex flex-col gap-3 border-l border-border pl-4">
                          {[...txn.statusHistory].sort((a, b) => a.at.localeCompare(b.at)).map((change, i) => (
                            <li key={i} className="relative">
                              <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-card bg-primary" />
                              <p className="text-sm font-semibold text-foreground">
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
                    <div className="mt-4">
                      <Separator />
                      <div className="flex flex-col gap-2 pt-4">
                        <p className="text-sm font-semibold text-foreground">Advance Status</p>
                        <div className="flex flex-wrap gap-2">
                          {nextStatuses.map((next) => (
                            <Button
                              key={next}
                              variant={next === "completed" ? "default" : "outline"}
                              size="sm"
                              disabled={isBusy}
                              onClick={() => advance(txn.id, next)}
                            >
                              {isBusy ? "Saving…" : NEXT_LABEL[next] ?? `Set ${STATUS_LABEL[next]}`}
                            </Button>
                          ))}
                        </div>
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
