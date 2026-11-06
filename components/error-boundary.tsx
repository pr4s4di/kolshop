"use client";

import { Component, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * Tiny client-side error boundary: renders a friendly fallback instead of a
 * white screen when a subtree throws (e.g. a malformed localStorage payload).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("KolShop error boundary caught an error:", error);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}

function ErrorFallback() {
  const { dict } = useLocale();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-2xl font-semibold text-espresso-900">
        {dict.errorBoundary.title}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {dict.errorBoundary.body}
      </p>
    </main>
  );
}
