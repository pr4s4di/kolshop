"use client";

import { useState } from "react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SectionHeading } from "@/components/section-heading";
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
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading kicker="Ordal" title="Transactions" description="Every order, with a full status trail." />
        <Field className="w-full sm:w-48 sm:shrink-0">
          <FieldLabel htmlFor="transactions-filter">Filter by status</FieldLabel>
          <NativeSelect
            id="transactions-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | TransactionStatus)}
          >
            <NativeSelectOption value="all">All statuses</NativeSelectOption>
            {STATUSES.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {STATUS_LABEL[s]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {txns.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ReceiptIcon />
              </EmptyMedia>
              <EmptyTitle>No transactions</EmptyTitle>
              <EmptyDescription>Orders created at the POS will appear here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <Card>
          <Table className="responsive-table min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Cashier</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {txns.map((t) => (
                <TableRow key={t.id}>
                  <TableCell data-label="Number" className="font-semibold">
                    {t.number}
                  </TableCell>
                  <TableCell data-label="Date" className="text-muted-foreground">
                    {formatDateTime(t.createdAt)}
                  </TableCell>
                  <TableCell data-label="Cashier" className="whitespace-normal text-muted-foreground">
                    {t.cashierName}
                  </TableCell>
                  <TableCell data-label="Total" className="font-medium">
                    {formatIDR(t.total)}
                  </TableCell>
                  <TableCell data-label="Status">
                    <StatusBadge status={t.status} />
                  </TableCell>
                  <TableCell data-label="Actions">
                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" onClick={() => setDetailId(t.id)}>
                        View
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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

      <p className="text-sm font-semibold text-foreground">Items</p>
      <ul className="mb-6 divide-y divide-border rounded-2xl border border-border">
        {txn.items.map((item, i) => (
          <li key={i} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div>
              {item.variantLabel && <p className="text-xs text-muted-foreground">{item.variantLabel}</p>}
              {item.variantPrice !== undefined && item.variantPrice > 0 && (
                <p className="text-xs text-primary">
                  Variant +{formatIDR(item.variantPrice)}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {item.qty} × {formatIDR(item.unitPrice)}
              </p>
              {item.addOns.length > 0 && (
                <p className="text-xs text-primary">
                  {item.addOns.map((a) => `${a.label} +${formatIDR(a.price)}`).join(", ")}
                </p>
              )}
              {item.note && <p className="mt-1 text-xs italic text-muted-foreground">“{item.note}”</p>}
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

      <Separator />
      <div className="mb-6 flex flex-col gap-1.5 pt-4 text-sm">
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
        <div className="flex justify-between font-bold text-foreground">
          <span>Total</span>
          <span>{formatIDR(txn.total)}</span>
        </div>
      </div>

      <p className="text-sm font-semibold text-foreground">Status history</p>
      <ol className="relative mb-6 flex flex-col gap-4 border-l border-border pl-5">
        {history.map((change, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-card bg-primary" />
            <p className="text-sm font-semibold text-foreground">
              {change.from === null ? "Created" : `${STATUS_LABEL[change.from]} → ${STATUS_LABEL[change.to]}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDateTime(change.at)} · {change.byName}
            </p>
          </li>
        ))}
      </ol>

      {canUpdate && nextStatuses.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-foreground">Advance status</p>
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((next) => (
              <Button key={next} variant="outline" size="sm" disabled={busy} onClick={() => void advance(next)}>
                {NEXT_LABEL[next] ?? `Set ${STATUS_LABEL[next]}`}
              </Button>
            ))}
          </div>
          {advanceError && <FieldError className="mt-2">{advanceError}</FieldError>}
        </div>
      )}
    </Modal>
  );
}
