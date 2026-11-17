"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SectionHeading } from "@/components/section-heading";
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading kicker="Ordal" title="Activity logs" description="Every important action across the admin, newest first." />
        <Field className="w-full sm:w-56 sm:shrink-0">
          <FieldLabel htmlFor="logs-action-filter">Filter by action</FieldLabel>
          <NativeSelect
            id="logs-action-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <NativeSelectOption value="all">All actions</NativeSelectOption>
            {actions.map((a) => (
              <NativeSelectOption key={a} value={a}>
                {ACTION_LABEL[a] ?? a}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      {logs.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ListIcon />
              </EmptyMedia>
              <EmptyTitle>No logs</EmptyTitle>
              <EmptyDescription>No activity matching this filter.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <Card>
          <Table className="responsive-table min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Detail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id} className="align-top">
                  <TableCell data-label="Time" className="text-xs text-muted-foreground">
                    {formatDateTime(log.at)}
                  </TableCell>
                  <TableCell data-label="Actor" className="whitespace-normal font-semibold">
                    {log.actorName ?? "System"}
                  </TableCell>
                  <TableCell data-label="Action">
                    <Badge variant="secondary">{ACTION_LABEL[log.action] ?? log.action}</Badge>
                  </TableCell>
                  <TableCell data-label="Target" className="whitespace-normal text-muted-foreground">
                    {log.targetType ? `${log.targetType} · ${log.targetId ?? "—"}` : "—"}
                  </TableCell>
                  <TableCell data-label="Detail" className="whitespace-normal text-muted-foreground">
                    {log.detail}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
