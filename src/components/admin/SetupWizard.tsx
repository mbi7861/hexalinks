"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { TextField } from "@/components/contact/Field";
import OtpInput from "./OtpInput";
import { PasswordChecklist, PasswordField } from "./PasswordField";
import { AdminButton, AdminLink, Notice } from "./ui";
import {
  completeSetupAction,
  requestSetupCodeAction,
  resendSetupCodeAction,
  verifySetupCodeAction,
} from "@/app/admin/actions/auth";
import { evaluatePassword } from "@/lib/auth/password-policy";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Step = "email" | "code" | "account";
const STEPS: { id: Step; label: string }[] = [
  { id: "email", label: "Your email" },
  { id: "code", label: "Setup code" },
  { id: "account", label: "Username & password" },
];

/**
 * First-time setup: the admin types their own email (new-device sign-in codes
 * go there), approves with the one-time code sent to the setup inbox
 * (ADMIN_EMAIL), then picks a name, username and password.
 */
export default function SetupWizard({ alreadyComplete = false }: { alreadyComplete?: boolean }) {
  const [step, setStep] = useState<Step>("email");
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const panelRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [account, setAccount] = useState({ name: "", username: "", password: "", confirm: "" });

  useLayoutEffect(() => {
    if (!panelRef.current) return;
    gsap.fromTo(panelRef.current, { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "nx.expo" });
  }, [step]);

  if (alreadyComplete && step === "email") {
    return (
      <div className="space-y-4">
        <Notice tone="success" title="Setup is complete">
          The admin account exists and you&apos;re signed in.
        </Notice>
        <AdminLink href="/admin" variant="primary" size="lg" className="w-full">
          Go to the dashboard →
        </AdminLink>
      </div>
    );
  }

  const fail = (result: { message: string; errors?: Record<string, string> }) => {
    setMessage({ tone: "error", text: result.message });
    setErrors(result.errors ?? {});
    if (panelRef.current) gsap.fromTo(panelRef.current, { x: -8 }, { x: 0, duration: 0.6, ease: "elastic.out(1, 0.3)" });
  };
  const go = (next: Step) => {
    setMessage(null);
    setErrors({});
    setStep(next);
  };

  const sendCode = () =>
    startTransition(async () => {
      const result = await requestSetupCodeAction({ email });
      if (result.ok) {
        setSentTo(result.data?.sentTo ?? email);
        setCode("");
        go("code");
      } else fail(result);
    });

  const checkCode = (value = code) =>
    startTransition(async () => {
      const result = await verifySetupCodeAction({ code: value });
      if (result.ok) go("account");
      else {
        setCode("");
        fail(result);
      }
    });

  const resend = () =>
    startTransition(async () => {
      const result = await resendSetupCodeAction();
      if (result.ok) {
        setErrors({});
        setMessage({ tone: "success", text: result.message ?? "A new code is on its way." });
      } else fail(result);
    });

  const finish = () =>
    startTransition(async () => {
      // Redirects to the dashboard on success.
      const result = await completeSetupAction(account);
      if (result && !result.ok) {
        fail(result);
        if (result.message.includes("expired")) setStep("email");
      }
    });

  const passwordValid = evaluatePassword(account.password).valid;
  const activeIndex = STEPS.findIndex((item) => item.id === step);

  return (
    <div>
      <ol className="mb-6 grid grid-cols-3 gap-1.5" aria-label="Setup progress">
        {STEPS.map((item, index) => (
          <li key={item.id} aria-current={item.id === step ? "step" : undefined}>
            <span className={cn("block h-1 rounded-full transition-colors duration-500", index <= activeIndex ? "bg-brand-sweep" : "bg-ink/10")} />
            <span className={cn("mt-1.5 block text-[0.6875rem]", index === activeIndex ? "text-brand-deep" : "text-ink-faint")}>
              {item.label}
            </span>
          </li>
        ))}
      </ol>

      <div ref={panelRef} className="space-y-4">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}

        {step === "email" && (
          <form
            className="space-y-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              sendCode();
            }}
          >
            <TextField
              label="Your email"
              type="email"
              autoComplete="email"
              autoFocus
              spellCheck={false}
              value={email}
              onChange={(event) => setEmail(event.target.value.trim())}
              error={errors.email}
              hint="Sign-in codes for new devices will come here. The one-time setup code goes to the setup inbox."
            />
            <AdminButton type="submit" size="lg" className="w-full" loading={isPending} disabled={!email.includes("@")}>
              Send setup code
            </AdminButton>
          </form>
        )}

        {step === "code" && (
          <div className="space-y-4">
            <p className="text-[0.9375rem] leading-[1.6] text-ink-dim">
              The one-time setup code was sent to <strong className="font-medium text-ink">{sentTo}</strong>. It expires in
              15 minutes.
            </p>
            <OtpInput value={code} onChange={setCode} onComplete={(value) => checkCode(value)} error={errors.code} disabled={isPending} autoFocus />
            <AdminButton type="button" size="lg" className="w-full" loading={isPending} disabled={code.length !== 6} onClick={() => checkCode()}>
              Verify
            </AdminButton>
            <div className="flex items-center justify-between text-[0.8125rem]">
              <button type="button" onClick={() => go("email")} className="nx-underline text-ink-dim hover:text-ink">
                ← Change email
              </button>
              <button type="button" onClick={resend} disabled={isPending} className="nx-underline text-brand-deep disabled:opacity-50">
                Resend code
              </button>
            </div>
          </div>
        )}

        {step === "account" && (
          <form
            className="space-y-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              finish();
            }}
          >
            <Notice tone="success">
              Setup approved. Sign-in codes for new devices will go to{" "}
              <strong className="font-medium">{email.toLowerCase()}</strong>.
            </Notice>
            <TextField
              label="Your name"
              autoComplete="name"
              autoFocus
              value={account.name}
              onChange={(event) => setAccount({ ...account, name: event.target.value })}
              error={errors.name}
            />
            <TextField
              label="Username"
              autoComplete="username"
              spellCheck={false}
              value={account.username}
              onChange={(event) => setAccount({ ...account, username: event.target.value.toLowerCase().replace(/\s/g, "") })}
              error={errors.username}
              hint="3–20 characters: letters, numbers, dot, dash or underscore."
            />
            <PasswordField
              label="Password"
              autoComplete="new-password"
              maxLength={10}
              value={account.password}
              onChange={(event) => setAccount({ ...account, password: event.target.value })}
              error={errors.password}
            />
            <PasswordChecklist password={account.password} />
            <PasswordField
              label="Confirm password"
              autoComplete="new-password"
              maxLength={10}
              value={account.confirm}
              onChange={(event) => setAccount({ ...account, confirm: event.target.value })}
              error={errors.confirm ?? (account.confirm && account.confirm !== account.password ? "Passwords don't match." : undefined)}
            />
            <AdminButton
              type="submit"
              size="lg"
              className="w-full"
              loading={isPending}
              disabled={!passwordValid || account.password !== account.confirm || !account.name.trim() || account.username.length < 3}
            >
              Create admin account
            </AdminButton>
          </form>
        )}

      </div>
    </div>
  );
}
