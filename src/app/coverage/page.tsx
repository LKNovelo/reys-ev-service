import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { CTABar } from "@/components/CTABlocks";
import CoverageInteractive from "@/components/CoverageInteractive";
import type { Metadata } from "next";
import { pageMeta, SERVICE_AREA_CITIES } from "@/lib/siteConfig";
import { fetchSiteSettings } from "@/lib/siteSettings";
import JsonLd, { faqSchema } from "@/components/JsonLd";
import Link from "next/link";
import { SERVICE_AREA_CENTER } from "@/lib/serviceArea";
import { getBatchTravelDistances } from "@/lib/travelDistance";
import {
  SERVICE_AREA_CITIES_ONLY,
  SERVICE_AREA_REGIONS_ONLY,
} from "@/lib/serviceAreaCities";
import type { CityCoveragePoint } from "@/components/CoverageMap";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: "Southern California Mobile Tesla Service Area and Fees",
  description: "Check mobile Tesla service coverage and travel fees within 100 miles of the Eastvale service-area center. Exact fees are confirmed before dispatch.",
  path: "/coverage",
});

export default async function CoveragePage() {
  const settings = await fetchSiteSettings();

  const findRing = (distanceMiles: number) =>
    settings.serviceRings.find(({ maxMiles }) => distanceMiles <= maxMiles) ?? null;

  const citySlugByName = new Map(
    SERVICE_AREA_CITIES_ONLY.map(({ name, slug }) => [name.toLowerCase(), slug])
  );

  const [citiesWithDistance, regionsWithDistance, featuredCitiesWithDistance] =
    await Promise.all([
      getBatchTravelDistances(SERVICE_AREA_CITIES),
      getBatchTravelDistances(SERVICE_AREA_REGIONS_ONLY),
      getBatchTravelDistances(SERVICE_AREA_CITIES_ONLY),
    ]);

  const cityPoints: CityCoveragePoint[] = citiesWithDistance.map((city) => ({
    name: city.name,
    lat: city.lat,
    lng: city.lng,
    miles: city.miles,
    source: city.source,
    ring: findRing(city.miles),
    slug: citySlugByName.get(city.name.toLowerCase()),
  }));

  const usingDrivingDistance = cityPoints.some((p) => p.source === "driving");

  const faq = [
    {
      q: "How is my service-area fee calculated?",
      a: `Fees are based on driving distance from our service-area center at ${SERVICE_AREA_CENTER.address}. We confirm the exact service address and fee before dispatch.`,
    },
    {
      q: "Is there a fee within 20 miles?",
      a: "No. Appointments within 20 driving miles of the service-area center have no service-area fee.",
    },
    {
      q: "Can I come to you instead of paying a service-area fee?",
      a: `Yes. If you'd rather drive to us, you can meet Ray at ${SERVICE_AREA_CENTER.address} by appointment and the service-area fee doesn't apply. There's no walk-in counter — it's by appointment only — so call or text to arrange a time.`,
    },
    {
      q: "Is the Eastvale address a walk-in shop?",
      a: "No. There's no waiting room and no walk-in service. It's the reference point used to calculate mobile-service fees, and a place to meet by appointment if you'd prefer to come to us. Otherwise Ray travels to you.",
    },
    {
      q: "What is the Extended Service Hours fee?",
      a: `Appointments scheduled outside our normal ${settings.hoursWeekdayCompact} service window (and on weekends) include a flat $${settings.extendedHoursFee} Extended Service Hours fee.`,
    },
    {
      q: "What if I am more than 100 miles away?",
      a: "Call or text Ray. Locations beyond 100 driving miles are outside the regular coverage area, but availability may vary depending on the repair and schedule.",
    },
    {
      q: "My car cannot be driven—can you still come?",
      a: "Yes. Call directly so Ray can triage the situation and confirm the service location, timing, and fee before dispatch.",
    },
  ];

  return (
    <>
      <JsonLd data={faqSchema(faq)} />
      <Nav />
      <main id="main-content">
        <CoverageInteractive
          serviceRings={settings.serviceRings}
          cityPoints={cityPoints}
          usingDrivingDistance={usingDrivingDistance}
          phoneDisplay={settings.phoneDisplay}
          phoneHref={settings.phoneHref}
        />

        <section className="py-16 px-5 bg-brand-surface border-b border-brand-border">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-5">
            <div className="bg-brand-canvas rounded-card border border-brand-border p-6">
              <span className="section-label">Standard Hours</span>
              <p className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-2">
                {settings.hoursWeekdayCompact}
              </p>
              <p className="font-body text-brand-muted text-sm leading-relaxed">
                Regular appointments scheduled within this service window do not have an extended-hours fee.
              </p>
            </div>

            <div className="bg-brand-ink rounded-card border border-brand-ink p-6">
              <span className="font-body text-brand-amber text-xs font-semibold uppercase tracking-widest block mb-2">
                Extended Service Hours
              </span>
              <p className="font-display font-semibold text-white text-3xl tracking-wide mb-2">
                ${settings.extendedHoursFee} flat fee
              </p>
              <p className="font-body text-white/70 text-sm leading-relaxed">
                Applies to appointments scheduled outside {settings.hoursWeekdayCompact} (and weekends). This is separate from any service-area fee.
              </p>
            </div>
          </div>
        </section>

        <section className="py-16 px-5 bg-brand-canvas border-b border-brand-border">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">Common Questions</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-8">Coverage FAQ</h2>
            <div className="border border-brand-border rounded-card overflow-hidden">
              {faq.map(({ q, a }, index) => (
                <div key={q} className={`bg-brand-canvas p-5 ${index < faq.length - 1 ? "border-b border-brand-border" : ""}`}>
                  <h3 className="font-display font-semibold text-brand-dark text-base tracking-wide mb-2">{q}</h3>
                  <p className="font-body text-brand-muted text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Come-to-us option — the fee-avoidance path. */}
        <section id="come-to-us" className="py-14 px-5 bg-brand-canvas scroll-mt-20">
          <div className="max-w-4xl mx-auto">
            <div className="border-2 border-brand-green rounded-card p-6 sm:p-8 bg-brand-green-lt">
              <span className="section-label text-brand-green-ink">Another option</span>
              <h2 className="font-display font-semibold text-brand-dark text-2xl sm:text-3xl tracking-wide mb-3">
                Farther out? You can come to us instead.
              </h2>
              <p className="font-body text-brand-dark text-base leading-relaxed mb-4 max-w-2xl">
                The service-area fee pays for drive time. If you&apos;d rather keep
                that money, you can meet Ray at {SERVICE_AREA_CENTER.address} by
                appointment and the fee doesn&apos;t apply — whether you&apos;re
                20 miles out or 90.
              </p>
              <p className="font-body text-brand-green-ink text-sm leading-relaxed mb-5 max-w-2xl">
                By appointment only. There&apos;s no waiting room and no walk-in
                counter — call or text to arrange a time that works.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={settings.phoneHref}
                  className="bg-brand-action text-white font-body font-semibold text-sm px-6 py-3 rounded-lg hover:bg-brand-green-dk transition-colors"
                >
                  Call to arrange a visit
                </a>
                <Link
                  href="/contact"
                  className="font-body font-semibold text-sm px-6 py-3 rounded-lg border border-brand-green text-brand-green hover:bg-brand-canvas transition-colors"
                >
                  Send a request
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Regional hub & city pages — internal links so none are orphaned. */}
        <section className="py-14 px-5 bg-brand-canvas">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">By region</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-3">
              Southern California regions we serve
            </h2>
            <p className="font-body text-brand-muted text-base leading-relaxed mb-6 max-w-2xl">
              Regional guides covering freeway corridors, typical distance bands, and common Tesla service calls.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mb-12">
              {regionsWithDistance.map(({ slug, name, county, miles, scheduledDaysNote }) => {
                const ring = findRing(miles);
                const displayName = name.charAt(0).toUpperCase() + name.slice(1);
                return (
                  <Link
                    key={slug}
                    href={`/service-area/${slug}`}
                    className="border border-brand-border rounded-card p-4 hover:border-brand-green transition-colors group"
                  >
                    <p className="font-display font-semibold text-brand-dark text-lg tracking-wide group-hover:text-brand-green transition-colors">
                      {displayName}
                    </p>
                    <p className="font-body text-brand-muted text-xs mt-0.5">{county}</p>
                    <p className="font-body text-brand-green text-xs font-semibold mt-2">
                      {scheduledDaysNote
                        ? scheduledDaysNote
                        : ring?.fee === 0
                          ? "Core area — $0 fee within 20 driving mi"
                          : ring
                            ? `Typical band from $${ring.fee}`
                            : "Call to confirm"}
                    </p>
                  </Link>
                );
              })}
            </div>

            <span className="section-label">By city</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-3">
              Cities we cover most
            </h2>
            <p className="font-body text-brand-muted text-base leading-relaxed mb-6 max-w-2xl">
              Distance, fee, and the jobs we see most often in each city.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {featuredCitiesWithDistance.map(({ slug, name, county, miles }) => {
                const ring = findRing(miles);
                return (
                  <Link
                    key={slug}
                    href={`/service-area/${slug}`}
                    className="border border-brand-border rounded-card p-4 hover:border-brand-green transition-colors group"
                  >
                    <p className="font-display font-semibold text-brand-dark text-lg tracking-wide group-hover:text-brand-green transition-colors">
                      {name}
                    </p>
                    <p className="font-body text-brand-muted text-xs mt-0.5">{county}</p>
                    <p className="font-body text-brand-green text-xs font-semibold mt-2">
                      {ring?.fee === 0
                        ? "No service-area fee"
                        : ring
                          ? `$${ring.fee} service-area fee`
                          : "Call to confirm"}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <CTABar />
      </main>
      <Footer />
    </>
  );
}
