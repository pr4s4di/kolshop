import { createLocalStore } from "../local-store";
import { logAction } from "./logs";
import { getCurrentActor } from "./users";
import type { Result, Settings } from "./types";

const SETTINGS_KEY = "kolshop.db.settings";

export const DEFAULT_SETTINGS: Settings = {
  businessName: "KolShop",
  taxRatePercent: 0,
  priceIncludesTax: false,
  deliveryEnabled: false,
  pickupEnabled: true,
  receiptFooter: "",
};

function normalizeSettings(raw: string | null): Settings {
  const d = DEFAULT_SETTINGS;
  if (raw === null) return { ...d };
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return { ...d };
  }
  if (typeof v !== "object" || v === null) return { ...d };
  const s = v as Record<string, unknown>;
  const rate =
    typeof s.taxRatePercent === "number" && Number.isFinite(s.taxRatePercent)
      ? Math.min(100, Math.max(0, s.taxRatePercent))
      : d.taxRatePercent;
  return {
    businessName: typeof s.businessName === "string" ? s.businessName : d.businessName,
    taxRatePercent: rate,
    priceIncludesTax: typeof s.priceIncludesTax === "boolean" ? s.priceIncludesTax : d.priceIncludesTax,
    deliveryEnabled: typeof s.deliveryEnabled === "boolean" ? s.deliveryEnabled : d.deliveryEnabled,
    pickupEnabled: typeof s.pickupEnabled === "boolean" ? s.pickupEnabled : d.pickupEnabled,
    receiptFooter: typeof s.receiptFooter === "string" ? s.receiptFooter : d.receiptFooter,
  };
}
export const settingsStore = createLocalStore<Settings>(SETTINGS_KEY, normalizeSettings, { ...DEFAULT_SETTINGS });

/** True when the settings key is present in localStorage (i.e. seed already ran). */
export function hasPersistedSettings(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SETTINGS_KEY) !== null;
  } catch {
    return false;
  }
}

export function getSettings(): Settings {
  return settingsStore.getSnapshot();
}

export function updateSettings(patch: Partial<Settings>): Result<Settings> {
  const current = getSettings();
  if (patch.businessName !== undefined && !patch.businessName.trim()) {
    return { ok: false, error: "business name is required" };
  }
  let rate = current.taxRatePercent;
  if (patch.taxRatePercent !== undefined) {
    if (!Number.isFinite(patch.taxRatePercent)) {
      return { ok: false, error: "tax rate must be a finite number" };
    }
    rate = Math.min(100, Math.max(0, patch.taxRatePercent));
  }
  const deliveryEnabled = patch.deliveryEnabled ?? current.deliveryEnabled;
  const pickupEnabled = patch.pickupEnabled ?? current.pickupEnabled;
  if (!deliveryEnabled && !pickupEnabled) {
    return { ok: false, error: "at least one fulfillment option must be enabled" };
  }
  const updated: Settings = {
    ...current,
    businessName: patch.businessName !== undefined ? patch.businessName.trim() : current.businessName,
    taxRatePercent: rate,
    priceIncludesTax: patch.priceIncludesTax ?? current.priceIncludesTax,
    deliveryEnabled,
    pickupEnabled,
    receiptFooter: patch.receiptFooter ?? current.receiptFooter,
  };
  settingsStore.write(updated);
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "settings.update",
    targetType: "settings",
    targetId: null,
    detail: settingsDetail(updated, current),
  });
  return { ok: true, value: updated };
}

function settingsDetail(next: Settings, prev: Settings): string {
  const bits: string[] = [];
  if (next.taxRatePercent !== prev.taxRatePercent || next.priceIncludesTax !== prev.priceIncludesTax) {
    bits.push(`tax ${next.taxRatePercent}% ${next.priceIncludesTax ? "included" : "added"}`);
  }
  if (next.deliveryEnabled !== prev.deliveryEnabled || next.pickupEnabled !== prev.pickupEnabled) {
    const ff = [
      next.deliveryEnabled ? "delivery" : "",
      next.pickupEnabled ? "pickup" : "",
    ].filter(Boolean).join("+");
    if (ff) bits.push(ff);
  }
  if (next.businessName !== prev.businessName) bits.push(`business "${next.businessName}"`);
  if (next.receiptFooter !== prev.receiptFooter) bits.push("receipt footer");
  return bits.length ? `Updated settings: ${bits.join(", ")}` : "Updated settings";
}
