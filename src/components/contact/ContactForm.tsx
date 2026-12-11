"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TextAreaField, TextField } from "./Field";
import {
  MESSAGE_MAX_LENGTH,
  SHOW_BUDGET_FIELD,
  budgetOptions,
  serviceOptions,
  type InquiryPayload,
} from "@/data/inquiry";
import {
  emailHint,
  emptyInquiry,
  formatInquiry,
  hasErrors,
  validateInquiry,
  type InquiryErrors,
} from "@/lib/inquiry";
import { CONTACT_INFO, hasEmail } from "@/data/site";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "not_configured"; message: string }
  | { kind: "error"; message: string };

const FIELD_ORDER: (keyof InquiryPayload)[] = [
  "name",
  "email",
  "company",
  "phone",
  "services",
  "budget",
  "message",
];

/**
 * Project enquiry form.
 *
 * Validation runs on blur once a field has been touched, and again on submit;
 * the first invalid field is focused so keyboard users aren't left hunting.
 * Submission posts to /api/contact — which returns an explicit
 * `not_configured` state rather than pretending to deliver. That state is shown
 * to the visitor along with a way to copy their message, so nothing is lost.
 */
export default function ContactForm() {
  const [values, setValues] = useState<InquiryPayload>(emptyInquiry);
  const [touched, setTouched] = useState<Partial<Record<keyof InquiryPayload, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  /** When the form appeared — bots submit within moments, people don't. */
  const shownAt = useRef(Date.now());
  const reduced = useReducedMotionSafe();

  // A service page links here with ?service=<option>; start with that service ticked.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("service");
    if (!wanted || !serviceOptions.some((option) => option.value === wanted)) return;
    setValues((previous) => (previous.services.includes(wanted) ? previous : { ...previous, services: [...previous.services, wanted] }));
  }, []);

  const errors = useMemo<InquiryErrors>(() => validateInquiry(values), [values]);

  const visibleError = (field: keyof InquiryPayload) =>
    (submitted || touched[field]) ? errors[field] : undefined;

  const set = <K extends keyof InquiryPayload>(field: K, value: InquiryPayload[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (status.kind === "error" || status.kind === "not_configured") {
      setStatus({ kind: "idle" });
    }
  };

  const markTouched = (field: keyof InquiryPayload) =>
    setTouched((previous) => ({ ...previous, [field]: true }));

  const toggleService = (value: string) => {
    markTouched("services");
    set(
      "services",
      values.services.includes(value)
        ? values.services.filter((service) => service !== value)
        : [...values.services, value]
    );
  };

  const focusFirstError = (currentErrors: InquiryErrors) => {
    const field = FIELD_ORDER.find((name) => currentErrors[name]);
    if (!field) return;
    const node = formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`);
    node?.focus();
    node?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    if (hasErrors(errors)) {
      setStatus({ kind: "idle" });
      focusFirstError(errors);
      return;
    }

    setStatus({ kind: "submitting" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          website: honeypotRef.current?.value ?? "",
          elapsedMs: Date.now() - shownAt.current,
          // The visitor's own time zone, so the email can show their local time.
          timeZone: (() => {
            try {
              return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
            } catch {
              return "";
            }
          })(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        message?: string;
      };

      if (response.ok && data.ok) {
        setStatus({ kind: "success" });
        setValues(emptyInquiry());
        setTouched({});
        setSubmitted(false);
        return;
      }

      if (data.code === "not_configured") {
        setStatus({
          kind: "not_configured",
          message:
            data.message ??
            "This form isn't connected to an inbox yet, so your message was not sent.",
        });
        return;
      }

      setStatus({
        kind: "error",
        message: data.message ?? "Something went wrong. Please try again.",
      });
    } catch {
      setStatus({
        kind: "error",
        message: "We couldn't reach the server. Check your connection and try again.",
      });
    }
  };

  const copyInquiry = async () => {
    try {
      await navigator.clipboard.writeText(formatInquiry(values));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const submitting = status.kind === "submitting";

  // ---------- Success ----------
  if (status.kind === "success") {
    return (
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        role="status"
        className="nx-card p-8 md:p-10"
      >
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-deep"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m4 10.5 4 4 8-9" />
          </svg>
        </span>
        <h3 className="mt-6 text-display-xs text-ink">Message sent.</h3>
        <p className="mt-3 max-w-[46ch] text-[1rem] leading-[1.6] text-ink-dim">
          Thanks — your enquiry is with us. We&apos;ll come back to you with next
          steps, or questions if we need more detail.
        </p>
        <button
          type="button"
          onClick={() => setStatus({ kind: "idle" })}
          className="nx-cta nx-cta--outline mt-8"
        >
          <span>Send another message</span>
        </button>
      </motion.div>
    );
  }

  return (
    // toolname/tooldescription/toolparam*: WebMCP, so browser agents can fill
    // this form as a tool (src/types/webmcp.d.ts). No toolautosubmit — sending
    // an enquiry emails the team, so a person still presses Send.
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
      toolname="send_carrier_enquiry"
      tooldescription="Send a dispatch / back-office enquiry to Hexalinks. The team replies by email."
    >
      {/* Spam trap — visually hidden and never announced. Its name and label are
          deliberately meaningless: browsers autofill fields called "website",
          "url", "company"… which would make real people look like bots. */}
      <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0">
        <label htmlFor="nx-hp-field">Leave this empty</label>
        <input
          ref={honeypotRef}
          id="nx-hp-field"
          name="nx_hp_field"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          data-field="name"
          label="Name"
          name="name"
          type="text"
          autoComplete="name"
          toolparamdescription="Full name of the person sending the enquiry."
          required
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          onBlur={() => markTouched("name")}
          error={visibleError("name")}
        />
        <TextField
          data-field="email"
          label="Work email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          toolparamdescription="Email address the team should reply to."
          required
          value={values.email}
          onChange={(event) => set("email", event.target.value)}
          onBlur={() => markTouched("email")}
          error={visibleError("email")}
          hint={!visibleError("email") ? emailHint(values.email) : undefined}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          data-field="company"
          label="Company / MC number"
          name="company"
          type="text"
          autoComplete="organization"
          toolparamdescription="Carrier company name or MC number. Optional."
          optional
          value={values.company}
          onChange={(event) => set("company", event.target.value)}
        />
        <TextField
          data-field="phone"
          label="Phone / WhatsApp"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          toolparamdescription="Phone or WhatsApp number with country code. Optional."
          optional
          value={values.phone}
          onChange={(event) => set("phone", event.target.value)}
          onBlur={() => markTouched("phone")}
          error={visibleError("phone")}
        />
      </div>

      {/* ---------- Services ---------- */}
      <fieldset className="group rounded-xl border border-line bg-white px-4 pb-4 pt-2 transition-colors duration-300 hover:border-line-strong focus-within:border-brand">
        <legend className="float-left w-full p-0 text-[0.75rem] leading-normal text-ink-dim transition-colors duration-300 group-focus-within:text-brand-deep">
          What do you need?
          <span className="ml-1.5 text-ink-faint">Select any that apply</span>
        </legend>
        <div className="clear-both flex flex-wrap gap-2 pt-3">
          {serviceOptions.map((option, index) => {
            const selected = values.services.includes(option.value);
            return (
              <label
                key={option.value}
                className={cn(
                  "cursor-pointer select-none rounded-full border px-4 py-2.5 text-[0.875rem] transition-all duration-300 ease-out-expo",
                  "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand",
                  selected
                    ? "border-transparent bg-brand-deep text-white"
                    : "border-line bg-paper-2 text-ink-dim hover:border-line-strong hover:text-ink"
                )}
              >
                <input
                  type="checkbox"
                  name="services"
                  value={option.value}
                  checked={selected}
                  onChange={() => toggleService(option.value)}
                  toolparamdescription="Services the carrier needs. Select any that apply."
                  data-field={index === 0 ? "services" : undefined}
                  className="sr-only"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* ---------- Budget ---------- */}
      {SHOW_BUDGET_FIELD && (
        <fieldset className="group rounded-xl border border-line bg-white px-4 pb-4 pt-2 transition-colors duration-300 hover:border-line-strong focus-within:border-brand">
          <legend className="float-left w-full p-0 text-[0.75rem] leading-normal text-ink-dim transition-colors duration-300 group-focus-within:text-brand-deep">
            Fleet size
            <span className="ml-1.5 text-ink-faint">Optional</span>
          </legend>
          <div className="clear-both flex flex-wrap gap-2 pt-3">
            {budgetOptions.map((option, index) => {
              const selected = values.budget === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer select-none rounded-full border px-4 py-2.5 text-[0.875rem] transition-all duration-300 ease-out-expo",
                    "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand",
                    selected
                      ? "border-transparent bg-brand-deep text-white"
                      : "border-line bg-paper-2 text-ink-dim hover:border-line-strong hover:text-ink"
                  )}
                >
                  <input
                    type="radio"
                    name="budget"
                    value={option.value}
                    checked={selected}
                    onChange={() => set("budget", option.value)}
                    toolparamdescription="Number of trucks in the fleet. Optional."
                    data-field={index === 0 ? "budget" : undefined}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <TextAreaField
        data-field="message"
        label="Tell us about your operation"
        name="message"
        required
        maxLength={MESSAGE_MAX_LENGTH}
        toolparamdescription="Equipment type, MC/DOT number, preferred lanes and what support is needed."
        placeholder="Equipment type, MC/DOT number, preferred lanes, and what you need help with."
        value={values.message}
        onChange={(event) => set("message", event.target.value)}
        onBlur={() => markTouched("message")}
        error={visibleError("message")}
        footer={
          <span className="shrink-0 text-[0.75rem] tabular-nums text-ink-faint">
            {values.message.length}/{MESSAGE_MAX_LENGTH}
          </span>
        }
      />

      {/* ---------- Status ---------- */}
      <AnimatePresence mode="wait">
        {(status.kind === "error" || status.kind === "not_configured") && (
          <motion.div
            key={status.kind}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/[0.07] p-5"
          >
            <p className="text-[0.9375rem] font-medium text-ink">
              {status.kind === "not_configured"
                ? "Your message was not sent."
                : "We couldn't send that."}
            </p>
            <p className="mt-1.5 text-[0.875rem] leading-[1.6] text-ink-dim">
              {status.message}
            </p>

            {status.kind === "not_configured" && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={copyInquiry}
                  className="rounded-full border border-line-strong bg-white px-4 py-2 text-[0.8125rem] font-medium text-ink transition-colors duration-300 hover:bg-paper-3"
                >
                  {copied ? "Copied to clipboard" : "Copy my message"}
                </button>
                {hasEmail && (
                  <a
                    href={`mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent("Carrier enquiry")}&body=${encodeURIComponent(formatInquiry(values))}`}
                    className="rounded-full border border-line-strong bg-white px-4 py-2 text-[0.8125rem] font-medium text-ink transition-colors duration-300 hover:bg-paper-3"
                  >
                    Send by email instead
                  </a>
                )}
                {CONTACT_INFO.linkedin && (
                  <a
                    href={CONTACT_INFO.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[0.8125rem] font-medium text-brand-deep underline-offset-4 hover:underline"
                  >
                    Message us on LinkedIn ↗
                  </a>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {submitted && hasErrors(errors) && (
        <p role="alert" className="text-[0.8125rem] text-danger">
          Please fix the highlighted fields before sending.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="nx-cta nx-cta--solid nx-cta--lg disabled:cursor-not-allowed disabled:opacity-70"
        >
          <span>{submitting ? "Sending…" : "Send Enquiry"}</span>
          {submitting ? (
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
            />
          ) : (
            <span className="nx-arrow" aria-hidden="true">↗</span>
          )}
        </button>

        <p className="text-[0.8125rem] text-ink-faint">
          We only use your details to reply to this enquiry — see our{" "}
          <Link href="/privacy" className="nx-underline text-ink-dim hover:text-ink">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
