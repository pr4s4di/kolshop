"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input } from "@/components/ui";
import { CupIcon } from "@/components/icons";
import { login } from "@/lib/db";
import { notifySessionChanged } from "../_shared";

export default function OrdalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await login(email.trim(), password);
    if (res.ok) {
      notifySessionChanged();
      router.replace("/ordal");
    } else {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Card className="p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-espresso-900 text-cream-50 shadow-sm">
            <CupIcon className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-espresso-900">Ordal Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to manage KolShop</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email" htmlFor="ordal-login-email">
            <Input
              id="ordal-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@kolshop.local"
              autoComplete="email"
              required
            />
          </Field>
          <Field label="Password" htmlFor="ordal-login-password">
            <Input
              id="ordal-login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </Field>

          {error && <p className="field-error">{error}</p>}

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 rounded-2xl bg-cream-100 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          Demo credentials: <code className="font-bold text-espresso-800">owner@kolshop.local</code> /{" "}
          <code className="font-bold text-espresso-800">kolshop123</code>
        </p>
      </Card>
    </main>
  );
}
