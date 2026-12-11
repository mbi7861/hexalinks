"use client";

import { useRef, useState, useTransition } from "react";
import { TextField } from "@/components/contact/Field";
import OtpInput from "./OtpInput";
import { PasswordField } from "./PasswordField";
import { AdminButton, Notice } from "./ui";
import { loginAction, resendLoginCodeAction, verifyLoginCodeAction } from "@/app/admin/actions/auth";
import { gsap } from "@/lib/gsap";

/**
 * Sign-in: username (or email) + password. On a device that hasn't been
 * trusted yet, a 6-digit code is emailed and asked for next.
 */
export default function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [step, setStep] = useState<"credentials" | "code">("credentials");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(true);
  const [sentTo, setSentTo] = useState("");
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  const shake = () => {
    if (ref.current) gsap.fromTo(ref.current, { x: -8 }, { x: 0, duration: 0.6, ease: "elastic.out(1, 0.3)" });
  };

  const signIn = () =>
    startTransition(async () => {
      setMessage(null);
      // Redirects straight to the panel on a trusted device.
      const result = await loginAction({ identifier, password }, next);
      if (!result) return;
      if (result.ok) {
        setSentTo(result.data?.sentTo ?? "your email");
        setErrors({});
        setStep("code");
        if (ref.current) gsap.fromTo(ref.current, { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "nx.expo" });
      } else {
        setErrors(result.errors ?? {});
        setMessage({ tone: "error", text: result.message });
        shake();
      }
    });

  const verify = (value = code) =>
    startTransition(async () => {
      setMessage(null);
      const result = await verifyLoginCodeAction({ code: value, trustDevice }, next);
      if (result && !result.ok) {
        setCode("");
        setErrors(result.errors ?? {});
        setMessage({ tone: "error", text: result.message });
        shake();
        if (result.message.includes("expired")) setStep("credentials");
      }
    });

  const resend = () =>
    startTransition(async () => {
      const result = await resendLoginCodeAction();
      setMessage({ tone: result.ok ? "success" : "error", text: result.message ?? "A new code is on its way." });
    });

  return (
    <div ref={ref} className="space-y-4">
      {notice && !message && <Notice tone="warning">{notice}</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {step === "credentials" ? (
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            signIn();
          }}
        >
          <TextField
            label="Username or email"
            autoComplete="username"
            autoFocus
            spellCheck={false}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            error={errors.identifier}
          />
          <PasswordField
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
          />
          <div className="pt-1">
            <AdminButton type="submit" size="lg" className="w-full" loading={isPending} disabled={!identifier.trim() || !password}>
              {isPending ? "Signing in…" : "Sign in"}
              {!isPending && <span aria-hidden="true" className="nx-arrow">→</span>}
            </AdminButton>
          </div>
          <p className="text-center text-[0.75rem] text-ink-faint">5 wrong attempts locks sign-in for 15 minutes.</p>
        </form>
      ) : (
        <div className="space-y-4">
          <Notice tone="info" title="New device — check your email">
            We sent a 6-digit code to <strong className="font-medium">{sentTo}</strong>. It expires in 10 minutes.
          </Notice>
          <OtpInput value={code} onChange={setCode} onComplete={(value) => verify(value)} error={errors.code} disabled={isPending} autoFocus />
          <label className="flex cursor-pointer items-center gap-3 text-[0.875rem] text-ink">
            <input
              type="checkbox"
              checked={trustDevice}
              onChange={(event) => setTrustDevice(event.target.checked)}
              className="h-4 w-4 accent-[#B5121B]"
            />
            Trust this device for 30 days
          </label>
          <AdminButton type="button" size="lg" className="w-full" loading={isPending} disabled={code.length !== 6} onClick={() => verify()}>
            Verify & sign in
          </AdminButton>
          <div className="flex items-center justify-between text-[0.8125rem]">
            <button
              type="button"
              onClick={() => {
                setStep("credentials");
                setCode("");
                setMessage(null);
              }}
              className="nx-underline text-ink-dim hover:text-ink"
            >
              ← Back
            </button>
            <button type="button" onClick={resend} disabled={isPending} className="nx-underline text-brand-deep disabled:opacity-50">
              Resend code
            </button>
          </div>
        </div>
      )}
    </div>
  );
}