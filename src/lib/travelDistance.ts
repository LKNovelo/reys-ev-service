import { unstable_cache } from "next/cache";
import {
  distanceFromServiceCenter,
  SERVICE_AREA_CENTER,
} from "./serviceArea";

export type DistanceSource = "driving" | "straight-line";

export interface TravelDistanceResult {
  miles: number;
  source: DistanceSource;
}

const ROUTES_API_URL =
  "https://routes.googleapis.com/directions/v2:computeRoutes";
const METERS_PER_MILE = 1609.344;
/**
 * Driving distance is always >= straight-line distance. Anything beyond 115
 * straight-line miles is guaranteed outside the 100-mile driving coverage area,
 * so we skip the external API call to protect quota from out-of-area queries.
 */
const MAX_STRAIGHT_LINE_LOOKUP_MILES = 115;
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const REQUEST_TIMEOUT_MS = 5000;

function roundCoord(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function roundTenths(value: number): number {
  return Math.round(value * 10) / 10;
}

async function fetchGoogleRoutesDrivingMiles(
  lat: number,
  lng: number
): Promise<number> {
  const apiKey = process.env.GOOGLE_ROUTES_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GOOGLE_ROUTES_API_KEY is not configured");
  }

  const response = await fetch(ROUTES_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      // Minimal field mask + TRAFFIC_UNAWARE keeps requests on the Routes
      // Essentials tier (10,000 free calls/month).
      "X-Goog-FieldMask": "routes.distanceMeters",
    },
    body: JSON.stringify({
      origin: {
        location: {
          latLng: {
            latitude: SERVICE_AREA_CENTER.lat,
            longitude: SERVICE_AREA_CENTER.lng,
          },
        },
      },
      destination: {
        location: {
          latLng: {
            latitude: lat,
            longitude: lng,
          },
        },
      },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Google Routes API error ${response.status}: ${detail.slice(0, 200)}`
    );
  }

  const data = (await response.json()) as {
    routes?: Array<{ distanceMeters?: number }>;
  };
  const meters = data.routes?.[0]?.distanceMeters;
  if (typeof meters !== "number" || !Number.isFinite(meters) || meters < 0) {
    throw new Error("Google Routes API returned no valid route distance");
  }

  return roundTenths(meters / METERS_PER_MILE);
}

const getCachedDrivingMiles = unstable_cache(
  async (latKey: string, lngKey: string): Promise<number> => {
    return fetchGoogleRoutesDrivingMiles(Number(latKey), Number(lngKey));
  },
  ["travel-distance-driving-miles-v1"],
  {
    revalidate: CACHE_TTL_SECONDS,
    tags: ["travel-distance"],
  }
);

/**
 * Returns driving miles from the Eastvale service-area center via Google Routes
 * API (cached 30 days), falling back cleanly to straight-line distance if the
 * API key is missing, the lookup fails, or the destination is far outside the
 * 100-mile service area.
 */
export async function getTravelDistance(
  lat: number,
  lng: number
): Promise<TravelDistanceResult> {
  const roundedLat = roundCoord(lat);
  const roundedLng = roundCoord(lng);
  const straightLineMiles = roundTenths(
    distanceFromServiceCenter(roundedLat, roundedLng)
  );

  if (straightLineMiles < 0.25) {
    return { miles: straightLineMiles, source: "driving" };
  }

  if (straightLineMiles > MAX_STRAIGHT_LINE_LOOKUP_MILES) {
    return { miles: straightLineMiles, source: "straight-line" };
  }

  if (!process.env.GOOGLE_ROUTES_API_KEY?.trim()) {
    return { miles: straightLineMiles, source: "straight-line" };
  }

  try {
    const drivingMiles = await getCachedDrivingMiles(
      roundedLat.toFixed(4),
      roundedLng.toFixed(4)
    );
    return { miles: drivingMiles, source: "driving" };
  } catch (err) {
    console.warn(
      "[travel-distance] Falling back to straight-line distance:",
      err instanceof Error ? err.message : String(err)
    );
    return { miles: straightLineMiles, source: "straight-line" };
  }
}

/**
 * Resolves travel distances for a list of locations with bounded concurrency,
 * sharing the 30-day per-coordinate cache.
 */
export async function getBatchTravelDistances<
  T extends { lat: number; lng: number },
>(
  items: readonly T[],
  concurrency = 8
): Promise<Array<T & TravelDistanceResult>> {
  const results: Array<T & TravelDistanceResult> = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      const item = items[idx];
      const distance = await getTravelDistance(item.lat, item.lng);
      results[idx] = { ...item, ...distance };
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
