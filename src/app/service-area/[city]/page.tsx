import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CTABar } from "@/components/CTABlocks";
import JsonLd, {
  faqSchema,
  breadcrumbSchema,
  cityServiceSchema,
} from "@/components/JsonLd";
import { BUSINESS, SITE_URL } from "@/lib/siteConfig";
import { fetchSiteSettings } from "@/lib/siteSettings";
import {
  SERVICE_AREA_CITIES_CONTENT,
  getCity,
} from "@/lib/serviceAreaCities";
import {
  getServiceRing,
  formatServiceAreaFee,
  SERVICE_AREA_CENTER,
} from "@/lib/serviceArea";
import { getTravelDistance } from "@/lib/travelDistance";
import type { Metadata } from "next";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ city: string }>;
}

export function generateStaticParams() {
  return SERVICE_AREA_CITIES_CONTENT.map(({ slug }) => ({ city: slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { city: slug } = await params;
  const city = getCity(slug);
  if (!city) return { title: "Service area not found" };

  const title =
    city.kind === "region"
      ? `Mobile Tesla Repair in ${city.name}`
      : `Mobile Tesla Repair in ${city.name}, CA`;
  return {
    title,
    description: city.metaDescription,
    alternates: { canonical: `/service-area/${city.slug}` },
    openGraph: {
      title: `${title} | Ray's EV Service`,
      description: city.metaDescription,
      url: `${SITE_URL}/service-area/${city.slug}`,
      siteName: "Ray's EV Service",
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Ray's EV Service`,
      description: city.metaDescription,
    },
  };
}

export default async function ServiceAreaCityPage({ params }: PageProps) {
  const { city: slug } = await params;
  const city = getCity(slug);
  if (!city) notFound();

  const displayName = city.name.charAt(0).toUpperCase() + city.name.slice(1);

  const settings = await fetchSiteSettings();

  // Computed via cached Google Routes driving distance (with straight-line fallback)
  // so every city/region page stays consistent with the coverage map and Sanity settings.
  const { miles, source } = await getTravelDistance(city.lat, city.lng);
  const ring = getServiceRing(miles, settings.serviceRings);
  const feeLabel = ring ? formatServiceAreaFee(ring.fee) : "Call to confirm";
  const roundedMiles = Math.round(miles);

  const nearby = city.nearby
    .map((s) => getCity(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <JsonLd
        data={cityServiceSchema({
          cityName: displayName,
          slug: city.slug,
          description: city.metaDescription,
          lat: city.lat,
          lng: city.lng,
          areaType: city.schemaAreaType ?? "City",
        })}
      />
      <JsonLd data={faqSchema(city.faqs)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Coverage", path: "/coverage" },
          { name: displayName, path: `/service-area/${city.slug}` },
        ])}
      />

      <Nav />
      <main id="main-content">
        {/* Hero */}
        <div className="bg-brand-surface border-b border-brand-border px-5 py-14">
          <div className="max-w-4xl mx-auto">
            <nav aria-label="Breadcrumb" className="mb-4">
              <ol className="flex items-center gap-2 text-xs font-body text-brand-muted">
                <li><Link href="/" className="hover:text-brand-green">Home</Link></li>
                <li aria-hidden="true">›</li>
                <li><Link href="/coverage" className="hover:text-brand-green">Coverage</Link></li>
                <li aria-hidden="true">›</li>
                <li aria-current="page" className="text-brand-dark">{displayName}</li>
              </ol>
            </nav>

            <span className="section-label">{city.county}</span>
            <h1 className="font-display font-semibold text-brand-dark text-4xl sm:text-5xl tracking-wide mb-4">
              Mobile Tesla repair in {city.name}
            </h1>
            <p className="font-body text-brand-muted text-lg leading-relaxed max-w-2xl mb-6">
              {city.intro}
            </p>

            {/* The computed facts — this is what makes the page specific. */}
            <div className="grid sm:grid-cols-3 gap-3 mb-6">
              <div className="bg-brand-canvas border border-brand-border rounded-card p-4">
                <p className="font-display font-semibold text-brand-green text-2xl">
                  ~{roundedMiles} mi
                </p>
                <p className="font-body text-brand-muted text-xs mt-1">
                  {source === "driving"
                    ? "Driving distance from Eastvale"
                    : "From the Eastvale service-area center"}
                </p>
              </div>
              <div className="bg-brand-canvas border border-brand-border rounded-card p-4">
                <p className="font-display font-semibold text-brand-green text-2xl">
                  {ring?.fee === 0 ? "$0" : `$${ring?.fee ?? "—"}`}
                </p>
                <p className="font-body text-brand-muted text-xs mt-1">
                  {feeLabel} · confirmed before dispatch
                </p>
              </div>
              <div className="bg-brand-canvas border border-brand-border rounded-card p-4">
                <p className="font-display font-semibold text-brand-green text-2xl">
                  {city.scheduledDaysNote ? "Scheduled days" : "On-site"}
                </p>
                <p className="font-body text-brand-muted text-xs mt-1">
                  {city.scheduledDaysNote
                    ? "Book a scheduled service day with Ray"
                    : "Home, office, or safe roadside"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={BUSINESS.phoneHref}
                className="bg-brand-amber text-brand-ink font-body font-semibold text-sm px-6 py-3.5 rounded-lg hover:brightness-95 transition-all"
              >
                Call {BUSINESS.phoneDisplay}
              </a>
              <Link
                href="/contact"
                className="font-body font-semibold text-sm px-6 py-3.5 rounded-lg border border-brand-green text-brand-green hover:bg-brand-green-lt transition-all"
              >
                Request a visit
              </Link>
            </div>
          </div>
        </div>

        {/* Getting there + local context */}
        <section className="py-16 px-5 bg-brand-canvas">
          <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8">
            <div>
              <span className="section-label">Getting to you</span>
              <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-3">
                The drive
              </h2>
              <p className="font-body text-brand-muted text-base leading-relaxed">
                {city.route}
              </p>
            </div>
            <div>
              <span className="section-label">What we see here</span>
              <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-3">
                {displayName} specifics
              </h2>
              <p className="font-body text-brand-muted text-base leading-relaxed">
                {city.localContext}
              </p>
            </div>
          </div>

          {city.citiesCovered && city.citiesCovered.length > 0 && (
            <div className="max-w-4xl mx-auto mt-10 pt-8 border-t border-brand-border">
              <span className="section-label">Cities &amp; Communities Served</span>
              <h2 className="font-display font-semibold text-brand-dark text-xl tracking-wide mb-4">
                Communities covered across {city.name}
              </h2>
              <div className="flex flex-wrap gap-2">
                {city.citiesCovered.map((c) => (
                  <span
                    key={c}
                    className="font-body text-xs font-semibold bg-brand-surface border border-brand-border text-brand-dark px-3 py-1.5 rounded-full"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Common jobs */}
        <section className="py-16 px-5 bg-brand-surface border-y border-brand-border">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">Most requested</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-8">
              What {city.name} calls about
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {city.commonJobs.map(({ title, detail }) => (
                <div
                  key={title}
                  className="bg-brand-canvas border border-brand-border rounded-card p-5"
                >
                  <h3 className="font-display font-semibold text-brand-dark text-lg tracking-wide mb-2">
                    {title}
                  </h3>
                  <p className="font-body text-brand-muted text-sm leading-relaxed">
                    {detail}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <Link
                href="/services"
                className="font-body inline-flex items-center gap-2 text-brand-green font-semibold text-sm border border-brand-green px-6 py-3 rounded-lg hover:bg-brand-canvas transition-colors"
              >
                All services &amp; pricing
              </Link>
            </div>
          </div>
        </section>

        {/* Fee-avoidance option — only shown where a fee actually applies. */}
        {ring && ring.fee > 0 && (
          <section className="py-14 px-5 bg-brand-canvas">
            <div className="max-w-3xl mx-auto border-2 border-brand-green rounded-card p-6 sm:p-8 bg-brand-green-lt">
              <span className="section-label text-brand-green-ink">Want to skip the ${ring.fee}?</span>
              <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-3">
                You can come to us instead
              </h2>
              <p className="font-body text-brand-dark text-base leading-relaxed mb-4">
                The ${ring.fee} covers drive time to {city.name}. If you&apos;d
                rather keep it, meet Ray at {SERVICE_AREA_CENTER.address} by
                appointment and the service-area fee doesn&apos;t apply. Same
                diagnostics, same written report.
              </p>
              <p className="font-body text-brand-green-ink text-sm leading-relaxed mb-5">
                By appointment only — there&apos;s no waiting room or walk-in
                counter. Call or text to arrange a time.
              </p>
              <a
                href={BUSINESS.phoneHref}
                className="bg-brand-action text-white font-body font-semibold text-sm px-6 py-3 rounded-lg hover:bg-brand-green-dk transition-colors inline-block"
              >
                Call {BUSINESS.phoneDisplay}
              </a>
            </div>
          </section>
        )}

        {/* Ray's note — shown only when a real field note is populated */}
        {city.rayNote?.trim() && (
          <section className="py-16 px-5 bg-brand-canvas">
            <div className="max-w-3xl mx-auto">
              <span className="section-label">From the field</span>
              <blockquote className="border-l-4 border-brand-amber pl-5 py-1">
                <p className="font-body text-brand-dark text-lg leading-relaxed italic">
                  {city.rayNote}
                </p>
                <footer className="font-body text-brand-muted text-sm mt-3 not-italic">
                  — Ray Novelo, owner
                </footer>
              </blockquote>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section className="py-16 px-5 bg-brand-surface border-y border-brand-border">
          <div className="max-w-3xl mx-auto">
            <span className="section-label">Common questions</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-8">
              {displayName} questions
            </h2>
            <div className="flex flex-col gap-5">
              {city.faqs.map(({ q, a }) => (
                <div key={q}>
                  <h3 className="font-display font-semibold text-brand-dark text-lg tracking-wide mb-1.5">
                    {q}
                  </h3>
                  <p className="font-body text-brand-muted text-base leading-relaxed">
                    {a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Nearby + coverage link */}
        <section className="py-14 px-5 bg-brand-canvas">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">Nearby</span>
            <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-5">
              Other areas Ray covers
            </h2>
            <div className="flex flex-wrap gap-3 mb-6">
              {nearby.map((n) => (
                <Link
                  key={n.slug}
                  href={`/service-area/${n.slug}`}
                  className="font-body text-sm border border-brand-border rounded-lg px-4 py-2.5 text-brand-dark hover:border-brand-green hover:text-brand-green transition-colors"
                >
                  Tesla repair in {n.name} →
                </Link>
              ))}
            </div>
            <p className="font-body text-brand-muted text-sm leading-relaxed">
              Not in {city.name}? Ray covers up to 100 driving miles from the Eastvale
              service-area center at {SERVICE_AREA_CENTER.address}.{" "}
              <Link href="/coverage" className="text-brand-green font-semibold hover:underline">
                Check your ZIP on the coverage map
              </Link>{" "}
              for an exact fee estimate.
            </p>
          </div>
        </section>

        <CTABar />
      </main>
      <Footer />
    </>
  );
}
