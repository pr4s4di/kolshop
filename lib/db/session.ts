import { createLocalStore } from "../local-store";
import { logAction } from "./logs";
import type { Session } from "./types";

const SESSION_KEY = "kolshop.session";

function parseSession(raw: string | null): Session {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as Record<string, unknown>).userId === "string" &&
      typeof (parsed as Record<string, unknown>).loginAt === "string"
    ) {
      const p = parsed as Record<string, string>;
      return { userId: p.userId, loginAt: p.loginAt };
    }
    return null;
  } catch {
    return null;
  }
}

export const sessionStore = createLocalStore<Session>(SESSION_KEY, parseSession, null);

export function getSession(): Session {
  return sessionStore.getSnapshot();
}

export function logout(): void {
  const session = sessionStore.getSnapshot();
  if (session) {
    logAction({
      actorId: session.userId,
      actorName: null,
      action: "user.logout",
      targetType: "session",
      targetId: session.userId,
      detail: `User ${session.userId} logged out`,
    });
  }
  sessionStore.write(null);
}
