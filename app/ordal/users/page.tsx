"use client";

import { useState } from "react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SectionHeading } from "@/components/section-heading";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { EditIcon, Modal, NoAccess, useCurrentUser } from "../_shared";
import {
  CAPABILITIES,
  createUser,
  deleteUser,
  getUsers,
  hasCapability,
  updateUser,
  type CapabilityId,
  type User,
} from "@/lib/db";

type UserFormState = {
  name: string;
  email: string;
  password: string;
  role: "master" | "staff";
  capabilities: CapabilityId[];
  active: boolean;
};

const EMPTY_USER_FORM: UserFormState = {
  name: "",
  email: "",
  password: "",
  role: "staff",
  capabilities: [],
  active: true,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UsersPage() {
  const user = useCurrentUser();
  const canManage = user !== null && hasCapability(user, "users.manage");

  const [modal, setModal] = useState<{ mode: "create" } | { mode: "edit"; user: User } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [, bump] = useState(0);

  if (!canManage) return <NoAccess feature="users (users.manage)" />;

  const users = getUsers();
  const refresh = () => bump((n) => n + 1);
  const activeMasterCount = () => users.filter((u) => u.role === "master" && u.active).length;

  const isSelf = (target: User) => user !== null && target.id === user.id;
  const isLastActiveMaster = (target: User) => target.role === "master" && target.active && activeMasterCount() <= 1;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          kicker="Ordal"
          title="Users"
          description="Team accounts, roles, and capabilities. Masters have every capability."
        />
        <Button onClick={() => setModal({ mode: "create" })}>
          <PlusIcon />
          New user
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {users.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PlusIcon />
              </EmptyMedia>
              <EmptyTitle>No users yet</EmptyTitle>
              <EmptyDescription>Create the first team account to get started.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <Card>
          <Table className="responsive-table min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Capabilities</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const self = isSelf(u);
                const lastMaster = isLastActiveMaster(u);
                return (
                  <TableRow key={u.id}>
                    <TableCell data-label="Name" className="whitespace-normal font-semibold">
                      {u.name}
                    </TableCell>
                    <TableCell data-label="Email" className="whitespace-normal text-muted-foreground">
                      {u.email}
                    </TableCell>
                    <TableCell data-label="Role">
                      {u.role === "master" ? (
                        <Badge className="uppercase tracking-wide">Master</Badge>
                      ) : (
                        <Badge variant="outline" className="uppercase tracking-wide">
                          Staff
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell data-label="Capabilities">
                      <div className="flex max-w-md flex-wrap gap-1.5">
                        {u.role === "master" ? (
                          <Badge variant="secondary">All capabilities</Badge>
                        ) : u.capabilities.length === 0 ? (
                          <span className="text-muted-foreground">None</span>
                        ) : (
                          u.capabilities.map((cap) => (
                            <Badge key={cap} variant="secondary">
                              {cap}
                            </Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell data-label="Status">
                      {u.active ? (
                        <Badge variant="outline" className="border-success/40 text-success">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-muted-foreground">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell data-label="Actions">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setModal({ mode: "edit", user: u })}>
                          <EditIcon />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={self || lastMaster}
                          title={
                            self
                              ? "You cannot delete your own account"
                              : lastMaster
                                ? "Cannot delete the last master"
                                : undefined
                          }
                          onClick={() => setConfirmDelete(u)}
                        >
                          <TrashIcon />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {modal && (
        <UserModal
          state={modal}
          isLastActiveMaster={isLastActiveMaster}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            refresh();
          }}
          onError={setError}
        />
      )}

      {confirmDelete && (
        <DeleteUserModal
          target={confirmDelete}
          onClose={() => setConfirmDelete(null)}
          onDeleted={() => {
            setConfirmDelete(null);
            refresh();
          }}
          onError={setError}
        />
      )}
    </div>
  );
}

function UserModal({
  state,
  isLastActiveMaster,
  onClose,
  onSaved,
  onError,
}: {
  state: { mode: "create" } | { mode: "edit"; user: User };
  isLastActiveMaster: (target: User) => boolean;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const editing = state.mode === "edit" ? state.user : null;
  const [form, setForm] = useState<UserFormState>(() =>
    editing
      ? {
          name: editing.name,
          email: editing.email,
          password: "",
          role: editing.role,
          capabilities: editing.role === "master" ? [] : [...editing.capabilities],
          active: editing.active,
        }
      : EMPTY_USER_FORM,
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const lastMasterLock = editing !== null && isLastActiveMaster(editing) && form.active;

  const submit = async () => {
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name) {
      setFormError("Name is required.");
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (!editing && form.password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }
    if (editing && form.password && form.password.length < 8) {
      setFormError("New password must be at least 8 characters.");
      return;
    }
    const capabilities = form.role === "master" ? [] : form.capabilities;

    setSaving(true);
    setFormError("");
    let res;
    if (editing) {
      const patch: { name: string; role: "master" | "staff"; capabilities: CapabilityId[]; active: boolean; password?: string } = {
        name,
        role: form.role,
        capabilities,
        active: form.active,
      };
      if (form.password) patch.password = form.password;
      res = await updateUser(editing.id, patch);
    } else {
      res = await createUser({ name, email, password: form.password, role: form.role, capabilities });
    }
    setSaving(false);
    if (!res.ok) {
      setFormError(res.error);
      onError(res.error);
      return;
    }
    onSaved();
  };

  const toggleCapability = (id: CapabilityId, checked: boolean) => {
    const next = new Set(form.capabilities);
    if (checked) next.add(id);
    else next.delete(id);
    setForm({ ...form, capabilities: [...next] });
  };

  return (
    <Modal title={editing ? `Edit ${editing.name}` : "New user"} onClose={onClose}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <FieldGroup>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="user-name">Name</FieldLabel>
              <Input id="user-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="user-email">Email</FieldLabel>
              <Input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                autoComplete="off"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="user-password">
              {editing ? "Reset password (optional)" : "Password"}
            </FieldLabel>
            <Input
              id="user-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
              aria-describedby="user-password-hint"
            />
            <FieldDescription id="user-password-hint">
              {editing ? "Leave blank to keep the current password." : "At least 8 characters."}
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="user-role">Role</FieldLabel>
            <NativeSelect
              id="user-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "master" | "staff" })}
            >
              <NativeSelectOption value="staff">Staff</NativeSelectOption>
              <NativeSelectOption value="master">Master</NativeSelectOption>
            </NativeSelect>
          </Field>

          {form.role === "staff" ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-foreground">Capabilities</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CAPABILITIES.map((cap) => (
                  <Field
                    key={cap.id}
                    orientation="horizontal"
                    className="cursor-pointer items-start gap-2.5 rounded-2xl border border-border px-3.5 py-2.5 transition-colors hover:border-primary/40"
                  >
                    <Checkbox
                      id={`capability-${cap.id}`}
                      checked={form.capabilities.includes(cap.id)}
                      onCheckedChange={(checked) => toggleCapability(cap.id, checked)}
                      className="mt-0.5"
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={`capability-${cap.id}`} className="text-sm font-semibold">
                        {cap.label}
                      </FieldLabel>
                      {cap.description ? (
                        <FieldDescription className="text-xs">{cap.description}</FieldDescription>
                      ) : null}
                    </FieldContent>
                  </Field>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-2xl bg-muted px-4 py-3 text-xs text-muted-foreground">
              Masters implicitly have every capability, so none need to be assigned.
            </p>
          )}

          <Field orientation="horizontal">
            <Checkbox
              id="user-active"
              checked={form.active}
              disabled={lastMasterLock}
              title={lastMasterLock ? "Cannot deactivate the last master" : undefined}
              onCheckedChange={(checked) => setForm({ ...form, active: checked })}
            />
            <FieldLabel htmlFor="user-active" className="font-semibold">
              Account is active
            </FieldLabel>
          </Field>
        </FieldGroup>

        {formError && <FieldError>{formError}</FieldError>}

        <div className="flex justify-end gap-3 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create user"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteUserModal({
  target,
  onClose,
  onDeleted,
  onError,
}: {
  target: User;
  onClose: () => void;
  onDeleted: () => void;
  onError: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  return (
    <Modal title="Delete user" onClose={onClose}>
      <p className="text-sm text-muted-foreground">
        Are you sure you want to permanently delete <strong className="text-foreground">{target.name}</strong> (
        {target.email})? This cannot be undone.
      </p>
      {err && <FieldError className="mt-3">{err}</FieldError>}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setErr("");
            const res = deleteUser(target.id);
            setBusy(false);
            if (!res.ok) {
              setErr(res.error);
              onError(res.error);
              return;
            }
            onDeleted();
          }}
        >
          {busy ? "Deleting…" : "Delete user"}
        </Button>
      </div>
    </Modal>
  );
}
