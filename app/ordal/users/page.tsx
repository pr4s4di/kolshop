"use client";

import { useState } from "react";
import { Button, Card, EmptyState, Field, Input, SectionHeading } from "@/components/ui";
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          kicker="Ordal"
          title="Users"
          description="Team accounts, roles, and capabilities. Masters have every capability."
        />
        <Button onClick={() => setModal({ mode: "create" })}>
          <PlusIcon className="h-4 w-4" />
          New user
        </Button>
      </div>

      {error && (
        <p className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {users.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PlusIcon className="h-9 w-9" />}
            title="No users yet"
            body="Create the first team account to get started."
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3.5">Name</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Capabilities</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => {
                const self = isSelf(u);
                const lastMaster = isLastActiveMaster(u);
                return (
                  <tr key={u.id} className="transition-colors hover:bg-cream-50">
                    <td className="px-5 py-4 font-semibold text-espresso-900">{u.name}</td>
                    <td className="px-5 py-4 text-muted-foreground">{u.email}</td>
                    <td className="px-5 py-4">
                      <span
                        className={
                          u.role === "master"
                            ? "inline-flex rounded-full bg-espresso-900 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-cream-50"
                            : "inline-flex rounded-full border border-caramel-500/40 bg-caramel-500/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-caramel-700"
                        }
                      >
                        {u.role === "master" ? "Master" : "Staff"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex max-w-md flex-wrap gap-1.5">
                        {u.role === "master" ? (
                          <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-xs font-semibold text-espresso-700">
                            All capabilities
                          </span>
                        ) : u.capabilities.length === 0 ? (
                          <span className="text-muted-foreground">None</span>
                        ) : (
                          u.capabilities.map((cap) => (
                            <span
                              key={cap}
                              className="rounded-full bg-cream-100 px-2.5 py-0.5 text-xs font-semibold text-espresso-700"
                            >
                              {cap}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={
                          u.active
                            ? "inline-flex rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success"
                            : "inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
                        }
                      >
                        {u.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setModal({ mode: "edit", user: u })}>
                          <EditIcon className="h-4 w-4" />
                          Edit
                        </Button>
                        <button
                          type="button"
                          disabled={self || lastMaster}
                          title={
                            self
                              ? "You cannot delete your own account"
                              : lastMaster
                                ? "Cannot delete the last master"
                                : undefined
                          }
                          onClick={() => setConfirmDelete(u)}
                          className="btn btn-md cursor-pointer border border-destructive/40 text-destructive hover:bg-destructive/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <TrashIcon className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="user-name">
            <Input id="user-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email" htmlFor="user-email">
            <Input
              id="user-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="off"
            />
          </Field>
        </div>

        <Field
          label={editing ? "Reset password (optional)" : "Password"}
          htmlFor="user-password"
          hint={editing ? "Leave blank to keep the current password." : "At least 8 characters."}
        >
          <Input
            id="user-password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="new-password"
          />
        </Field>

        <Field label="Role" htmlFor="user-role">
          <select
            id="user-role"
            className="select cursor-pointer"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as "master" | "staff" })}
          >
            <option value="staff">Staff</option>
            <option value="master">Master</option>
          </select>
        </Field>

        {form.role === "staff" ? (
          <div>
            <p className="field-label">Capabilities</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {CAPABILITIES.map((cap) => (
                <label
                  key={cap.id}
                  className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-border bg-background px-3.5 py-2.5 transition-colors hover:border-espresso-300"
                >
                  <input
                    type="checkbox"
                    checked={form.capabilities.includes(cap.id)}
                    onChange={(e) => toggleCapability(cap.id, e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-espresso-500"
                  />
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold text-espresso-800">{cap.label}</span>
                    {cap.description && <span className="text-xs text-muted-foreground">{cap.description}</span>}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-2xl bg-cream-100 px-4 py-3 text-xs text-muted-foreground">
            Masters implicitly have every capability, so none need to be assigned.
          </p>
        )}

        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-espresso-800">
          <input
            type="checkbox"
            checked={form.active}
            disabled={lastMasterLock}
            title={lastMasterLock ? "Cannot deactivate the last master" : undefined}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
            className="h-4 w-4 accent-espresso-500 disabled:cursor-not-allowed disabled:opacity-50"
          />
          Account is active
        </label>

        {formError && <p className="field-error">{formError}</p>}

        <div className="flex justify-end gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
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
        Are you sure you want to permanently delete <strong className="text-espresso-900">{target.name}</strong> (
        {target.email})? This cannot be undone.
      </p>
      {err && <p className="field-error mt-3">{err}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <button
          type="button"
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
          className="btn btn-md cursor-pointer border border-destructive/50 text-destructive hover:bg-destructive/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Deleting…" : "Delete user"}
        </button>
      </div>
    </Modal>
  );
}
