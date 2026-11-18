"use client";

import type { ReactNode } from "react";
import { SectionHeading } from "@/components/section-heading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ClockIcon, ReceiptIcon, StoreIcon } from "@/components/icons";
import { hasCapability, listLogs, listTransactions } from "@/lib/db";
import { formatIDR } from "@/lib/format";
import { ACTION_LABEL, NoAccess, formatDateTime, useCurrentUser } from "./_shared";

export default function OrdalDashboardPage() {
  const user = useCurrentUser();
  const canOrders = user !== null && hasCapability(user, "orders.view");
  const canLogs = user !== null && hasCapability(user, "logs.view");

  const now = new Date();
  const isToday = (iso: string) => {
    const d = new Date(iso);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };

  const txns = canOrders ? listTransactions() : [];
  const todays = txns.filter((t) => isToday(t.createdAt) && t.status !== "cancelled");
  const revenue = todays.reduce((sum, t) => sum + t.total, 0);
  const ordersToday = todays.length;
  const activeOrders = txns.filter((t) => ["pending", "paid", "preparing", "ready"].includes(t.status)).length;

  const logs = canLogs
    ? [...listLogs()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
    : [];

  return (
    <div className="flex flex-col gap-8">
      <SectionHeading kicker="Ordal" title="Dashboard" description="A quick look at today's business." />

      {canOrders ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard icon={<StoreIcon className="size-5" />} label="Revenue today" value={formatIDR(revenue)} />
          <StatCard icon={<ReceiptIcon className="size-5" />} label="Orders today" value={String(ordersToday)} />
          <StatCard icon={<ClockIcon className="size-5" />} label="Active orders" value={String(activeOrders)} />
        </div>
      ) : (
        <Card>
          <NoAccess feature="orders and revenue stats (orders.view)" />
        </Card>
      )}

      <div>
        <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Recent activity</h2>
        {canLogs ? (
          logs.length === 0 ? (
            <Card>
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ClockIcon />
                  </EmptyMedia>
                  <EmptyTitle>No activity yet</EmptyTitle>
                  <EmptyDescription>Actions across the admin will show up here.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            </Card>
          ) : (
            <Card>
              <CardContent>
                <ul className="divide-y divide-border">
                  {logs.map((log) => (
                    <li key={log.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5 text-sm">
                      <span className="text-xs text-muted-foreground">{formatDateTime(log.at)}</span>
                      <span className="font-semibold text-foreground">{log.actorName ?? "System"}</span>
                      <Badge variant="secondary">{ACTION_LABEL[log.action] ?? log.action}</Badge>
                      <span className="ml-auto text-xs text-muted-foreground">{log.detail}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )
        ) : (
          <Card>
            <NoAccess feature="activity logs (logs.view)" />
          </Card>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted-foreground">{label}</p>
          <span className="grid size-10 place-items-center rounded-full bg-muted text-foreground">{icon}</span>
        </div>
        <p className="font-display text-3xl font-semibold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
