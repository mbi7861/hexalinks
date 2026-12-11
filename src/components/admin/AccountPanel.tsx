"use client";

import { useState, useTransition } from "react";
import PageHeader from "./PageHeader";
import { PasswordChecklist, PasswordField } from "./PasswordField";
import { useToast } from "./Toaster";
import { AdminButton, GlassPanel, Notice, TimeAgo } from "./ui";
import { changePasswordAction, forgetDeviceAction, signOutOtherSessionsAction } from "@/app/admin/actions/auth";
import { evaluatePassword } from "@/lib/auth/password-policy";

export interface DeviceRow {
  id: string;
  label: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
}

export default function AccountPanel({
  admin,
  activeSessions,
  devices: initialDevices,
}: {
  admin: { name: string; username: string; email: string; lastLoginAt: string | null };
  activeSessions: number;
  devices: DeviceRow[];
}) {
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [sessions, setSessions] = useState(activeSessions);
  const [devices, setDevices] = useState(initialDevices);

  const ready = current.length > 0 && evaluatePassword(password).valid && password === confirm;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await changePasswordAction({ current, password, confirm });
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setMessage({ tone: "error", text: result.message });
        return;
      }
      setErrors({});
      setCurrent("");
      setPassword("");
      setConfirm("");
      setSessions(1);
      setDevices((rows) => rows.filter((row) => row.current));
      setMessage({ tone: "success", text: result.message ?? "Password updated." });
      toast({ tone: "success", title: "Password updated" });
    });
  };

  const signOutOthers = () =>
    startTransition(async () => {
      const result = await signOutOtherSessionsAction();
      toast(result.ok ? { tone: "success", title: result.message ?? "Done" } : { tone: "error", title: "Failed", description: result.message });
      if (result.ok) setSessions(1);
    });

  const forget = (device: DeviceRow) =>
    startTransition(async () => {
      const result = await forgetDeviceAction(device.id);
      toast(result.ok ? { tone: "success", title: result.message ?? "Removed" } : { tone: "error", title: "Not removed", description: result.message });
      if (result.ok) setDevices((rows) => rows.filter((row) => row.id !== device.id));
    });

  return (
    <div>
      <PageHeader eyebrow="Account" title="Your account" description="Profile, password and the devices allowed to skip the email code." />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="grid gap-4 lg:col-span-5 lg:self-start">
          <GlassPanel className="p-6">
            <h2 className="text-[1.125rem] font-medium tracking-[-0.02em]">Profile</h2>
            <dl className="mt-4 space-y-3 text-[0.9375rem]">
              {[
                ["Name", admin.name],
                ["Username", admin.username],
                ["Email", admin.email],
              ].map(([term, detail]) => (
                <div key={term}>
                  <dt className="text-eyebrow uppercase text-ink-faint">{term}</dt>
                  <dd className="mt-1 text-ink">{detail}</dd>
                </div>
              ))}
              <div>
                <dt className="text-eyebrow uppercase text-ink-faint">Last sign-in</dt>
                <dd className="mt-1 text-ink">{admin.lastLoginAt ? <TimeAgo iso={admin.lastLoginAt} /> : "—"}</dd>
              </div>
            </dl>
          </GlassPanel>

          <GlassPanel className="p-6">
            <h2 className="text-[1.125rem] font-medium tracking-[-0.02em]">Trusted devices</h2>
            <p className="mt-2 text-[0.875rem] text-ink-dim">
              These browsers skip the email code for 30 days. Anything else needs a code sent to {admin.email}.
            </p>
            {devices.length === 0 ? (
              <p className="mt-4 text-[0.875rem] text-ink-faint">No trusted devices.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {devices.map((device) => (
                  <li key={device.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[0.9375rem] font-medium text-ink">
                        {device.label}
                        {device.current && <span className="ml-2 text-[0.75rem] font-normal text-emerald-600">This device</span>}
                      </p>
                      <p className="text-[0.75rem] text-ink-faint">
                        Last used <TimeAgo iso={device.lastUsedAt} />
                      </p>
                    </div>
                    <AdminButton variant="ghost" size="sm" onClick={() => forget(device)} disabled={isPending}>
                      Remove
                    </AdminButton>
                  </li>
                ))}
              </ul>
            )}
          </GlassPanel>

          <GlassPanel className="p-6">
            <h2 className="text-[1.125rem] font-medium tracking-[-0.02em]">Sessions</h2>
            <p className="mt-2 text-[0.9375rem] text-ink-dim">
              {sessions} active session{sessions === 1 ? "" : "s"}, including this one. Sessions expire after 12 hours.
            </p>
            <AdminButton variant="secondary" className="mt-5" onClick={signOutOthers} loading={isPending} disabled={sessions <= 1}>
              Sign out other devices
            </AdminButton>
          </GlassPanel>
        </div>

        <GlassPanel className="p-6 md:p-7 lg:col-span-7 lg:self-start">
          <h2 className="text-[1.125rem] font-medium tracking-[-0.02em]">Change password</h2>
          <p className="mt-1 text-[0.875rem] text-ink-dim">
            Signs out every other session and removes every other trusted device.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {message && <Notice tone={message.tone}>{message.text}</Notice>}
            <PasswordField
              label="Current password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              error={errors.current}
            />
            <PasswordField
              label="New password"
              autoComplete="new-password"
              maxLength={10}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={errors.password}
            />
            <PasswordChecklist password={password} />
            <PasswordField
              label="Confirm new password"
              autoComplete="new-password"
              maxLength={10}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              error={errors.confirm ?? (confirm && confirm !== password ? "Passwords don't match." : undefined)}
            />
            <div className="pt-2">
              <AdminButton type="submit" loading={isPending} disabled={!ready}>
                Update password
              </AdminButton>
            </div>
          </form>
        </GlassPanel>
      </div>
    </div>
  );
}
