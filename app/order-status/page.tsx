"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Input, cn } from "@/components/ui";
import { useLocale } from "@/lib/i18n";
import { CheckIcon, ClockIcon, StoreIcon } from "@/components/icons";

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

export default function OrderStatusPage() {
  const { locale, dict } = useLocale();
  const [orderNumber, setOrderNumber] = useState("");
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [revealed, setRevealed] = useState(0);
  const [acceptedAt, setAcceptedAt] = useState("");

  useEffect(() => {
    if (phase !== "loading") return;
    const t = window.setTimeout(() => {
      setAcceptedAt(new Date().toISOString());
      setRevealed(1);
      setPhase("done");
    }, SEARCH_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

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
    setPhase("loading");
    setRevealed(0);
    setOrderNumber(value);
  };

  const reset = () => {
    setPhase("idle");
    setRevealed(0);
    setOrderNumber("");
    setError("");
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
      <div className="card w-full p-8 sm:p-10">
        <p className="section-kicker">{dict.orderStatus.kicker}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-espresso-900">
          {dict.orderStatus.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {dict.orderStatus.subtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <Input
              value={orderNumber}
              onChange={(e) => {
                setOrderNumber(e.target.value);
                if (error) setError("");
              }}
              placeholder={dict.orderStatus.placeholder}
              invalid={!!error}
              disabled={phase !== "idle"}
              aria-label={dict.orderStatus.orderNumberAria}
              maxLength={32}
              autoComplete="off"
            />
            {error && <p className="field-error">{error}</p>}
          </div>
          <Button type="submit" size="lg" disabled={phase !== "idle"} className="sm:mt-0">
            {dict.orderStatus.trackButton}
          </Button>
        </form>

        {phase !== "idle" && (
          <div className="mt-8 border-t border-espresso-100 pt-8">
            {phase === "loading" && (
              <div className="flex flex-col items-center gap-3 rounded-2xl bg-cream-100 px-6 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-espresso-300 border-t-espresso-700" />
                </span>
                <p className="text-sm font-semibold text-espresso-800">
                  {dict.orderStatus.loadingTitle.replace("{number}", orderNumber)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {dict.orderStatus.loadingBody}
                </p>
              </div>
            )}

            {phase === "done" && (
              <>
                <div className="inline-flex flex-col items-center gap-1 rounded-full border border-espresso-200 bg-cream-50 px-6 py-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {dict.orderStatus.orderNumberLabel}
                  </span>
                  <span className="font-display text-lg font-semibold text-caramel-600">
                    {orderNumber}
                  </span>
                </div>

                <div className="relative mt-10">
                  <span
                    aria-hidden
                    className="absolute left-[1.375rem] top-14 bottom-10 w-px bg-espresso-200"
                  />
                  <ol
                    className="space-y-8"
                    role="status"
                    aria-live="polite"
                    aria-label={dict.orderStatus.timelineAria}
                  >
                    {STEPS.map(({ id, titleKey, bodyKey, Icon }, i) => {
                      const isShown = i < revealed;
                      return (
                        <li key={id} className="relative flex gap-4">
                          <span
                            className={cn(
                              "grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                              isShown
                                ? "border-espresso-500 bg-espresso-500 text-white"
                                : "border-espresso-200 bg-white text-espresso-300",
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <div className="pt-1.5">
                            <p
                              className={cn(
                                "font-semibold transition-colors duration-300",
                                isShown ? "text-espresso-900" : "text-muted-foreground",
                              )}
                            >
                              {dict.orderStatus[titleKey]}
                            </p>
                            <p className="text-sm text-muted-foreground">{dict.orderStatus[bodyKey]}</p>
                            {id === "accepted" && isShown && (
                              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3 py-1 text-xs font-medium text-espresso-700">
                                <ClockIcon className="h-3.5 w-3.5" />
                                {formatTimestamp(acceptedAt, locale)}
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {revealed === STEPS.length && (
                  <div className="mt-10 rounded-2xl bg-success/10 px-5 py-4 text-sm font-medium text-success">
                    {dict.orderStatus.readyNotice}
                  </div>
                )}

                {revealed === STEPS.length && (
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-6 inline-block text-sm font-semibold text-espresso-600 underline-offset-4 transition hover:text-espresso-900 hover:underline"
                  >
                    {dict.orderStatus.checkAnother}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
