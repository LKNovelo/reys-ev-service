import { NextResponse } from "next/server";
import { getTravelDistance } from "@/lib/travelDistance";

export const runtime = "nodejs";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const MAX_TRACKED_IPS = 5_000;

const ipHits = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const vercelIp = request.headers.get("x-real-ip");
  if (vercelIp) return vercelIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  if (ipHits.size >= MAX_TRACKED_IPS && !ipHits.has(ip)) {
    for (const [key, timestamps] of ipHits.entries()) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) ipHits.delete(key);
      else ipHits.set(key, recent);
    }
  }

  const existing = (ipHits.get(ip) ?? []).filter((t) => t > cutoff);
  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    ipHits.set(ip, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  ipHits.set(ip, existing);
  return { allowed: true, retryAfterSec: 0 };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  if (latParam === null || lngParam === null) {
    return NextResponse.json(
      { error: "Query parameters lat and lng are required." },
      { status: 400 }
    );
  }

  const lat = Number(latParam);
  const lng = Number(lngParam);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "Invalid latitude or longitude." },
      { status: 400 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many distance lookups. Please try again in a moment." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const result = await getTravelDistance(lat, lng);

  return NextResponse.json(result, {
    headers: {
      "Cache-Control":
        result.source === "driving"
          ? "public, s-maxage=86400, stale-while-revalidate=604800"
          : "no-store",
    },
  });
}
