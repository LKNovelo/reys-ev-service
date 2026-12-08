import {
  SITE_URL,
  BUSINESS,
  MAX_SERVICE_MILES,
  citiesInServiceRange,
  OPENING_HOURS,
} from "@/lib/siteConfig";
import { SERVICE_AREA_CENTER } from "@/lib/serviceArea";

/**
 * Renders a JSON-LD block. Next injects this into the HTML as-is, so every
 * value must already be safe — we only ever pass our own structured objects,
 * never raw user input.
 */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/* ── Business ──────────────────────────────────────────────────────────────── */

export const BUSINESS_ID = `${SITE_URL}/#business`;

export function localBusinessSchema(overrides?: {
  phone?: string;
  email?: string;
  weekdayOpens?: string;
  weekdayCloses?: string;
}) {
  const openingHours = OPENING_HOURS.map(({ days, opens, closes }, i) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: [...days],
    opens: i === 0 && overrides?.weekdayOpens ? overrides.weekdayOpens : opens,
    closes: i === 0 && overrides?.weekdayCloses ? overrides.weekdayCloses : closes,
  }));

  return {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    "@id": BUSINESS_ID,
    name: BUSINESS.name,
    legalName: BUSINESS.legalName,
    description: BUSINESS.description,
    url: SITE_URL,
    telephone: overrides?.phone ?? BUSINESS.phone,
    email: overrides?.email ?? BUSINESS.email,
    priceRange: BUSINESS.priceRange,
    image: `${SITE_URL}/opengraph-image`,
    logo: `${SITE_URL}/rays-ev-service-logo.webp`,
    founder: {
      "@type": "Person",
      name: BUSINESS.founder,
      jobTitle: "Owner & lead technician",
    },
    // Appointment-only meetup / service-area center (no walk-in counter).
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS.streetAddress,
      addressLocality: BUSINESS.city,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: BUSINESS.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: BUSINESS.latitude,
      longitude: BUSINESS.longitude,
    },
    areaServed: [
      // The real boundary: a 100-mile radius from the service-area center.
      // Kept in sync with the ring model rather than restated by hand.
      {
        "@type": "GeoCircle",
        geoMidpoint: {
          "@type": "GeoCoordinates",
          latitude: SERVICE_AREA_CENTER.lat,
          longitude: SERVICE_AREA_CENTER.lng,
        },
        // Metres. 100 miles — the outermost ring in serviceArea.ts.
        geoRadius: String(Math.round(MAX_SERVICE_MILES * 1609.344)),
        description: `Within ${MAX_SERVICE_MILES} miles of ${SERVICE_AREA_CENTER.address}`,
      },
      // Named markets, so engines have familiar strings to match against.
      // Filtered against the radius so a stale entry can't misrepresent range.
      ...citiesInServiceRange().map(({ name }) => ({
        "@type": "City",
        name,
        containedInPlace: { "@type": "State", name: "California" },
      })),
    ],
    openingHoursSpecification: openingHours,
    knowsAbout: [
      "Tesla diagnostics",
      "Tesla Toolbox 3",
      "electric vehicle battery service",
      "high voltage systems",
      "EV pre-purchase inspection",
    ],
    slogan: "Your Tesla, Diagnosed Where It Sits.",
  };
}

/* ── Services ──────────────────────────────────────────────────────────────── */

export interface SchemaService {
  title: string;
  shortDesc?: string;
  price?: number;
  priceSuffix?: string;
  slug?: { current?: string };
}

export function servicesSchema(services: SchemaService[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Mobile Tesla services",
    itemListElement: services.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: s.title,
        description: s.shortDesc,
        serviceType: s.title,
        provider: { "@id": BUSINESS_ID },
        areaServed: {
          "@type": "GeoCircle",
          geoMidpoint: {
            "@type": "GeoCoordinates",
            latitude: SERVICE_AREA_CENTER.lat,
            longitude: SERVICE_AREA_CENTER.lng,
          },
          geoRadius: "160934.4",
        },
        ...(typeof s.price === "number"
          ? {
              offers: {
                "@type": "Offer",
                price: s.price,
                priceCurrency: "USD",
                // "starting"/"flat" is surfaced as a qualifier, not a range.
                description: s.priceSuffix
                  ? `${s.priceSuffix} price`
                  : undefined,
                availability: "https://schema.org/InStock",
                url: s.slug?.current
                  ? `${SITE_URL}/services#${s.slug.current}`
                  : `${SITE_URL}/services`,
              },
            }
          : {}),
      },
    })),
  };
}

/* ── City service area ─────────────────────────────────────────────────────── */

/**
 * Ties a specific city to the business as a served area. Paired with the
 * FAQPage and BreadcrumbList schemas on each /service-area/[city] page.
 */
export function cityServiceSchema({
  cityName,
  slug,
  description,
  lat,
  lng,
  areaType = "City",
}: {
  cityName: string;
  slug: string;
  description: string;
  lat: number;
  lng: number;
  areaType?: "City" | "AdministrativeArea" | "Place";
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `Mobile Tesla diagnostics and repair in ${cityName}, CA`,
    description,
    serviceType: "Mobile electric vehicle diagnostics and repair",
    provider: { "@id": BUSINESS_ID },
    areaServed: {
      "@type": areaType,
      name: cityName,
      geo: {
        "@type": "GeoCoordinates",
        latitude: lat,
        longitude: lng,
      },
      containedInPlace: { "@type": "State", name: "California" },
    },
    url: `${SITE_URL}/service-area/${slug}`,
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: `${SITE_URL}/contact`,
      servicePhone: BUSINESS.phone,
    },
  };
}

/* ── FAQ ───────────────────────────────────────────────────────────────────── */

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

/* ── Blog post ─────────────────────────────────────────────────────────────── */

export function blogPostingSchema(post: {
  title: string;
  slug: string;
  excerpt?: string | null;
  publishedAt: string;
  updatedAt?: string;
  imageUrl?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title.slice(0, 110),
    description: post.excerpt ?? undefined,
    image: post.imageUrl ?? `${SITE_URL}/opengraph-image`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: {
      "@type": "Person",
      name: BUSINESS.founder,
      url: `${SITE_URL}/about`,
    },
    publisher: { "@id": BUSINESS_ID },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${post.slug}`,
    },
  };
}

/* ── Breadcrumbs ───────────────────────────────────────────────────────────── */

export function breadcrumbSchema(crumbs: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(({ name, path }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: `${SITE_URL}${path}`,
    })),
  };
}
