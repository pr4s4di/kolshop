"use client";

import { useMemo, useState } from "react";
import { Button, Card, Field, Input, SectionHeading, Textarea } from "@/components/ui";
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          kicker="Ordal"
          title="Settings"
          description="Business details, tax, and fulfillment options."
        />
        <Button onClick={save}>Save settings</Button>
      </div>

      {error && (
        <p className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-2xl border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">
          Settings saved.
        </p>
      )}

      <Card className="space-y-5">
        <h2 className="font-display text-xl font-semibold text-espresso-900">Business</h2>
        <Field label="Business name" htmlFor="settings-business-name" error={nameError}>
          <Input
            id="settings-business-name"
            value={form.businessName}
            invalid={Boolean(nameError)}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            placeholder="KolShop"
          />
        </Field>
      </Card>

      <Card className="space-y-5">
        <h2 className="font-display text-xl font-semibold text-espresso-900">Tax</h2>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-espresso-800">
          <input
            type="checkbox"
            checked={form.priceIncludesTax}
            onChange={(e) => setForm({ ...form, priceIncludesTax: e.target.checked })}
            className="h-4 w-4 accent-espresso-500"
          />
          Prices include tax
        </label>
        <Field label="Tax rate (%)" htmlFor="settings-tax-rate" hint={taxHint} error={rateError}>
          <Input
            id="settings-tax-rate"
            type="number"
            min={0}
            max={100}
            step={0.5}
            value={form.taxRatePercent}
            invalid={Boolean(rateError)}
            onChange={(e) => setForm({ ...form, taxRatePercent: e.target.valueAsNumber })}
            placeholder="0"
          />
        </Field>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-espresso-900">Fulfillment</h2>
        <p className="text-sm text-muted-foreground">Choose which ordering methods the POS can accept.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-background p-4 text-sm font-semibold text-espresso-800">
            <input
              type="checkbox"
              checked={form.deliveryEnabled}
              disabled={!form.pickupEnabled}
              onChange={(e) => setForm({ ...form, deliveryEnabled: e.target.checked })}
              className="h-4 w-4 accent-espresso-500"
            />
            Delivery
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-background p-4 text-sm font-semibold text-espresso-800">
            <input
              type="checkbox"
              checked={form.pickupEnabled}
              disabled={!form.deliveryEnabled}
              onChange={(e) => setForm({ ...form, pickupEnabled: e.target.checked })}
              className="h-4 w-4 accent-espresso-500"
            />
            Pickup
          </label>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-xl font-semibold text-espresso-900">Receipt footer</h2>
        <Field label="Footer text" htmlFor="settings-receipt-footer">
          <Textarea
            id="settings-receipt-footer"
            rows={3}
            value={form.receiptFooter}
            onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
            placeholder="Thanks for visiting!"
          />
        </Field>
      </Card>

      <Card className="space-y-4 border-destructive/30">
        <h2 className="font-display text-xl font-semibold text-espresso-900">Danger zone</h2>
        <p className="text-sm text-muted-foreground">
          Re-seed the database with default categories, products, and the master user.
          This will not delete existing data — it only fills in missing records.
        </p>
        <Button variant="secondary" onClick={async () => {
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
      </Card>
    </div>
  );
}