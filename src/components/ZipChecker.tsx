"use client";

import { useState } from "react";
import Link from "next/link";
import { loadGoogleMaps } from "@/lib/googleMaps";
import {
  distanceFromServiceCenter,
  formatServiceAreaFee,
  getServiceRing,
  SERVICE_AREA_CENTER,
  SERVICE_RINGS,
  type ServiceRing,
} from "@/lib/serviceArea";
import socalZipsData from "@/lib/socalZips.json";
import { BUSINESS } from "@/lib/siteConfig";

const SOCAL_ZIPS = socalZipsData as unknown as Record<string, [number, number]>;
const FALLBACK_TIMEOUT_MS = 5000;

export interface CheckedLocation {
  lat: number;
  lng: number;
  label: string;
  query: string;
  isZipOnly: boolean;
  distanceMiles: number;
  distanceSource: "driving" | "straight-line";
  ring: ServiceRing | null;
}

interface CoverageResult {
  ring: ServiceRing | null;
  distanceMiles?: number;
  distanceSource?: "driving" | "straight-line";
  resolvedLabel?: string;
  isZipOnly?: boolean;
  message: string;
}

interface ZipCheckerProps {
  compact?: boolean;
  showCoverageLink?: boolean;
  serviceRings?: readonly ServiceRing[];
  phoneDisplay?: string;
  phoneHref?: string;
  comeToUsHref?: string;
  onLocationFound?: (location: CheckedLocation | null) => void;
}

async function fetchTravelDistance(
  latitude: number,
  longitude: number,
  signal: AbortSignal
): Promise<{ miles: number; source: "driving" | "straight-line" }> {
  try {
    const params = new URLSearchParams({
      lat: latitude.toFixed(4),
      lng: longitude.toFixed(4),
    });
    const response = await fetch(`/api/travel-distance?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal,
    });
    if (response.ok) {
      const data = (await response.json()) as {
        miles?: number;
        source?: string;
      };
      if (
        typeof data.miles === "number" &&
        Number.isFinite(data.miles) &&
        (data.source === "driving" || data.source === "straight-line")
      ) {
        return { miles: data.miles, source: data.source };
      }
    }
  } catch {
    // Fall back to straight-line distance below.
  }

  return {
    miles: distanceFromServiceCenter(latitude, longitude),
    source: "straight-line",
  };
}

function buildResult(
  distanceMiles: number,
  distanceSource: "driving" | "straight-line",
  rings: readonly ServiceRing[],
  {
    isZipOnly,
    resolvedLabel,
  }: { isZipOnly: boolean; resolvedLabel?: string }
): { result: CoverageResult; distanceMiles: number; ring: ServiceRing | null } {
  const ring = getServiceRing(distanceMiles, rings);
  const maxMiles = rings[rings.length - 1]?.maxMiles ?? 100;
  const milesUnit = distanceSource === "driving" ? "driving miles" : "miles";
  const subject = isZipOnly
    ? "This ZIP code"
    : resolvedLabel
      ? resolvedLabel
      : "This location";

  if (!ring) {
    return {
      distanceMiles,
      ring: null,
      result: {
        ring: null,
        distanceMiles,
        distanceSource,
        resolvedLabel,
        isZipOnly,
        message: `${subject} is about ${Math.round(distanceMiles)} ${milesUnit} from our Eastvale service-area center and outside our regular ${maxMiles}-mile coverage. Call Ray—availability may vary by job and schedule.`,
      },
    };
  }

  return {
    distanceMiles,
    ring,
    result: {
      ring,
      distanceMiles,
      distanceSource,
      resolvedLabel,
      isZipOnly,
      message: `${subject} is about ${Math.round(distanceMiles)} ${milesUnit} from our Eastvale service-area center. Your estimated travel fee is ${formatServiceAreaFee(ring.fee).toLowerCase()}.`,
    },
  };
}

async function geocodeWithGoogle(
  address: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  try {
    const google = await loadGoogleMaps();
    if (!google.maps.Geocoder) return null;

    const geocoder = new google.maps.Geocoder();
    const request: Record<string, unknown> = {
      address,
      componentRestrictions: { country: "us" },
    };

    return await new Promise((resolve) => {
      geocoder.geocode(request, (results, status) => {
        if (status !== "OK" || !results?.length) {
          resolve(null);
          return;
        }
        const top = results[0];
        const loc = top.geometry?.location;
        if (!loc) {
          resolve(null);
          return;
        }
        const lat = loc.lat();
        const lng = loc.lng();
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          resolve(null);
          return;
        }
        resolve({
          lat,
          lng,
          label: top.formatted_address?.replace(/, USA$/, "") || address,
        });
      });
    });
  } catch {
    return null;
  }
}

async function geocodeWithNominatim(
  address: string,
  signal: AbortSignal
): Promise<{ lat: number; lng: number; label: string } | null> {
  // Bias toward Southern California when the user enters a street address or city without a state.
  const hasStateOrZip = /\b(ca|california|\d{5})\b/i.test(address);
  const query = hasStateOrZip ? address : `${address}, CA`;

  const params = new URLSearchParams({
    format: "json",
    limit: "1",
    countrycodes: "us",
    q: query,
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      headers: { Accept: "application/json" },
      signal,
    }
  );
  if (!response.ok) return null;

  const data = (await response.json()) as Array<{
    lat?: string;
    lon?: string;
    display_name?: string;
  }>;
  const first = data[0];
  if (!first) return null;

  const lat = Number(first.lat);
  const lng = Number(first.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  // Shorten Nominatim's verbose display_name to the first 3 comma-separated parts.
  const shortLabel = first.display_name
    ? first.display_name.split(",").slice(0, 3).join(",").trim()
    : address;

  return { lat, lng, label: shortLabel };
}

export default function ZipChecker({
  compact = false,
  showCoverageLink = false,
  serviceRings = SERVICE_RINGS,
  phoneDisplay = BUSINESS.phoneDisplay,
  phoneHref = BUSINESS.phoneHref,
  comeToUsHref = "/coverage#come-to-us",
  onLocationFound,
}: ZipCheckerProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<CoverageResult | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleCheck() {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setResult({
        ring: null,
        message: "Enter a street address, city, or 5-digit ZIP code.",
      });
      return;
    }

    const cleanedZip = trimmed.replace(/\s/g, "");
    const isFiveDigitZip = /^\d{5}$/.test(cleanedZip);

    setChecking(true);
    setResult(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), FALLBACK_TIMEOUT_MS);

    try {
      if (isFiveDigitZip) {
        let latitude: number;
        let longitude: number;

        // 1. Instant local coordinate lookup for Southern California 5-digit ZIP codes.
        const localCoords = SOCAL_ZIPS[cleanedZip];
        if (localCoords) {
          [latitude, longitude] = localCoords;
        } else {
          // Timed fallback for non-SoCal US ZIP codes.
          const response = await fetch(`https://api.zippopotam.us/us/${cleanedZip}`, {
            headers: { Accept: "application/json" },
            signal: controller.signal,
          });
          if (!response.ok) throw new Error("ZIP code not found");

          const data = (await response.json()) as {
            places?: Array<{ latitude?: string; longitude?: string }>;
          };
          latitude = Number(data.places?.[0]?.latitude);
          longitude = Number(data.places?.[0]?.longitude);
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            throw new Error("ZIP code coordinates unavailable");
          }
        }

        const distance = await fetchTravelDistance(
          latitude,
          longitude,
          controller.signal
        );
        const built = buildResult(distance.miles, distance.source, serviceRings, {
          isZipOnly: true,
        });
        setResult(built.result);
        onLocationFound?.({
          lat: latitude,
          lng: longitude,
          label: `ZIP ${cleanedZip}`,
          query: cleanedZip,
          isZipOnly: true,
          distanceMiles: built.distanceMiles,
          distanceSource: distance.source,
          ring: built.ring,
        });
        return;
      }

      // 2. Street address or city — try Google Maps Geocoder first, then Nominatim fallback.
      const geocoded =
        (await geocodeWithGoogle(trimmed)) ??
        (await geocodeWithNominatim(trimmed, controller.signal));

      if (!geocoded) {
        setResult({
          ring: null,
          message: `We couldn’t find that address. Try including the city or ZIP code, or call/text ${phoneDisplay} and Ray will confirm the fee.`,
        });
        return;
      }

      const distance = await fetchTravelDistance(
        geocoded.lat,
        geocoded.lng,
        controller.signal
      );
      const built = buildResult(distance.miles, distance.source, serviceRings, {
        isZipOnly: false,
        resolvedLabel: geocoded.label,
      });
      setResult(built.result);
      onLocationFound?.({
        lat: geocoded.lat,
        lng: geocoded.lng,
        label: geocoded.label,
        query: trimmed,
        isZipOnly: false,
        distanceMiles: built.distanceMiles,
        distanceSource: distance.source,
        ring: built.ring,
      });
    } catch {
      setResult({
        ring: null,
        message: `We couldn’t calculate that location right now. Call or text ${phoneDisplay} and Ray will confirm the fee.`,
      });
    } finally {
      window.clearTimeout(timeoutId);
      setChecking(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter" && !checking) {
      event.preventDefault();
      void handleCheck();
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          autoComplete="street-address"
          placeholder="Address, city, or ZIP code"
          aria-label="Street address, city, or ZIP code"
          value={query}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setResult(null);
            if (!next.trim()) {
              onLocationFound?.(null);
            }
          }}
          onKeyDown={handleKeyDown}
          className={`font-body border border-brand-border rounded-lg px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 bg-brand-canvas ${
            compact ? "w-full sm:w-64" : "w-full sm:w-72"
          }`}
        />
        <button
          type="button"
          onClick={() => void handleCheck()}
          disabled={checking}
          className="font-body font-semibold text-sm bg-brand-action text-white px-5 py-2.5 rounded-lg hover:bg-brand-green-dk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-canvas transition-colors disabled:opacity-60"
        >
          {checking ? "Checking…" : "Check coverage"}
        </button>
        {!compact && (
          <>
            <span className="font-body text-brand-muted text-sm">or</span>
            <a href={phoneHref} className="font-body font-semibold text-brand-green text-sm hover:underline">
              {phoneDisplay}
            </a>
          </>
        )}
      </div>

      {result && (
        <div
          className="mt-3 rounded-lg border p-3.5"
          style={{
            backgroundColor: result.ring ? `color-mix(in srgb, ${result.ring.color} 12%, var(--canvas))` : "var(--surface)",
            borderColor: result.ring?.color ?? "var(--border)",
          }}
          aria-live="polite"
        >
          <div className="flex items-center gap-2 mb-1">
            {result.ring && (
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: result.ring.color }} />
            )}
            <span className="font-body font-semibold text-sm text-brand-dark">
              {result.ring
                ? result.ring.range
                : typeof result.distanceMiles === "number"
                  ? "Outside regular coverage"
                  : "Check location"}
            </span>
            {result.ring && (
              <span
                className="font-body text-xs font-semibold px-2 py-0.5 rounded-full ml-auto text-white"
                style={{ backgroundColor: result.ring.color }}
              >
                {result.ring.fee === 0 ? "$0 fee" : `$${result.ring.fee} fee`}
              </span>
            )}
          </div>
          <p className="font-body text-sm text-brand-dark leading-relaxed">{result.message}</p>
          {result.ring && (
            <p className="font-body text-[11px] text-brand-muted mt-1">
              {result.distanceSource === "driving"
                ? result.isZipOnly
                  ? `Estimate based on driving distance to the ZIP-code center — enter your street address for a more exact distance from ${SERVICE_AREA_CENTER.address}.`
                  : `Estimate based on driving distance from ${SERVICE_AREA_CENTER.address}; exact fee is confirmed before dispatch.`
                : result.isZipOnly
                  ? `Estimate based on straight-line distance to the ZIP-code center — exact driving distance and fee are confirmed before dispatch.`
                  : `Estimate based on straight-line distance from ${SERVICE_AREA_CENTER.address}; exact driving distance and fee are confirmed before dispatch.`}
            </p>
          )}
          {result.ring && result.ring.fee > 0 && (
            <p className="font-body text-xs text-brand-dark mt-2 pt-2 border-t border-brand-border">
              Want to skip the ${result.ring.fee} travel fee?{" "}
              <Link href={comeToUsHref} className="font-semibold text-brand-green underline hover:opacity-80">
                You can meet Ray in Eastvale by appointment
              </Link>
              .
            </p>
          )}
        </div>
      )}

      {showCoverageLink && (
        <Link href="/coverage" className="font-body text-xs text-brand-green hover:underline mt-2 inline-block">
          View full coverage map →
        </Link>
      )}
    </div>
  );
}
