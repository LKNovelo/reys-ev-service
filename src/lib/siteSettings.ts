import { cache } from "react";
import { sanityFetch } from "./sanity";
import {
  BUSINESS,
  HOURS_WEEKEND,
  OPENING_HOURS,
  formatTime12h,
} from "./siteConfig";
import { EXTENDED_HOURS_FEE, SERVICE_RINGS } from "./serviceArea";

interface SanityTravelRing {
  maxMiles?: number;
  range?: string;
  fee?: number;
  label?: string;
}

interface SanitySiteSettings {
  phone?: string;
  phoneDisplay?: string;
  email?: string;
  weekdayOpens?: string;
  weekdayCloses?: string;
  weekendHours?: string;
  extendedHoursFee?: number;
  travelRings?: SanityTravelRing[];
}

export interface ResolvedTravelRing {
  maxMiles: number;
  range: string;
  fee: number;
  label: string;
  color: string;
  fillColor: string;
}

export interface ResolvedSiteSettings {
  phone: string;
  phoneDisplay: string;
  phoneHref: string;
  smsHref: string;
  email: string;
  emailHref: string;
  weekdayOpens: string;
  weekdayCloses: string;
  hoursWeekday: string;
  hoursWeekdayCompact: string;
  hoursWeekend: string;
  hoursSummary: string;
  extendedHoursFee: number;
  extendedHoursNote: string;
  serviceRings: ResolvedTravelRing[];
}

const SITE_SETTINGS_QUERY = `*[_type == "siteSettings" && _id == "siteSettings"][0] {
  phone,
  phoneDisplay,
  email,
  weekdayOpens,
  weekdayCloses,
  weekendHours,
  extendedHoursFee,
  travelRings[] {
    maxMiles,
    range,
    fee,
    label
  }
}`;

function toTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (!digits) return BUSINESS.phoneHref;
  if (digits.startsWith("+")) return `tel:${digits}`;
  return digits.length === 10 ? `tel:+1${digits}` : `tel:+${digits}`;
}

function toSmsHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (!digits) return BUSINESS.smsHref;
  if (digits.startsWith("+")) return `sms:${digits}`;
  return digits.length === 10 ? `sms:+1${digits}` : `sms:+${digits}`;
}

function isValidTime(hhmm: string | undefined): hhmm is string {
  return Boolean(hhmm && /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm));
}

export const fetchSiteSettings = cache(async (): Promise<ResolvedSiteSettings> => {
  const raw = await sanityFetch<SanitySiteSettings | null>(SITE_SETTINGS_QUERY, {}, null);

  const phone = raw?.phone?.trim() || BUSINESS.phone;
  const phoneDisplay = raw?.phoneDisplay?.trim() || BUSINESS.phoneDisplay;
  const phoneHref = raw?.phone?.trim()
    ? toTelHref(raw.phone.trim())
    : raw?.phoneDisplay?.trim()
      ? toTelHref(raw.phoneDisplay.trim())
      : BUSINESS.phoneHref;
  const smsHref = raw?.phone?.trim()
    ? toSmsHref(raw.phone.trim())
    : raw?.phoneDisplay?.trim()
      ? toSmsHref(raw.phoneDisplay.trim())
      : BUSINESS.smsHref;

  const email = raw?.email?.trim() || BUSINESS.email;
  const emailHref = `mailto:${email}`;

  const weekdayOpens = isValidTime(raw?.weekdayOpens)
    ? raw.weekdayOpens
    : OPENING_HOURS[0].opens;
  const weekdayCloses = isValidTime(raw?.weekdayCloses)
    ? raw.weekdayCloses
    : OPENING_HOURS[0].closes;

  const opens12 = formatTime12h(weekdayOpens);
  const closes12 = formatTime12h(weekdayCloses);
  const hoursWeekday = `${opens12} – ${closes12}`;
  const hoursWeekdayCompact = `${opens12}–${closes12}`;
  const hoursWeekend = raw?.weekendHours?.trim() || HOURS_WEEKEND;
  const hoursSummary = `Mon–Fri ${hoursWeekdayCompact} · Sat–Sun ${hoursWeekend.toLowerCase()}`;

  const extendedHoursFee =
    typeof raw?.extendedHoursFee === "number" && raw.extendedHoursFee >= 0
      ? raw.extendedHoursFee
      : EXTENDED_HOURS_FEE;
  const extendedHoursNote = `Appointments outside ${hoursWeekdayCompact} (and weekends) include a flat $${extendedHoursFee} Extended Service Hours fee.`;

  const validSanityRings = (raw?.travelRings ?? []).filter(
    (r): r is Required<SanityTravelRing> =>
      typeof r.maxMiles === "number" &&
      r.maxMiles > 0 &&
      typeof r.range === "string" &&
      r.range.trim().length > 0 &&
      typeof r.fee === "number" &&
      r.fee >= 0 &&
      typeof r.label === "string" &&
      r.label.trim().length > 0
  );

  const serviceRings: ResolvedTravelRing[] =
    validSanityRings.length > 0
      ? validSanityRings.map((ring, idx) => {
          const fallback =
            SERVICE_RINGS.find((d) => d.maxMiles === ring.maxMiles) ??
            SERVICE_RINGS[Math.min(idx, SERVICE_RINGS.length - 1)];
          return {
            maxMiles: ring.maxMiles,
            range: ring.range.trim(),
            fee: ring.fee,
            label: ring.label.trim(),
            color: fallback.color,
            fillColor: fallback.fillColor,
          };
        })
      : SERVICE_RINGS.map((ring) => ({ ...ring }));

  return {
    phone,
    phoneDisplay,
    phoneHref,
    smsHref,
    email,
    emailHref,
    weekdayOpens,
    weekdayCloses,
    hoursWeekday,
    hoursWeekdayCompact,
    hoursWeekend,
    hoursSummary,
    extendedHoursFee,
    extendedHoursNote,
    serviceRings,
  };
});
