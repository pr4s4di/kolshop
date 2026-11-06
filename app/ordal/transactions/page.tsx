"use client";

import { useState } from "react";
import { Button, Card, EmptyState, Field, SectionHeading } from "@/components/ui";
import { ReceiptIcon } from "@/components/icons";
import {
  FULFILLMENT_LABEL,
  Modal,
  NoAccess,
  PAYMENT_LABEL,
  STATUSES,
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
  type Transaction,
  type TransactionStatus,
} from "@/lib/db";
import { formatIDR } from "@/lib/format";

const NEXT_LABEL: Partial<Record<TransactionStatus, string>> = {
  paid: "Mark paid",
  cancelled: "Cancel order",
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Complete order",
};

export default function TransactionsPage() {
  const user = useCurrentUser();
  const canView = user !== null && hasCapability(user, "orders.view");
  const canUpdate = user !== null && hasCapability(user, "orders.updateStatus");

  const [filter, setFilter] = useState<"all" | TransactionStatus>("all");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [, bump] = useState(0);

  if (!canView) return <NoAccess feature="transactions (orders.view)" />;

  const txns = listTransactions(filter === "all" ? undefined : { status: filter });
  const refresh = () => bump((n) => n + 1);
  const detail = txns.find((t) => t.id === detailId) ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading kicker="Ordal" title="Transactions" description="Every order, with a full status trail." />
        <Field label="Filter by status" htmlFor="transactions-filter">
          <select
            id="transactions-filter"
            className="select w-48 cursor-pointer"
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | TransactionStatus)}
          >
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {error && (
        <p className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {txns.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ReceiptIcon className="h-9 w-9" />}
            title="No transactions"
            body="Orders created at the POS will appear here."
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3.5">Number</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Cashier</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {txns.map((t) => (
                <tr key={t.id} className="transition-colors hover:bg-cream-50">
                  <td className="px-5 py-4 font-semibold text-espresso-900">{t.number}</td>
                  <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">{formatDateTime(t.createdAt)}</td>
                  <td className="px-5 py-4 text-muted-foreground">{t.cashierName}</td>
                  <td className="px-5 py-4 font-medium">{formatIDR(t.total)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end">
                      <Button variant="secondary" size="sm" onClick={() => setDetailId(t.id)}>
                        View
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {detail && (
        <TransactionDetailModal
          txn={detail}
          canUpdate={canUpdate}
          actor={user ? { id: user.id, name: user.name } : null}
          onClose={() => setDetailId(null)}
          onUpdated={refresh}
          onError={setError}
        />
      )}
    </div>
  );
}

function TransactionDetailModal({
  txn,
  canUpdate,
  actor,
  onClose,
  onUpdated,
  onError,
}: {
  txn: Transaction;
  canUpdate: boolean;
  actor: { id: string; name: string } | null;
  onClose: () => void;
  onUpdated: () => void;
  onError: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [advanceError, setAdvanceError] = useState("");

  const advance = async (next: TransactionStatus) => {
    if (!actor) return;
    setBusy(true);
    setAdvanceError("");
    const res = updateTransactionStatus(txn.id, next, actor);
    setBusy(false);
    if (!res.ok) {
      setAdvanceError(res.error);
      onError(res.error);
      return;
    }
    onUpdated();
  };

  const nextStatuses = STATUS_TRANSITIONS[txn.status];
  const history = [...txn.statusHistory].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <Modal title={`Order ${txn.number}`} onClose={onClose} className="max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <StatusBadge status={txn.status} />
        <span className="text-xs text-muted-foreground">
          {formatDateTime(txn.createdAt)} · {txn.cashierName}
        </span>
        <span className="ml-auto text-xs font-semibold text-muted-foreground">
          {FULFILLMENT_LABEL[txn.fulfillment] ?? txn.fulfillment} ·{" "}
          {PAYMENT_LABEL[txn.paymentMethod] ?? txn.paymentMethod}
        </span>
      </div>

      <p className="field-label">Items</p>
      <ul className="mb-6 divide-y divide-border rounded-2xl border border-border">
        {txn.items.map((item, i) => (
          <li key={i} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div>
              {item.variantLabel && <p className="text-xs text-muted-foreground">{item.variantLabel}</p>}
              {item.variantPrice !== undefined && item.variantPrice > 0 && (
                <p className="text-xs text-caramel-600">
                  Variant +{formatIDR(item.variantPrice)}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {item.qty} × {formatIDR(item.unitPrice)}
              </p>
              {item.addOns.length > 0 && (
                <p className="text-xs text-caramel-600">
                  {item.addOns.map((a) => `${a.label} +${formatIDR(a.price)}`).join(", ")}
                </p>
              )}
              {item.note && <p className="mt-1 text-xs italic text-muted-foreground">“{item.note}”</p>}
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

      <div className="mb-6 space-y-1.5 border-t border-border pt-4 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal</span>
          <span>{formatIDR(txn.subtotal)}</span>
        </div>
        {txn.taxAmount > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>
              Tax ({txn.taxRatePercent}%{txn.priceIncludesTax ? ", included" : ", added"})
            </span>
            <span>{formatIDR(txn.taxAmount)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-espresso-900">
          <span>Total</span>
          <span>{formatIDR(txn.total)}</span>
        </div>
      </div>

      <p className="field-label">Status history</p>
      <ol className="relative mb-6 space-y-4 border-l border-border pl-5">
        {history.map((change, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-espresso-500" />
            <p className="text-sm font-semibold text-espresso-900">
              {change.from === null ? "Created" : `${STATUS_LABEL[change.from]} → ${STATUS_LABEL[change.to]}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDateTime(change.at)} · {change.byName}
            </p>
          </li>
        ))}
      </ol>

      {canUpdate && nextStatuses.length > 0 && (
        <div>
          <p className="field-label">Advance status</p>
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((next) => (
              <Button key={next} variant="secondary" size="sm" disabled={busy} onClick={() => void advance(next)}>
                {NEXT_LABEL[next] ?? `Set ${STATUS_LABEL[next]}`}
              </Button>
            ))}
          </div>
          {advanceError && <p className="field-error mt-2">{advanceError}</p>}
        </div>
      )}
    </Modal>
  );
}
