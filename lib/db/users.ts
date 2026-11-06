import { createLocalStore } from "../local-store";
import { logAction } from "./logs";
import { sessionStore } from "./session";
import type { CapabilityId, Result, Role, User } from "./types";

const USERS_KEY = "kolshop.db.users";

const CAPABILITY_IDS: readonly CapabilityId[] = [
  "products.manage",
  "users.manage",
  "orders.view",
  "orders.updateStatus",
  "pos.create",
  "logs.view",
];

function isCapabilityId(v: unknown): v is CapabilityId {
  return typeof v === "string" && (CAPABILITY_IDS as readonly string[]).includes(v);
}

function isValidUser(v: unknown): v is User {
  if (typeof v !== "object" || v === null) return false;
  const u = v as Record<string, unknown>;
  return (
    typeof u.id === "string" &&
    typeof u.name === "string" &&
    typeof u.email === "string" &&
    typeof u.passwordHash === "string" &&
    (u.role === "master" || u.role === "staff") &&
    Array.isArray(u.capabilities) && u.capabilities.every(isCapabilityId) &&
    typeof u.active === "boolean" &&
    typeof u.createdAt === "string" &&
    typeof u.updatedAt === "string" &&
    (u.lastLoginAt === null || typeof u.lastLoginAt === "string")
  );
}

function parseUsers(raw: string | null): User[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidUser);
  } catch {
    return [];
  }
}

export const usersStore = createLocalStore<User[]>(USERS_KEY, parseUsers, []);

async function sha256Hex(plain: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPassword(plain: string): Promise<string> {
  return sha256Hex(plain);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return (await sha256Hex(plain)) === hash;
}

export function getUsers(): User[] {
  return [...usersStore.getSnapshot()];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The logged-in user (if any), used as the actor for audit-log entries. */
export function getCurrentActor(): { id: string; name: string } | null {
  const session = sessionStore.getSnapshot();
  if (!session) return null;
  const user = usersStore.getSnapshot().find((u) => u.id === session.userId);
  return user ? { id: user.id, name: user.name } : null;
}

function actor() {
  const a = getCurrentActor();
  return { actorId: a?.id ?? null, actorName: a?.name ?? null };
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
  capabilities: CapabilityId[];
}): Promise<Result<User>> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) return { ok: false, error: "name is required" };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "invalid email address" };
  if (input.password.length < 8) return { ok: false, error: "password must be at least 8 characters" };
  const users = usersStore.getSnapshot();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: "email already exists" };
  }
  const now = new Date().toISOString();
  const user: User = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: await hashPassword(input.password),
    role: input.role,
    capabilities: input.role === "master" ? [] : [...input.capabilities],
    active: true,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };
  usersStore.write([...users, user]);
  logAction({
    ...actor(),
    action: "user.create",
    targetType: "user",
    targetId: user.id,
    detail: `Created ${user.role} "${user.name}" <${user.email}>`,
  });
  return { ok: true, value: user };
}

export async function updateUser(
  id: string,
  patch: {
    name?: string;
    role?: Role;
    capabilities?: CapabilityId[];
    active?: boolean;
    password?: string;
  },
): Promise<Result<User>> {
  const users = usersStore.getSnapshot();
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return { ok: false, error: "user not found" };
  const user = users[index];
  const masters = users.filter((u) => u.role === "master");
  const nextRole = patch.role ?? user.role;
  const isMaster = user.role === "master";

  if (nextRole === "master" && patch.capabilities !== undefined && patch.capabilities.length > 0) {
    return { ok: false, error: "master cannot be assigned capabilities" };
  }
  if (isMaster && nextRole === "staff" && masters.length === 1) {
    return { ok: false, error: "cannot change the last master's role" };
  }
  if (isMaster && patch.active === false && masters.length === 1) {
    return { ok: false, error: "cannot deactivate the last master" };
  }

  const now = new Date().toISOString();
  const passwordHash = patch.password !== undefined ? await hashPassword(patch.password) : user.passwordHash;
  const updated: User = {
    ...user,
    name: (patch.name !== undefined && patch.name.trim()) || user.name,
    role: nextRole,
    capabilities: nextRole === "master" ? [] : (patch.capabilities ?? user.capabilities),
    active: patch.active ?? user.active,
    passwordHash,
    updatedAt: now,
  };
  const copy = [...users];
  copy[index] = updated;
  usersStore.write(copy);
  logAction({
    ...actor(),
    action: "user.update",
    targetType: "user",
    targetId: id,
    detail: `Updated user "${updated.name}" <${updated.email}>`,
  });
  return { ok: true, value: updated };
}

export function deleteUser(id: string): Result<User> {
  const users = usersStore.getSnapshot();
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return { ok: false, error: "user not found" };
  const user = users[index];
  const masters = users.filter((u) => u.role === "master");
  if (user.role === "master" && masters.length === 1) {
    return { ok: false, error: "cannot delete the last master" };
  }
  const copy = users.filter((u) => u.id !== id);
  usersStore.write(copy);
  logAction({
    ...actor(),
    action: "user.delete",
    targetType: "user",
    targetId: id,
    detail: `Deleted user "${user.name}" <${user.email}>`,
  });
  return { ok: true, value: user };
}

export async function login(email: string, password: string): Promise<Result<User>> {
  const users = usersStore.getSnapshot();
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  const now = new Date().toISOString();
  const fail = (targetId: string | null) => {
    logAction({
      actorId: null,
      actorName: email.trim(),
      action: "user.login_failed",
      targetType: "user",
      targetId,
      detail: `Failed login attempt for ${email.trim()}`,
    });
  };
  if (!user) {
    fail(null);
    return { ok: false, error: "invalid credentials" };
  }
  if (!user.active) {
    fail(user.id);
    return { ok: false, error: "invalid credentials" };
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    fail(user.id);
    return { ok: false, error: "invalid credentials" };
  }
  const updated: User = { ...user, lastLoginAt: now, updatedAt: now };
  usersStore.write(users.map((u) => (u.id === user.id ? updated : u)));
  sessionStore.write({ userId: user.id, loginAt: now });
  logAction({
    actorId: user.id,
    actorName: user.name,
    action: "user.login",
    targetType: "user",
    targetId: user.id,
    detail: `${user.name} logged in`,
  });
  return { ok: true, value: updated };
}

export function hasCapability(user: User | null, cap: CapabilityId): boolean {
  if (!user) return false;
  if (user.role === "master") return true;
  return user.capabilities.includes(cap);
}
