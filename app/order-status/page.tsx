"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { SectionHeading } from "@/components/section-heading";
import { useLocale } from "@/lib/i18n";
import { findTransactionByNumber } from "@/lib/db/transactions";
import type { TransactionStatus } from "@/lib/db/types";
import { CheckIcon, ClockIcon, StoreIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
const STEPS = [
  {
    id: "accepted",
    titleKey: "stepAcceptedTitle",
    bodyKey: "stepAcceptedBody",
    Icon: CheckIcon,
  },
  {
    id: "processed",
    titleKey: "stepProcessedTitle",
    bodyKey: "stepProcessedBody",
    Icon: ClockIcon,
  },
  {
    id: "ready",
    titleKey: "stepReadyTitle",
    bodyKey: "stepReadyBody",
    Icon: StoreIcon,
  },
] as const;

type Phase = "idle" | "loading" | "done";

const SEARCH_MS = 1400;
const STEP_DELAY_MS = 5000;

function formatTimestamp(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getStepStatus(status: TransactionStatus, statusHistory: { to: TransactionStatus; at: string }[]) {
  const statusOrder: TransactionStatus[] = ["paid", "preparing", "ready", "completed"];
  const currentIndex = statusOrder.indexOf(status);
  const isCancelled = status === "cancelled";

  return {
    isCancelled,
    accepted: { done: currentIndex >= 0, at: statusHistory.find((h) => h.to === "paid")?.at },
    processed: { done: currentIndex >= 1, at: statusHistory.find((h) => h.to === "preparing")?.at },
    ready: { done: currentIndex >= 2, at: statusHistory.find((h) => h.to === "ready")?.at ?? statusHistory.find((h) => h.to === "completed")?.at },
  };
}

export default function OrderStatusPage() {
  const { locale, dict } = useLocale();
  const [orderNumber, setOrderNumber] = useState("");
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [revealed, setRevealed] = useState(0);
  const [transaction, setTransaction] = useState<{ status: TransactionStatus; statusHistory: { to: TransactionStatus; at: string }[] } | null>(null);

  useEffect(() => {
    if (phase !== "loading") return;
    const t = window.setTimeout(() => {
      const tx = findTransactionByNumber(orderNumber);
      if (!tx) {
        setError(dict.orderStatus.errNotFound);
        setPhase("idle");
        return;
      }
      setTransaction({ status: tx.status, statusHistory: tx.statusHistory });
      setRevealed(1);
      setPhase("done");
    }, SEARCH_MS);
    return () => window.clearTimeout(t);
  }, [phase, orderNumber, dict.orderStatus.errNotFound]);

  useEffect(() => {
    if (phase !== "done") return;
    if (revealed >= STEPS.length) return;
    const t = window.setTimeout(() => setRevealed((r) => r + 1), STEP_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [phase, revealed]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = orderNumber.trim().toUpperCase();
    if (!value) {
      setError(dict.orderStatus.errOrderNumber);
      return;
    }
    setError("");
    setTransaction(null);
    setPhase("loading");
    setRevealed(0);
    setOrderNumber(value);
  };

  const reset = () => {
    setPhase("idle");
    setRevealed(0);
    setOrderNumber("");
    setError("");
    setTransaction(null);
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
      <Card className="w-full">
        <CardContent className="flex flex-col gap-6 py-4">
          <SectionHeading
            kicker={dict.orderStatus.kicker}
            title={dict.orderStatus.title}
            description={dict.orderStatus.subtitle}
          />

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field className="flex-1" data-invalid={error ? true : undefined}>
              <Input
                value={orderNumber}
                onChange={(e) => {
                  setOrderNumber(e.target.value);
                  if (error) setError("");
                }}
                placeholder={dict.orderStatus.placeholder}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "orderNumber-error" : undefined}
                disabled={phase !== "idle"}
                aria-label={dict.orderStatus.orderNumberAria}
                maxLength={32}
                autoComplete="off"
              />
              {error ? <FieldError id="orderNumber-error">{error}</FieldError> : null}
            </Field>
            <Button type="submit" size="lg" disabled={phase !== "idle"} className="sm:mt-0">
              {dict.orderStatus.trackButton}
            </Button>
          </form>

          {phase !== "idle" && (
            <>
              <Separator />
              <div className="flex flex-col gap-8">
                {phase === "loading" && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl bg-muted px-6 py-10 text-center">
                    <span className="grid size-12 place-items-center rounded-full bg-card shadow-sm">
                      <Spinner className="size-5 text-primary" />
                    </span>
                    <p className="text-sm font-semibold text-foreground">
                      {dict.orderStatus.loadingTitle.replace("{number}", orderNumber)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dict.orderStatus.loadingBody}
                    </p>
                  </div>
                )}

                {phase === "done" && transaction && (
                  <>
                    <div className="inline-flex flex-col items-center gap-1 self-start rounded-full border border-border bg-muted/50 px-6 py-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {dict.orderStatus.orderNumberLabel}
                      </span>
                      <span className="font-display text-lg font-semibold text-primary">
                        {orderNumber}
                      </span>
                    </div>

                    <div className="relative">
                      <span
                        aria-hidden
                        className="absolute top-14 bottom-10 left-[1.375rem] w-px bg-border"
                      />
                      <div role="status" aria-live="polite" aria-atomic="false">
                        <ol
                          className="flex flex-col gap-8"
                          aria-label={dict.orderStatus.timelineAria}
                        >
                          {(() => {
                            const stepStatus = getStepStatus(transaction.status, transaction.statusHistory);
                            const stepData = [
                              { id: "accepted", titleKey: "stepAcceptedTitle", bodyKey: "stepAcceptedBody", Icon: CheckIcon, done: stepStatus.accepted.done, at: stepStatus.accepted.at },
                              { id: "processed", titleKey: "stepProcessedTitle", bodyKey: "stepProcessedBody", Icon: ClockIcon, done: stepStatus.processed.done, at: stepStatus.processed.at },
                              { id: "ready", titleKey: "stepReadyTitle", bodyKey: "stepReadyBody", Icon: StoreIcon, done: stepStatus.ready.done, at: stepStatus.ready.at },
                            ] as const;
                            return stepData.map(({ id, titleKey, bodyKey, Icon, done, at }, i) => {
                              const isShown = i < revealed;
                              return (
                                <li key={id} className="relative flex gap-4">
                                  <span
                                    className={cn(
                                      "grid size-11 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                                      isShown && done
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : isShown && !done
                                        ? "animate-pulse border-primary/60 bg-primary/60 text-primary-foreground"
                                        : "border-border bg-card text-muted-foreground/40",
                                    )}
                                  >
                                    <Icon className="size-5" />
                                  </span>
                                  <div className="pt-1.5">
                                    <p
                                      className={cn(
                                        "font-semibold transition-colors duration-300",
                                        isShown && done ? "text-foreground" : isShown && !done ? "text-primary" : "text-muted-foreground",
                                      )}
                                    >
                                      {dict.orderStatus[titleKey]}
                                    </p>
                                    <p className="text-sm text-muted-foreground">{dict.orderStatus[bodyKey]}</p>
                                    {done && at && (
                                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                                        <ClockIcon className="size-3.5" />
                                        {formatTimestamp(at, locale)}
                                      </p>
                                    )}
                                  </div>
                                </li>
                              );
                            });
                          })()}
                        </ol>
                      </div>
                    </div>

                    {transaction.status === "cancelled" && (
                      <Alert variant="destructive">
                        <AlertDescription>
                          {locale === "id" ? "Pesanan ini telah dibatalkan." : "This order has been cancelled."}
                        </AlertDescription>
                      </Alert>
                    )}

                    {revealed === STEPS.length && transaction.status !== "cancelled" && (
                      <Alert role="status" className="border-success/40 bg-success/10 text-sm font-medium text-success">
                        {dict.orderStatus.readyNotice}
                      </Alert>
                    )}

                    {revealed === STEPS.length && (
                      <Button
                        type="button"
                        variant="link"
                        onClick={reset}
                        className="self-start text-muted-foreground"
                      >
                        {dict.orderStatus.checkAnother}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
