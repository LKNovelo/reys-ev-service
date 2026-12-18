"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import ZipChecker, { type CheckedLocation } from "./ZipChecker";
import { SERVICE_RINGS, type ServiceRing } from "@/lib/serviceArea";
import { BUSINESS } from "@/lib/siteConfig";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

const FALLBACK_SERVICES = [
  "EV Diagnostics",
  "Remote Diagnostics",
  "High Voltage Diagnostics",
  "Pre-Purchase Inspection",
  "Basic Warranty Inspection",
  "Battery & Drivetrain Warranty Inspection",
  "12V/16V LV Battery Replacement",
  "HVAC Tune-Up",
];

const NOT_SURE_OPTION = "Not sure — describe it";

const modelOptions = [
  "Model 3",
  "Model Y",
  "Model S",
  "Model X",
  "Cybertruck",
  "Other EV",
  "Not sure",
];

// Self-reported attribution. This is the only way to see channels analytics
// can't observe — AI assistants, word of mouth, and people who saw the van.
const referralOptions = [
  "Google search",
  "ChatGPT or another AI assistant",
  "Friend or family referred me",
  "Another Tesla owner / online group",
  "Social media",
  "Saw the van",
  "I'm a returning customer",
  "Somewhere else",
];

const contactPrefs = ["Phone call", "Text message", "Email"];

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";

type Status = "idle" | "sending" | "sent" | "error";

interface ContactFormProps {
  serviceTitles?: string[];
  serviceRings?: readonly ServiceRing[];
  phoneDisplay?: string;
  phoneHref?: string;
}

function buildYearOptions(): number[] {
  const maxYear = Math.max(2027, new Date().getFullYear() + 1);
  const years: number[] = [];
  for (let y = maxYear; y >= 2018; y--) {
    years.push(y);
  }
  return years;
}

export default function ContactForm({
  serviceTitles = [],
  serviceRings = SERVICE_RINGS,
  phoneDisplay = BUSINESS.phoneDisplay,
  phoneHref = BUSINESS.phoneHref,
}: ContactFormProps) {
  const searchParams = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  const serviceOptions = useMemo(() => {
    const base = serviceTitles.length > 0 ? serviceTitles : FALLBACK_SERVICES;
    const deduped = Array.from(new Set(base.filter(Boolean)));
    if (!deduped.includes(NOT_SURE_OPTION)) {
      deduped.push(NOT_SURE_OPTION);
    }
    return deduped;
  }, [serviceTitles]);

  const yearOptions = useMemo(() => buildYearOptions(), []);

  const matchedQueryService = useMemo(() => {
    const param = searchParams.get("service")?.trim();
    if (!param) return null;
    const lower = param.toLowerCase();
    return serviceOptions.find((opt) => opt.toLowerCase() === lower) ?? null;
  }, [searchParams, serviceOptions]);

  const [selectedService, setSelectedService] = useState<string>(
    () => matchedQueryService ?? serviceOptions[0] ?? NOT_SURE_OPTION
  );
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (matchedQueryService) {
      setSelectedService(matchedQueryService);
    }
  }, [matchedQueryService]);

  // Load and render Cloudflare Turnstile when site key is configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || status === "sent") return;
    const container = turnstileRef.current;
    if (!container) return;

    let cancelled = false;

    function renderWidget() {
      if (cancelled || !container || !window.turnstile) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup error
        }
        widgetIdRef.current = null;
      }
      const activeTheme =
        document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      widgetIdRef.current = window.turnstile.render(container, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: activeTheme,
        callback: (token: string) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      });
    }

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.getElementById(
        TURNSTILE_SCRIPT_ID
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", renderWidget);
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [status]);

  function resetTurnstile() {
    setTurnstileToken("");
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore
      }
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMsg("Please complete the verification check above before sending.");
      setStatus("error");
      return;
    }

    const form = formRef.current;
    if (!form) return;

    const data = new FormData(form);
    const payload = {
      service: selectedService || (data.get("service") as string) || "",
      name: (data.get("name") as string) || "",
      phone: (data.get("phone") as string) || "",
      email: (data.get("email") as string) || "",
      model: (data.get("model") as string) || "",
      year: (data.get("year") as string) || "",
      location: (data.get("location") as string) || "",
      faultcodes: (data.get("faultcodes") as string) || "",
      issue: (data.get("issue") as string) || "",
      contactpref: (data.get("contactpref") as string) || "Phone call",
      referral: (data.get("referral") as string) || "",
      company: (data.get("company") as string) || "", // honeypot
      turnstileToken,
    };

    setStatus("sending");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: "" }));
        setErrorMsg(
          error || `Something went wrong. Please call ${BUSINESS.phoneDisplay}.`
        );
        resetTurnstile();
        setStatus("error");
        return;
      }

      form.reset();
      setTurnstileToken("");
      setStatus("sent");
    } catch {
      setErrorMsg(
        `Couldn't reach the server. Please call or text ${BUSINESS.phoneDisplay}.`
      );
      resetTurnstile();
      setStatus("error");
    }
  }

  function handleLocationChecked(checked: CheckedLocation | null) {
    if (!checked) return;
    if (locationInputRef.current) {
      locationInputRef.current.value = checked.isZipOnly ? checked.query : checked.label;
    }
  }

  // ── Success state ─────────────────────────────────────────────────────────
  if (status === "sent") {
    return (
      <div
        role="status"
        className="bg-brand-green-lt border border-brand-green rounded-card p-7 text-center"
      >
        <p className="font-display font-semibold text-brand-dark text-xl tracking-wide mb-2">
          Request sent
        </p>
        <p className="font-body text-brand-dark text-sm leading-relaxed max-w-md mx-auto mb-5">
          Ray has your details and will follow up to confirm availability and
          scope, typically within one to two business hours. If your
          vehicle can&apos;t be driven, call directly rather than waiting.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <a
            href={BUSINESS.phoneHref}
            className="font-body font-semibold text-sm bg-brand-action text-white px-6 py-3 rounded-lg hover:bg-brand-green-dk transition-colors"
          >
            Call {BUSINESS.phoneDisplay}
          </a>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="font-body font-semibold text-sm border border-brand-green text-brand-green px-6 py-3 rounded-lg hover:bg-brand-canvas transition-colors"
          >
            Send another request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-5"
      onSubmit={handleSubmit}
    >

      {/* Honeypot — hidden from users, catches bots. Not a real field. */}
      <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden">
        <label htmlFor="company">Company (leave blank)</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {/* Coverage check */}
      <div className="bg-brand-surface border border-brand-border rounded-card p-4">
        <p className="font-body text-sm font-semibold text-brand-dark mb-1">Check if you&apos;re in our service area</p>
        <p className="font-body text-xs text-brand-muted mb-3 leading-relaxed">
          Enter your street address or ZIP code to see your distance band and any travel fee before booking.
        </p>
        <ZipChecker
          compact
          showCoverageLink
          serviceRings={serviceRings}
          phoneDisplay={phoneDisplay}
          phoneHref={phoneHref}
          onLocationFound={handleLocationChecked}
        />
      </div>

      {/* Service type */}
      <fieldset>
        <legend className="font-body text-sm font-semibold text-brand-dark block mb-2">What do you need?</legend>
        <div className="flex flex-wrap gap-2">
          {serviceOptions.map((s) => (
            <label key={s} className="font-body text-sm cursor-pointer">
              <input
                type="radio"
                name="service"
                value={s}
                className="sr-only peer"
                checked={selectedService === s}
                onChange={() => setSelectedService(s)}
              />
              <span className="block px-3.5 py-2 rounded-full border border-brand-border text-brand-muted peer-checked:bg-brand-action peer-checked:text-white peer-checked:border-brand-green peer-focus-visible:ring-2 peer-focus-visible:ring-brand-green peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-brand-canvas transition-all">
                {s}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Name + Phone */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">
            Name <span className="font-normal text-brand-muted">required</span>
          </label>
          <input
            id="name" name="name" type="text" required
            placeholder="Your name"
            className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas"
          />
        </div>
        <div>
          <label htmlFor="phone" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">
            Phone <span className="font-normal text-brand-muted">required</span>
          </label>
          <input
            id="phone" name="phone" type="tel" required
            placeholder="(555) 000-0000"
            className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas"
          />
        </div>
      </div>

      {/* Model + Year */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="model" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">Vehicle model</label>
          <select id="model" name="model" className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas">
            <option value="">Select model</option>
            {modelOptions.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="year" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">Year</label>
          <select id="year" name="year" className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas">
            <option value="">Select year</option>
            {yearOptions.map((y) => <option key={y}>{y}</option>)}
            <option>2017 or earlier</option>
          </select>
        </div>
      </div>

      {/* Location */}
      <div>
        <label htmlFor="location" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">
          Your address, city, or zip code <span className="font-normal text-brand-muted">— we confirm coverage before dispatch</span>
        </label>
        <input
          ref={locationInputRef}
          id="location" name="location" type="text"
          placeholder="e.g. 123 Main St, Anaheim, CA or 92801"
          className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas"
        />
      </div>

      {/* Issue description */}
      <div>
        <label htmlFor="issue" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">
          Describe the issue <span className="font-normal text-brand-muted">— plain language is fine</span>
        </label>
        <textarea
          id="issue" name="issue" rows={4}
          placeholder="e.g. Car won't charge past 60%, started three weeks ago. No error codes showing but range has dropped noticeably..."
          className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas resize-none"
        />
      </div>

      {/* Optional secondary fields — grouped cleanly for faster mobile scanning */}
      <details className="bg-brand-surface border border-brand-border rounded-card group">
        <summary className="cursor-pointer list-none px-4 py-3.5 flex items-center justify-between font-body text-sm font-semibold text-brand-dark select-none rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40">
          <span>
            Optional details{" "}
            <span className="font-normal text-brand-muted">
              — fault codes, email, preferred contact
            </span>
          </span>
          <span className="text-brand-muted text-xs group-open:rotate-180 transition-transform" aria-hidden="true">
            ▼
          </span>
        </summary>
        <div className="px-4 pb-5 pt-2 flex flex-col gap-5 border-t border-brand-border">
          {/* Fault codes */}
          <div>
            <label htmlFor="faultcodes" className="font-body text-sm font-semibold text-brand-dark block mb-1">
              Fault codes or alert messages
            </label>
            <p className="font-body text-xs text-brand-muted mb-2.5 leading-relaxed">
              Find them in the Tesla app under Safety &amp; Security → Service Alerts, or on the touchscreen. Even a partial code helps Ray prepare before arriving.
            </p>
            <textarea
              id="faultcodes" name="faultcodes" rows={3}
              placeholder="e.g. BMS_a066, CP_a146, or paste the full alert message..."
              className="font-mono w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas resize-none"
            />
            <p className="font-body text-xs text-brand-muted mt-2 leading-relaxed">
              Do not send your Tesla password. If remote diagnostics are appropriate, Ray will request owner-authorized access through Tesla using the VIN and Tesla-registered email address.
            </p>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">
              Email <span className="font-normal text-brand-muted">optional</span>
            </label>
            <input
              id="email" name="email" type="email"
              placeholder="you@example.com"
              className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas"
            />
          </div>

          {/* Contact pref */}
          <fieldset>
            <legend className="font-body text-sm font-semibold text-brand-dark block mb-2">Preferred contact</legend>
            <div className="flex flex-wrap gap-5">
              {contactPrefs.map((p) => (
                <label key={p} className="font-body text-sm text-brand-muted flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="contactpref" value={p} defaultChecked={p === "Phone call"} className="accent-brand-green focus-visible:ring-2 focus-visible:ring-brand-green/40" />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Attribution */}
          <div>
            <label htmlFor="referral" className="font-body text-sm font-semibold text-brand-dark block mb-1.5">
              How did you hear about us? <span className="font-normal text-brand-muted">optional</span>
            </label>
            <select
              id="referral"
              name="referral"
              className="font-body w-full border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-brand-dark focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas"
            >
              <option value="">Prefer not to say</option>
              {referralOptions.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <p className="font-body text-xs text-brand-muted mt-1.5 leading-relaxed">
              Genuinely helpful — it tells Ray where to spend his time.
            </p>
          </div>
        </div>
      </details>

      {/* Warranty note — informational callout */}
      <div className="bg-brand-amber-lt border border-brand-amber/40 rounded-card p-4 flex items-start gap-3">
        <span className="text-brand-amber-ink text-base shrink-0 mt-0.5" aria-hidden="true">ℹ</span>
        <p className="font-body text-sm text-brand-dark leading-relaxed">
          <strong className="font-semibold">Warranty note:</strong> Your vehicle may still have factory warranty coverage. Ray will recommend checking manufacturer coverage before independent paid work when an issue may qualify.
        </p>
      </div>

      {/* Cloudflare Turnstile */}
      {TURNSTILE_SITE_KEY && (
        <div>
          <div ref={turnstileRef} />
        </div>
      )}

      {/* Send failure */}
      {status === "error" && (
        <div
          role="alert"
          className="bg-brand-error-lt border border-brand-error/40 rounded-lg px-4 py-3 flex items-start gap-2"
        >
          <span className="text-brand-error shrink-0 mt-0.5">!</span>
          <p className="font-body text-sm text-brand-error leading-relaxed">
            {errorMsg}{" "}
            <a href={BUSINESS.phoneHref} className="font-semibold underline">
              Call or text {BUSINESS.phoneDisplay}
            </a>{" "}
            and Ray will pick it up directly.
          </p>
        </div>
      )}

      {/* Submit */}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={status === "sending"}
          className="font-body font-semibold text-sm bg-brand-action text-white px-7 py-3 rounded-lg hover:bg-brand-green-dk transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {status === "sending" ? "Sending…" : "Send request"}
        </button>
        <p className="font-body text-xs text-brand-muted leading-relaxed max-w-xs">
          Goes straight to Ray. He typically responds within one to two business hours.
          Urgent? Call {BUSINESS.phoneDisplay}.
        </p>
      </div>
    </form>
  );
}
