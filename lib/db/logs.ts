import { createLocalStore } from "../local-store";
import type { ActivityLog, LogAction } from "./types";

const LOGS_KEY = "kolshop.db.logs";

const LOG_ACTIONS: readonly LogAction[] = [
  "user.login", "user.login_failed", "user.logout",
  "user.create", "user.update", "user.delete",
  "product.create", "product.update", "product.delete",
  "transaction.create", "transaction.status_change",
  "category.create", "category.update", "category.delete",
  "settings.update",
];
const TARGET_TYPES: readonly (ActivityLog["targetType"])[] = ["user", "product", "transaction", "session", "category", "settings", null];

function isValidLog(v: unknown): v is ActivityLog {
  if (typeof v !== "object" || v === null) return false;
  const l = v as Record<string, unknown>;
  return (
    typeof l.id === "string" &&
    typeof l.at === "string" &&
    (l.actorId === null || typeof l.actorId === "string") &&
    (l.actorName === null || typeof l.actorName === "string") &&
    typeof l.action === "string" && (LOG_ACTIONS as readonly string[]).includes(l.action) &&
    ((l.targetType === null && (TARGET_TYPES as readonly unknown[]).includes(null)) ||
      typeof l.targetType === "string") &&
    (l.targetId === null || typeof l.targetId === "string") &&
    typeof l.detail === "string"
  );
}

function parseLogs(raw: string | null): ActivityLog[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidLog);
  } catch {
    return [];
  }
}

export const logsStore = createLocalStore<ActivityLog[]>(LOGS_KEY, parseLogs, []);

/** Newest first. */
export function listLogs(): ActivityLog[] {
  return [...logsStore.getSnapshot()];
}

export function logAction(input: {
  actorId: string | null;
  actorName: string | null;
  action: LogAction;
  targetType: ActivityLog["targetType"];
  targetId: string | null;
  detail: string;
}): void {
  const entry: ActivityLog = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    actorId: input.actorId,
    actorName: input.actorName,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    detail: input.detail,
  };
  logsStore.write([entry, ...logsStore.getSnapshot()]);
}
