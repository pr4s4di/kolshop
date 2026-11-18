"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
      <Card>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <CupIcon className="size-6" />
            </span>
            <h1 className="mt-3 font-display text-2xl font-semibold text-foreground">Ordal Admin</h1>
            <p className="text-sm text-muted-foreground">Sign in to manage KolShop</p>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="ordal-login-email">Email</FieldLabel>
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
              <Field>
                <FieldLabel htmlFor="ordal-login-password">Password</FieldLabel>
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
              {error ? <FieldError>{error}</FieldError> : null}
            </FieldGroup>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="rounded-2xl bg-muted px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Demo credentials: <code className="font-bold text-foreground">owner@kolshop.local</code> /{" "}
            <code className="font-bold text-foreground">kolshop123</code>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
