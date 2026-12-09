/**
 * Single source of truth for site-wide constants used in metadata,
 * structured data, sitemap, and robots.
 */

import {
  EXTENDED_HOURS_FEE,
  SERVICE_AREA_CENTER,
  SERVICE_RINGS,
  distanceFromServiceCenter,
} from "./serviceArea";

export const SITE_URL = "https://raysevservice.com";

/** Outer edge of the coverage area, derived from the ring model. */
export const MAX_SERVICE_MILES =
  SERVICE_RINGS[SERVICE_RINGS.length - 1].maxMiles;

export const BUSINESS = {
  name: "Ray's EV Service",
  legalName: "Ray's EV Service",
  description:
    "Veteran-owned mobile diagnostics and selected repairs for Tesla Model S, 3, X, Y, Cybertruck, and other EV makes. " +
    "Qualified independent repairer serving Southern California from Eastvale.",
  phone: "+1-951-622-6222",
  phoneDisplay: "(951) 622-6222",
  phoneHref: "tel:+19516226222",
  smsHref: "sms:+19516226222",
  email: "RaysEVService@gmail.com",
  emailHref: "mailto:RaysEVService@gmail.com",
  founder: "Ray Novelo",
  // Appointment-only meetup / service-area center (no walk-in counter).
  streetAddress: "12571 Limonite Ave",
  city: "Eastvale",
  region: "CA",
  postalCode: "91752",
  country: "US",
  latitude: SERVICE_AREA_CENTER.lat,
  longitude: SERVICE_AREA_CENTER.lng,
  priceRange: "$$",
} as const;

/**
 * Named markets inside the 100-mile service radius, used for `areaServed` in
 * structured data alongside a GeoCircle.
 *
 * This is a curated list of recognizable markets, NOT every city in range —
 * there are ~104 of those, and enumerating them all would add roughly 12KB of
 * JSON-LD to every page. The GeoCircle in JsonLd.tsx expresses the true
 * boundary; this list gives search engines familiar names to match against.
 *
 * Coordinates are included so `assertCitiesInRange()` can verify at build time
 * that nothing here has drifted outside the radius. If the service-area center
 * or ring model in serviceArea.ts changes, that check will catch it.
 *
 * NOTE: mountain and high-desert entries (Big Bear, Idyllwild, Victorville,
 * Palmdale, Lancaster) are inside the radius by straight-line distance but are
 * long drives in practice. They're listed because they're genuinely served;
 * price them by time, not by the band.
 */
export const SERVICE_AREA_CITIES: { name: string; lat: number; lng: number }[] = [
  // Inland Empire — core
  { name: "Eastvale",          lat: 33.9525, lng: -117.5848 },
  { name: "Norco",             lat: 33.9310, lng: -117.5487 },
  { name: "Jurupa Valley",     lat: 34.0011, lng: -117.4855 },
  { name: "Corona",            lat: 33.8753, lng: -117.5664 },
  { name: "Chino",             lat: 34.0122, lng: -117.6889 },
  { name: "Chino Hills",       lat: 33.9898, lng: -117.7326 },
  { name: "Ontario",           lat: 34.0633, lng: -117.6509 },
  { name: "Rancho Cucamonga",  lat: 34.1064, lng: -117.5931 },
  { name: "Upland",            lat: 34.0975, lng: -117.6484 },
  { name: "Riverside",         lat: 33.9806, lng: -117.3755 },
  { name: "Fontana",           lat: 34.0922, lng: -117.4350 },
  { name: "Pomona",            lat: 34.0551, lng: -117.7500 },
  { name: "San Bernardino",    lat: 34.1083, lng: -117.2898 },
  { name: "Redlands",          lat: 34.0556, lng: -117.1825 },
  { name: "Moreno Valley",     lat: 33.9425, lng: -117.2297 },
  { name: "Perris",            lat: 33.7825, lng: -117.2286 },
  { name: "Lake Elsinore",     lat: 33.6681, lng: -117.3273 },
  { name: "Menifee",           lat: 33.6971, lng: -117.1850 },
  { name: "Murrieta",          lat: 33.5539, lng: -117.2139 },
  { name: "Temecula",          lat: 33.4936, lng: -117.1484 },
  { name: "Hemet",             lat: 33.7476, lng: -116.9720 },

  // Orange County
  { name: "Yorba Linda",       lat: 33.8886, lng: -117.8131 },
  { name: "Brea",              lat: 33.9167, lng: -117.9001 },
  { name: "Fullerton",         lat: 33.8704, lng: -117.9243 },
  { name: "Anaheim",           lat: 33.8366, lng: -117.9143 },
  { name: "Orange",            lat: 33.7879, lng: -117.8531 },
  { name: "Santa Ana",         lat: 33.7455, lng: -117.8677 },
  { name: "Tustin",            lat: 33.7458, lng: -117.8261 },
  { name: "Irvine",            lat: 33.6846, lng: -117.8265 },
  { name: "Costa Mesa",        lat: 33.6411, lng: -117.9187 },
  { name: "Newport Beach",     lat: 33.6189, lng: -117.9298 },
  { name: "Huntington Beach",  lat: 33.6603, lng: -117.9992 },
  { name: "Garden Grove",      lat: 33.7739, lng: -117.9414 },
  { name: "Mission Viejo",     lat: 33.6000, lng: -117.6720 },
  { name: "Lake Forest",       lat: 33.6469, lng: -117.6892 },
  { name: "San Clemente",      lat: 33.4270, lng: -117.6120 },

  // LA County
  { name: "Whittier",          lat: 33.9792, lng: -118.0328 },
  { name: "West Covina",       lat: 34.0686, lng: -117.9390 },
  { name: "Pasadena",          lat: 34.1478, lng: -118.1445 },
  { name: "Downey",            lat: 33.9401, lng: -118.1332 },
  { name: "Long Beach",        lat: 33.7701, lng: -118.1937 },
  { name: "Los Angeles",       lat: 34.0522, lng: -118.2437 },
  { name: "Glendale",          lat: 34.1425, lng: -118.2551 },
  { name: "Burbank",           lat: 34.1808, lng: -118.3090 },
  { name: "Torrance",          lat: 33.8358, lng: -118.3406 },
  { name: "Santa Monica",      lat: 34.0195, lng: -118.4912 },
  { name: "Sherman Oaks",      lat: 34.1511, lng: -118.4492 },
  { name: "Van Nuys",          lat: 34.1867, lng: -118.4487 },
  { name: "Northridge",        lat: 34.2381, lng: -118.5301 },
  { name: "Woodland Hills",    lat: 34.1684, lng: -118.6059 },
  { name: "Santa Clarita",     lat: 34.3917, lng: -118.5426 },

  // Ventura County
  { name: "Simi Valley",       lat: 34.2694, lng: -118.7815 },
  { name: "Thousand Oaks",     lat: 34.1706, lng: -118.8376 },
  { name: "Camarillo",         lat: 34.2164, lng: -119.0376 },

  // San Diego County
  { name: "Oceanside",         lat: 33.1959, lng: -117.3795 },
  { name: "Carlsbad",          lat: 33.1581, lng: -117.3506 },
  { name: "Vista",             lat: 33.2000, lng: -117.2425 },
  { name: "San Marcos",        lat: 33.1434, lng: -117.1661 },
  { name: "Escondido",         lat: 33.1192, lng: -117.0864 },
  { name: "Encinitas",         lat: 33.0370, lng: -117.2920 },
  { name: "Poway",             lat: 32.9628, lng: -117.0359 },
  { name: "El Cajon",          lat: 32.7948, lng: -116.9625 },
  { name: "San Diego",         lat: 32.7157, lng: -117.1611 },
  { name: "Chula Vista",       lat: 32.6401, lng: -117.0842 },

  // Desert & mountain — in radius, but long drives
  { name: "Palm Springs",      lat: 33.8303, lng: -116.5453 },
  { name: "Palm Desert",       lat: 33.7222, lng: -116.3745 },
  { name: "Victorville",       lat: 34.5362, lng: -117.2928 },
  { name: "Big Bear Lake",     lat: 34.2439, lng: -116.9114 },
];

/**
 * Named markets filtered to those actually inside the service radius.
 *
 * Guards against the failure mode where the service-area center or ring model
 * moves and the city list silently keeps advertising places that are now out
 * of range — which is exactly what happened when the model changed from named
 * zones to distance rings.
 */
export function citiesInServiceRange() {
  return SERVICE_AREA_CITIES.filter(
    ({ lat, lng }) => distanceFromServiceCenter(lat, lng) <= MAX_SERVICE_MILES
  );
}

/** Names only — for prose and lists. */
export function serviceAreaCityNames() {
  return citiesInServiceRange().map(({ name }) => name);
}

export const OPENING_HOURS = [
  {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:00",
    closes: "17:00",
  },
] as const;

export function formatTime12h(hhmm: string): string {
  const [hourStr, minStr] = hhmm.split(":");
  const hour24 = Number(hourStr);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minStr} ${period}`;
}

const weekdayOpens = formatTime12h(OPENING_HOURS[0].opens);
const weekdayCloses = formatTime12h(OPENING_HOURS[0].closes);

export const HOURS_WEEKDAY = `${weekdayOpens} – ${weekdayCloses}`;
export const HOURS_WEEKDAY_COMPACT = `${weekdayOpens}–${weekdayCloses}`;
export const HOURS_WEEKEND = "By appointment";
export const HOURS_SUMMARY = `Mon–Fri ${HOURS_WEEKDAY_COMPACT} · Sat–Sun by appointment`;
export const EXTENDED_HOURS_NOTE = `Appointments outside ${HOURS_WEEKDAY_COMPACT} (and weekends) include a flat $${EXTENDED_HOURS_FEE} Extended Service Hours fee.`;

/**
 * Builds page metadata with a correct canonical URL and page-specific
 * Open Graph / Twitter tags.
 *
 * Next merges `openGraph` shallowly — if a page omits it, the layout's block is
 * used verbatim and every page shares the homepage's title, description, and
 * URL. Every page must therefore supply its own, which this helper guarantees.
 *
 * `title` must NOT include the brand name; the layout template appends it.
 */
export function pageMeta({
  title,
  description,
  path,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}) {
  const fullTitle = `${title} | ${BUSINESS.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: BUSINESS.name,
      locale: "en_US",
      type,
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description,
    },
  };
}

/** Static routes included in the sitemap, with relative crawl priority. */
export const STATIC_ROUTES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { path: "/",          priority: 1.0, changeFrequency: "weekly"  },
  { path: "/services",  priority: 0.9, changeFrequency: "monthly" },
  { path: "/contact",   priority: 0.9, changeFrequency: "monthly" },
  { path: "/coverage",  priority: 0.8, changeFrequency: "monthly" },
  { path: "/about",     priority: 0.7, changeFrequency: "yearly"  },
  { path: "/ev-guide",  priority: 0.7, changeFrequency: "monthly" },
  { path: "/blog",      priority: 0.6, changeFrequency: "weekly"  },
  // /gear is deliberately excluded until the placeholder affiliate links are
  // replaced with real ones.
];
