"use client";

import { useMemo, useState } from "react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SectionHeading } from "@/components/section-heading";
import { NoAccess, useCurrentUser } from "../_shared";
import { getSettings, hasCapability, updateSettings, initDb, type Settings } from "@/lib/db";

export default function SettingsPage() {
  const user = useCurrentUser();
  const canManage = user !== null && hasCapability(user, "settings.manage");

  const [form, setForm] = useState<Settings>(() => getSettings());
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [nameError, setNameError] = useState("");

  const rateError = useMemo(() => {
    if (!Number.isFinite(form.taxRatePercent)) return "Tax rate must be a number.";
    if (form.taxRatePercent < 0 || form.taxRatePercent > 100) return "Tax rate must be between 0 and 100.";
    return "";
  }, [form.taxRatePercent]);

  if (!canManage) return <NoAccess feature="settings (settings.manage)" />;

  const save = () => {
    setError("");
    setSuccess(false);
    if (!form.businessName.trim()) {
      setNameError("Business name is required.");
      return;
    }
    setNameError("");
    const res = updateSettings(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm(res.value);
    setSuccess(true);
  };

  const taxHint = form.priceIncludesTax
    ? "Tax is included in the menu prices, so the POS total stays unchanged and the tax portion is itemized."
    : "Tax is added on top of the subtotal at the register.";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          kicker="Ordal"
          title="Settings"
          description="Business details, tax, and fulfillment options."
        />
        <Button onClick={save}>Save settings</Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}
      {success && (
        <Alert role="status" className="border-success/40">
          <AlertTitle className="text-success">Settings saved.</AlertTitle>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Business</CardTitle>
        </CardHeader>
        <CardContent>
          <Field data-invalid={nameError ? true : undefined}>
            <FieldLabel htmlFor="settings-business-name">Business name</FieldLabel>
            <Input
              id="settings-business-name"
              value={form.businessName}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "settings-business-name-error" : undefined}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              placeholder="KolShop"
            />
            {nameError ? (
              <FieldError id="settings-business-name-error">{nameError}</FieldError>
            ) : null}
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tax</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field orientation="horizontal">
              <Checkbox
                id="settings-price-includes-tax"
                checked={form.priceIncludesTax}
                onCheckedChange={(checked) => setForm({ ...form, priceIncludesTax: checked })}
              />
              <FieldLabel htmlFor="settings-price-includes-tax" className="font-semibold">
                Prices include tax
              </FieldLabel>
            </Field>

            <Field data-invalid={rateError ? true : undefined}>
              <FieldLabel htmlFor="settings-tax-rate">Tax rate (%)</FieldLabel>
              <Input
                id="settings-tax-rate"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={form.taxRatePercent}
                aria-invalid={rateError ? true : undefined}
                aria-describedby={rateError ? "settings-tax-rate-error" : "settings-tax-rate-hint"}
                onChange={(e) => setForm({ ...form, taxRatePercent: e.target.valueAsNumber })}
                placeholder="0"
              />
              {rateError ? (
                <FieldError id="settings-tax-rate-error">{rateError}</FieldError>
              ) : (
                <FieldDescription id="settings-tax-rate-hint">{taxHint}</FieldDescription>
              )}
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fulfillment</CardTitle>
          <CardDescription>Choose which ordering methods the POS can accept.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              orientation="horizontal"
              className="cursor-pointer rounded-2xl border border-border p-4"
            >
              <Checkbox
                id="settings-delivery"
                checked={form.deliveryEnabled}
                disabled={!form.pickupEnabled}
                onCheckedChange={(checked) => setForm({ ...form, deliveryEnabled: checked })}
              />
              <FieldLabel htmlFor="settings-delivery" className="font-semibold">
                Delivery
              </FieldLabel>
            </Field>
            <Field
              orientation="horizontal"
              className="cursor-pointer rounded-2xl border border-border p-4"
            >
              <Checkbox
                id="settings-pickup"
                checked={form.pickupEnabled}
                disabled={!form.deliveryEnabled}
                onCheckedChange={(checked) => setForm({ ...form, pickupEnabled: checked })}
              />
              <FieldLabel htmlFor="settings-pickup" className="font-semibold">
                Pickup
              </FieldLabel>
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Receipt footer</CardTitle>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel htmlFor="settings-receipt-footer">Footer text</FieldLabel>
            <Textarea
              id="settings-receipt-footer"
              rows={3}
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              placeholder="Thanks for visiting!"
            />
          </Field>
        </CardContent>
      </Card>

      <Card className="ring-destructive/30">
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Re-seed the database with default categories, products, and the master user.
            This will not delete existing data — it only fills in missing records.
          </p>
          <Button variant="outline" className="mt-4" onClick={async () => {
            try {
              await initDb();
              setSuccess(true);
              setError("");
              setTimeout(() => setSuccess(false), 3000);
            } catch (err) {
              console.error("[KolShop] Manual re-seed failed:", err);
              setError("Failed to re-seed database. Check console for details.");
            }
          }}>
            Re-seed database
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
