"use client";

import { useState } from "react";
import { Card, EmptyState, Field, SectionHeading } from "@/components/ui";
import { hasCapability, listLogs } from "@/lib/db";
import { ACTION_LABEL, ListIcon, NoAccess, formatDateTime, useCurrentUser } from "../_shared";

export default function LogsPage() {
  const user = useCurrentUser();
  const canView = user !== null && hasCapability(user, "logs.view");

  const [actionFilter, setActionFilter] = useState("all");

  if (!canView) return <NoAccess feature="activity logs (logs.view)" />;

  const allLogs = [...listLogs()].sort((a, b) => b.at.localeCompare(a.at));
  const logs = actionFilter === "all" ? allLogs : allLogs.filter((l) => l.action === actionFilter);
  const actions = Array.from(new Set(allLogs.map((l) => l.action))).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading kicker="Ordal" title="Activity logs" description="Every important action across the admin, newest first." />
        <Field label="Filter by action" htmlFor="logs-action-filter">
          <select
            id="logs-action-filter"
            className="select w-56 cursor-pointer"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="all">All actions</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {ACTION_LABEL[a] ?? a}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {logs.length === 0 ? (
        <Card>
          <EmptyState icon={<ListIcon className="h-9 w-9" />} title="No logs" body="No activity matching this filter." />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3.5">Time</th>
                <th className="px-5 py-3.5">Actor</th>
                <th className="px-5 py-3.5">Action</th>
                <th className="px-5 py-3.5">Target</th>
                <th className="px-5 py-3.5">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="align-top transition-colors hover:bg-cream-50">
                  <td className="px-5 py-4 text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(log.at)}</td>
                  <td className="px-5 py-4 font-semibold text-espresso-800">{log.actorName ?? "System"}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-xs font-semibold text-espresso-700">
                      {ACTION_LABEL[log.action] ?? log.action}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">
                    {log.targetType ? `${log.targetType} · ${log.targetId ?? "—"}` : "—"}
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
