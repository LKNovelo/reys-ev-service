import { NextResponse } from "next/server";
import { BUSINESS, SITE_URL } from "@/lib/siteConfig";

export const runtime = "nodejs";

const PHONE_DISPLAY = BUSINESS.phone.replace(
  /^\+1-(\d{3})-(\d{3})-(\d{4})$/,
  "($1) $2-$3"
);

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Max characters accepted per field — guards against abuse. */
const LIMITS: Record<string, number> = {
  service: 100,
  name: 100,
  phone: 40,
  email: 120,
  model: 60,
  year: 20,
  location: 120,
  faultcodes: 2000,
  issue: 4000,
  contactpref: 30,
  referral: 60,
};

type Payload = Record<string, unknown>;

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/** Strip CR/LF so nothing can be injected into the subject header. */
function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  try {
    const parsed = new URL(SITE_URL);
    allowed.add(parsed.origin);
    if (!parsed.hostname.startsWith("www.")) {
      allowed.add(`${parsed.protocol}//www.${parsed.hostname}`);
    }
  } catch {
    allowed.add(SITE_URL);
  }

  for (const host of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (host) {
      allowed.add(host.startsWith("http") ? host : `https://${host}`);
    }
  }

  return allowed;
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "";
  return "";
}

export async function POST(request: Request) {
  // ── Content-Type check ────────────────────────────────────────────────────
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415 }
    );
  }

  // ── Origin check (production) ─────────────────────────────────────────────
  if (process.env.NODE_ENV === "production") {
    const origin = request.headers.get("origin");
    const allowedOrigins = buildAllowedOrigins();
    if (!origin || !allowedOrigins.has(origin)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }
  }

  let body: Payload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // ── Honeypot ──────────────────────────────────────────────────────────────
  // Real users never see this field. Bots fill it in. Return 200 so the bot
  // believes it succeeded and doesn't retry with a different strategy.
  if (clean(body.company, 200)) {
    return NextResponse.json({ ok: true });
  }

  // ── Cloudflare Turnstile verification ─────────────────────────────────────
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret || process.env.NODE_ENV === "production") {
    if (!turnstileSecret) {
      console.error("[contact] TURNSTILE_SECRET_KEY is not set");
      return NextResponse.json(
        {
          error: `Form verification is not configured yet. Please call ${PHONE_DISPLAY}.`,
        },
        { status: 503 }
      );
    }

    const turnstileToken = clean(body.turnstileToken, 2048);
    if (!turnstileToken) {
      return NextResponse.json(
        { error: "Please complete the verification check and try again." },
        { status: 400 }
      );
    }

    try {
      const formData = new URLSearchParams({
        secret: turnstileSecret,
        response: turnstileToken,
      });
      const remoteIp = getClientIp(request);
      if (remoteIp) formData.set("remoteip", remoteIp);

      const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      });

      const verifyData = (await verifyRes.json().catch(() => ({}))) as {
        success?: boolean;
        "error-codes"?: string[];
      };

      if (!verifyRes.ok || !verifyData.success) {
        console.warn(
          "[contact] Turnstile verification failed:",
          verifyData["error-codes"] ?? verifyRes.status
        );
        return NextResponse.json(
          { error: "Verification failed. Please refresh and try again." },
          { status: 400 }
        );
      }
    } catch (err) {
      console.error("[contact] Turnstile network error", err);
      return NextResponse.json(
        {
          error: `Could not verify request right now. Please call ${PHONE_DISPLAY}.`,
        },
        { status: 502 }
      );
    }
  } else {
    console.warn(
      "[contact] TURNSTILE_SECRET_KEY is not set; skipping Turnstile check in non-production"
    );
  }

  const f = Object.fromEntries(
    Object.entries(LIMITS).map(([key, max]) => [key, clean(body[key], max)])
  ) as Record<keyof typeof LIMITS, string>;

  // ── Validation ────────────────────────────────────────────────────────────
  const errors: string[] = [];
  if (!f.name) errors.push("Name is required.");
  if (!f.phone) errors.push("Phone is required.");
  if (f.phone && (f.phone.match(/\d/g) ?? []).length < 10) {
    errors.push("Phone number looks incomplete.");
  }
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    errors.push("Email address looks invalid.");
  }

  if (errors.length) {
    return NextResponse.json({ error: errors.join(" ") }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[contact] RESEND_API_KEY is not set");
    return NextResponse.json(
      { error: `Email is not configured yet. Please call ${PHONE_DISPLAY}.` },
      { status: 503 }
    );
  }

  const fromEmail =
    process.env.CONTACT_FROM_EMAIL ||
    "Ray's EV Service <onboarding@resend.dev>";
  if (!process.env.CONTACT_FROM_EMAIL) {
    console.warn(
      "[contact] CONTACT_FROM_EMAIL is not set; falling back to onboarding@resend.dev"
    );
  }

  // ── Compose ───────────────────────────────────────────────────────────────
  const vehicle = [f.model, f.year].filter(Boolean).join(" ") || "Not specified";
  const subject = singleLine(
    `Service Request — ${f.service || "Not specified"} — ${vehicle} — ${f.name}`
  );

  const hasCustomerEmail = Boolean(f.email);
  const noEmailWarning = `No customer email provided — call or text ${f.phone} (${f.contactpref || "Phone call"}). Do NOT reply to this email.`;

  const rows: Array<[string, string]> = [
    ["Service needed", f.service || "Not specified"],
    ["Name", f.name],
    ["Phone", f.phone],
    ["Email", f.email || "Not provided (do not reply by email)"],
    ["Vehicle", vehicle],
    ["Location / zip", f.location || "—"],
    ["Preferred contact", f.contactpref || "Phone call"],
    ["Heard about us via", f.referral || "Not answered"],
  ];

  const text = [
    "Service request from raysevservice.com",
    hasCustomerEmail ? "" : `⚠️ ${noEmailWarning}`,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    f.faultcodes ? `Fault codes / alerts:\n${f.faultcodes}` : "",
    f.issue ? `Issue description:\n${f.issue}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;color:#1A1A1A;max-width:600px">
      <h2 style="font-size:17px;margin:0 0 4px">New service request</h2>
      <p style="font-size:13px;color:#6B7280;margin:0 0 18px">via raysevservice.com</p>
      ${
        hasCustomerEmail
          ? ""
          : `<div style="background:#FEF3C7;border:1px solid #F59E0B;color:#92400E;border-radius:6px;padding:10px 12px;font-size:13px;font-weight:600;margin:0 0 16px">⚠️ ${escapeHtml(
              noEmailWarning
            )}</div>`
      }
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        ${rows
          .map(
            ([label, value]) => `
          <tr>
            <td style="padding:7px 12px 7px 0;color:#6B7280;white-space:nowrap;vertical-align:top;border-bottom:1px solid #E5E7EB">${escapeHtml(
              label
            )}</td>
            <td style="padding:7px 0;font-weight:600;border-bottom:1px solid #E5E7EB">${escapeHtml(
              value
            )}</td>
          </tr>`
          )
          .join("")}
      </table>
      ${
        f.faultcodes
          ? `<h3 style="font-size:14px;margin:20px 0 6px">Fault codes / alerts</h3>
             <pre style="font-family:ui-monospace,monospace;font-size:13px;background:#F8F8F6;border:1px solid #E5E7EB;border-radius:6px;padding:11px;white-space:pre-wrap;margin:0">${escapeHtml(
               f.faultcodes
             )}</pre>`
          : ""
      }
      ${
        f.issue
          ? `<h3 style="font-size:14px;margin:20px 0 6px">Issue description</h3>
             <p style="font-size:14px;line-height:1.6;white-space:pre-wrap;margin:0">${escapeHtml(
               f.issue
             )}</p>`
          : ""
      }
    </div>`;

  // ── Send ──────────────────────────────────────────────────────────────────
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [BUSINESS.email],
        subject,
        text,
        html,
        ...(f.email ? { reply_to: f.email } : {}),
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("[contact] Resend error", res.status, detail);
      return NextResponse.json(
        { error: `Could not send right now. Please call ${PHONE_DISPLAY}.` },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[contact] Network error", err);
    return NextResponse.json(
      { error: `Could not send right now. Please call ${PHONE_DISPLAY}.` },
      { status: 502 }
    );
  }
}
