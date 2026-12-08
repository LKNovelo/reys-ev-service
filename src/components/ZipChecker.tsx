"use client";

import { useState } from "react";
import Link from "next/link";
import {
  distanceFromServiceCenter,
  formatServiceAreaFee,
  getServiceRing,
  SERVICE_AREA_CENTER,
  SERVICE_RINGS,
} from "@/lib/serviceArea";
import socalZipsData from "@/lib/socalZips.json";
import { BUSINESS } from "@/lib/siteConfig";

const SOCAL_ZIPS = socalZipsData as unknown as Record<string, [number, number]>;
const FALLBACK_TIMEOUT_MS = 5000;

type ServiceRing = (typeof SERVICE_RINGS)[number];

interface CoverageResult {
  ring: ServiceRing | null;
  distanceMiles?: number;
  message: string;
}

interface ZipCheckerProps {
  compact?: boolean;
  showCoverageLink?: boolean;
}

function buildResult(latitude: number, longitude: number): CoverageResult {
  const distanceMiles = distanceFromServiceCenter(latitude, longitude);
  const ring = getServiceRing(distanceMiles);

  if (!ring) {
    return {
      ring: null,
      distanceMiles,
      message: `This ZIP code is about ${Math.round(distanceMiles)} miles from our Eastvale service-area center and outside our regular 100-mile coverage. Call Ray—availability may vary by job and schedule.`,
    };
  }

  return {
    ring,
    distanceMiles,
    message: `This ZIP code is about ${Math.round(distanceMiles)} miles from our Eastvale service-area center. Your estimated fee is ${formatServiceAreaFee(ring.fee).toLowerCase()}.`,
  };
}

export default function ZipChecker({ compact = false, showCoverageLink = false }: ZipCheckerProps) {
  const [zip, setZip] = useState("");
  const [result, setResult] = useState<CoverageResult | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleCheck() {
    const cleaned = zip.replace(/\s/g, "");
    if (!/^\d{5}$/.test(cleaned)) {
      setResult({ ring: null, message: "Enter a valid 5-digit ZIP code." });
      return;
    }

    // Instant local lookup for Southern California ZIP codes (zero network latency).
    const localCoords = SOCAL_ZIPS[cleaned];
    if (localCoords) {
      setResult(buildResult(localCoords[0], localCoords[1]));
      return;
    }

    // Timed fallback for non-SoCal US ZIP codes.
    setChecking(true);
    setResult(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), FALLBACK_TIMEOUT_MS);

    try {
      const response = await fetch(`https://api.zippopotam.us/us/${cleaned}`, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("ZIP code not found");

      const data = (await response.json()) as {
        places?: Array<{ latitude?: string; longitude?: string }>;
      };
      const latitude = Number(data.places?.[0]?.latitude);
      const longitude = Number(data.places?.[0]?.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error("ZIP code coordinates unavailable");
      }

      setResult(buildResult(latitude, longitude));
    } catch {
      setResult({
        ring: null,
        message: `We couldn’t calculate this ZIP code right now. Call or text ${BUSINESS.phoneDisplay} and Ray will confirm the fee.`,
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
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={5}
          placeholder="Enter your ZIP code"
          aria-label="ZIP code"
          value={zip}
          onChange={(event) => {
            setZip(event.target.value);
            setResult(null);
          }}
          onKeyDown={handleKeyDown}
          className="font-body border border-brand-border rounded-lg px-4 py-2.5 text-sm text-brand-dark placeholder-brand-muted focus:border-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 w-44 bg-white"
        />
        <button
          type="button"
          onClick={() => void handleCheck()}
          disabled={checking}
          className="font-body font-semibold text-sm bg-brand-green text-white px-5 py-2.5 rounded-lg hover:bg-brand-green-dk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 focus-visible:ring-offset-2 transition-colors disabled:opacity-60"
        >
          {checking ? "Checking…" : "Check coverage"}
        </button>
        {!compact && (
          <>
            <span className="font-body text-brand-muted text-sm">or</span>
            <a href={BUSINESS.phoneHref} className="font-body font-semibold text-brand-green text-sm hover:underline">
              {BUSINESS.phoneDisplay}
            </a>
          </>
        )}
      </div>

      {result && (
        <div
          className="mt-3 rounded-lg border p-3.5"
          style={{
            backgroundColor: result.ring?.fillColor ?? "#f5f5f2",
            borderColor: result.ring?.color ?? "#d9d9d2",
          }}
          aria-live="polite"
        >
          <div className="flex items-center gap-2 mb-1">
            {result.ring && (
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: result.ring.color }} />
            )}
            <span className="font-body font-semibold text-sm text-brand-dark">
              {result.ring ? result.ring.range : "Outside regular coverage"}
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
            <p className="font-body text-[11px] text-[#374151] mt-1">
              Estimate based on the ZIP-code center; the service address is confirmed before dispatch from {SERVICE_AREA_CENTER.address}.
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
