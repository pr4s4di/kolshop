"use client";

import { useEffect } from "react";
import { confirmedStore, loadConfirmedOrder } from "@/lib/order";

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Clears the persisted confirmed order once it is older than 7 days so PII
 * (name, phone, email, address, coordinates) is not kept indefinitely.
 */
export function ConfirmedOrderExpiry() {
  useEffect(() => {
    const confirmed = loadConfirmedOrder();
    if (!confirmed) return;
    const paidAt = Date.parse(confirmed.paidAt);
    if (Number.isFinite(paidAt) && Date.now() - paidAt > MAX_AGE_MS) {
      confirmedStore.write(null);
    }
  }, []);

  return null;
}
