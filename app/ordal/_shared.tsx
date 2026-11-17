"use client";

import { useSyncExternalStore } from "react";
import type { ReactNode, SVGProps } from "react";
import { getSession, getUsers, type Session, type TransactionStatus, type User } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { CupIcon } from "@/components/icons";

/* ------------------------------------------------------------------ */
/* Session store — wraps db getSession() so components can subscribe   */
/* ------------------------------------------------------------------ */

type Listener = () => void;

const listeners = new Set<Listener>();
let snapshot: Session = null;

function readSession(): Session {
  if (typeof window === "undefined") return null;
  try {
    const next = getSession();
    if (!next) return null;
    if (snapshot && snapshot.userId === next.userId && snapshot.loginAt === next.loginAt) return snapshot;
    return next;
  } catch {
    return snapshot;
  }
}

export function subscribeToSession(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSessionSnapshot(): Session {
  const next = readSession();
  if (next !== snapshot) snapshot = next;
  return snapshot;
}

// Call after login()/logout() so same-tab subscribers re-render.
export function notifySessionChanged(): void {
  snapshot = readSession();
  for (const listener of listeners) listener();
}

export function useCurrentUser(): User | null {
  const session = useSyncExternalStore(subscribeToSession, getSessionSnapshot, () => null);
  if (!session) return null;
  try {
    return getUsers().find((u) => u.id === session.userId) ?? null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Formatting & shared constants                                       */
/* ------------------------------------------------------------------ */

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export const STATUSES: TransactionStatus[] = ["pending", "paid", "preparing", "ready", "completed", "cancelled"];

export const STATUS_LABEL: Record<TransactionStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const STATUS_BADGE: Record<TransactionStatus, string> = {
  pending: "border-border bg-muted text-foreground",
  paid: "border-primary/30 bg-primary/10 text-primary",
  preparing: "border-border bg-secondary text-secondary-foreground",
  ready: "border-primary/40 bg-primary/15 text-primary",
  completed: "border-success/40 bg-success/10 text-success",
  cancelled: "border-destructive/40 bg-destructive/10 text-destructive",
};

export const PAYMENT_LABEL: Record<string, string> = {
  cash: "Cash",
  card: "Card",
  qris: "QRIS",
};
export const FULFILLMENT_LABEL: Record<string, string> = {
  delivery: "Delivery",
  pickup: "Pickup",
};

export const ACTION_LABEL: Record<string, string> = {
  "user.login": "User login",
  "user.login_failed": "Failed login",
  "user.logout": "User logout",
  "user.create": "User created",
  "user.update": "User updated",
  "user.delete": "User deleted",
  "product.create": "Product created",
  "product.update": "Product updated",
  "product.delete": "Product deleted",
  "transaction.create": "Order created",
  "transaction.status_change": "Order status changed",
  "category.create": "Category created",
  "category.update": "Category updated",
  "category.delete": "Category deleted",
  "settings.update": "Settings updated",
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const dotClass = {
    pending: "bg-muted-foreground",
    paid: "bg-primary",
    preparing: "bg-primary/60",
    ready: "bg-primary",
    completed: "bg-success",
    cancelled: "bg-destructive",
  }[status];
  return (
    <Badge variant="outline" className={cn("gap-1.5 capitalize", STATUS_BADGE[status])}>
      <span className={cn("size-1.5 rounded-full", dotClass)} />
      {STATUS_LABEL[status]}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Extra icons (same inline stroke style as components/icons)          */
/* ------------------------------------------------------------------ */

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      <circle cx="12" cy="15.5" r="1.2" />
    </Base>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" />
      <path d="M16 5.2a3.5 3.5 0 0 1 0 5.6M18.5 14.6c1.6.8 2.7 2.4 3 4.4" />
    </Base>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Base>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </Base>
  );
}

export function EditIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Base>
  );
}

export function QrisIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </Base>
  );
}
export function CogIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </Base>
  );
}

/* ------------------------------------------------------------------ */
/* Shared UI pieces                                                    */
/* ------------------------------------------------------------------ */

export function Modal({
  title,
  onClose,
  children,
  className,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  // The dialog owns its own max-width from the `sm` breakpoint up, so a caller
  // asking for a wider panel gets the matching breakpoint width instead.
  const widthClass = className?.includes("max-w-3xl") ? "sm:max-w-3xl" : "sm:max-w-2xl";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className={cn("max-h-[85vh] overflow-y-auto", widthClass, className)}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-semibold">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function NoAccess({ feature }: { feature: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LockIcon />
        </EmptyMedia>
        <EmptyTitle>No access</EmptyTitle>
        <EmptyDescription>
          {`Your account doesn't have permission to manage ${feature}. Ask a Master user to grant you the needed capability.`}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
          <CupIcon className="size-6" />
        </span>
        <p className="text-sm text-muted-foreground">Loading admin…</p>
      </div>
    </div>
  );
}
