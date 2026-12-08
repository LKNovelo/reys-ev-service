import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { CTABar } from "@/components/CTABlocks";
import CoverageMap from "@/components/CoverageMap";
import ZipChecker from "@/components/ZipChecker";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/siteConfig";
import { fetchSiteSettings } from "@/lib/siteSettings";
import JsonLd, { faqSchema } from "@/components/JsonLd";
import Link from "next/link";
import {
  SERVICE_AREA_CENTER,
  distanceFromServiceCenter,
} from "@/lib/serviceArea";
import {
  SERVICE_AREA_CITIES_ONLY,
  SERVICE_AREA_REGIONS_ONLY,
} from "@/lib/serviceAreaCities";

export const metadata: Metadata = pageMeta({
  title: "Southern California Mobile Tesla Service Area and Fees",
  description: "Check mobile Tesla service coverage and travel fees within 100 miles of the Eastvale service-area center. Exact fees are confirmed before dispatch.",
  path: "/coverage",
});

export default async function CoveragePage() {
  const settings = await fetchSiteSettings();

  const findRing = (distanceMiles: number) =>
    settings.serviceRings.find(({ maxMiles }) => distanceMiles <= maxMiles) ?? null;

  const faq = [
    {
      q: "How is my service-area fee calculated?",
      a: `Fees are based on straight-line distance from our service-area center at ${SERVICE_AREA_CENTER.address}. We confirm the exact service address and fee before dispatch.`,
    },
    {
      q: "Is there a fee within 20 miles?",
      a: "No. Appointments within 20 miles of the service-area center have no service-area fee.",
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
      a: "Call or text Ray. Locations beyond 100 miles are outside the regular coverage area, but availability may vary depending on the repair and schedule.",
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
        <section className="bg-brand-surface border-b border-brand-border px-5 py-14">
          <div className="max-w-5xl mx-auto">
            <span className="section-label">Mobile Service Area</span>
            <h1 className="font-display font-semibold text-brand-dark text-4xl sm:text-5xl tracking-wide mb-4 max-w-3xl">
              Check Your Mobile-Service Travel Fee
            </h1>
            <p className="font-body text-brand-muted text-lg leading-relaxed max-w-2xl mb-3">
              Ray&apos;s EV Service is based in Eastvale. Travel fees are calculated in 20-mile
              straight-line bands from the Eastvale service-area center. Enter your ZIP code
              for an estimate; the exact appointment address determines the final fee.
            </p>
            <p className="font-body text-brand-dark text-sm font-semibold mb-8">
              Service-area center: {SERVICE_AREA_CENTER.address}
            </p>
            <ZipChecker />
          </div>
        </section>

        <section className="grid lg:grid-cols-[minmax(0,1fr)_340px] border-b border-brand-border bg-white">
          <div className="lg:border-r border-brand-border">
            <CoverageMap />
          </div>

          <div className="p-5 sm:p-7">
            <span className="section-label">Distance Fees</span>
            <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-2">
              Five Simple Coverage Bands
            </h2>
            <p className="font-body text-brand-muted text-sm leading-relaxed mb-5">
              The applicable fee is added to the quoted service price and confirmed before dispatch.
            </p>

            <div className="border border-brand-border rounded-card overflow-hidden">
              {settings.serviceRings.map((ring) => (
                <div key={ring.maxMiles} className="flex items-center gap-3 p-4 border-b border-brand-border last:border-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: ring.color }}
                  />
                  <div className="min-w-0">
                    <p className="font-body font-semibold text-brand-dark text-sm">{ring.range}</p>
                    <p className="font-body text-brand-muted text-xs">{ring.label}</p>
                  </div>
                  <span className="font-display font-semibold text-brand-dark text-lg ml-auto">
                    ${ring.fee}
                  </span>
                </div>
              ))}
            </div>

            <p className="font-body text-brand-muted text-xs leading-relaxed mt-4">
              Rings show straight-line distance. Your ZIP result is an estimate; the exact appointment address determines the final fee.
            </p>
          </div>
        </section>

        <section className="py-16 px-5 bg-brand-surface border-b border-brand-border">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-5">
            <div className="bg-white rounded-card border border-brand-border p-6">
              <span className="section-label">Standard Hours</span>
              <p className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-2">
                {settings.hoursWeekdayCompact}
              </p>
              <p className="font-body text-brand-muted text-sm leading-relaxed">
                Regular appointments scheduled within this service window do not have an extended-hours fee.
              </p>
            </div>

            <div className="bg-brand-dark rounded-card border border-brand-dark p-6">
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

        <section className="py-16 px-5 bg-white border-b border-brand-border">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">Common Questions</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-8">Coverage FAQ</h2>
            <div className="border border-brand-border rounded-card overflow-hidden">
              {faq.map(({ q, a }, index) => (
                <div key={q} className={`bg-white p-5 ${index < faq.length - 1 ? "border-b border-brand-border" : ""}`}>
                  <h3 className="font-display font-semibold text-brand-dark text-base tracking-wide mb-2">{q}</h3>
                  <p className="font-body text-brand-muted text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Come-to-us option — the fee-avoidance path. */}
        <section className="py-14 px-5 bg-white">
          <div className="max-w-4xl mx-auto">
            <div className="border-2 border-brand-green rounded-card p-6 sm:p-8 bg-brand-green-lt">
              <span className="section-label text-[#374151]">Another option</span>
              <h2 className="font-display font-semibold text-brand-dark text-2xl sm:text-3xl tracking-wide mb-3">
                Farther out? You can come to us instead.
              </h2>
              <p className="font-body text-brand-dark text-base leading-relaxed mb-4 max-w-2xl">
                The service-area fee pays for drive time. If you&apos;d rather keep
                that money, you can meet Ray at {SERVICE_AREA_CENTER.address} by
                appointment and the fee doesn&apos;t apply — whether you&apos;re
                20 miles out or 90.
              </p>
              <p className="font-body text-[#374151] text-sm leading-relaxed mb-5 max-w-2xl">
                By appointment only. There&apos;s no waiting room and no walk-in
                counter — call or text to arrange a time that works.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={settings.phoneHref}
                  className="bg-brand-green text-white font-body font-semibold text-sm px-6 py-3 rounded-lg hover:bg-brand-green-dk transition-colors"
                >
                  Call to arrange a visit
                </a>
                <Link
                  href="/contact"
                  className="font-body font-semibold text-sm px-6 py-3 rounded-lg border border-brand-green text-brand-green hover:bg-white transition-colors"
                >
                  Send a request
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Regional hub & city pages — internal links so none are orphaned. */}
        <section className="py-14 px-5 bg-white">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">By region</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-3">
              Southern California regions we serve
            </h2>
            <p className="font-body text-brand-muted text-base leading-relaxed mb-6 max-w-2xl">
              Regional guides covering freeway corridors, typical distance bands, and common Tesla service calls.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mb-12">
              {SERVICE_AREA_REGIONS_ONLY.map(({ slug, name, county, lat, lng }) => {
                const ring = findRing(distanceFromServiceCenter(lat, lng));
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
                      {ring?.fee === 0 ? "Core area — $0 fee within 20 mi" : `Typical band from $${ring?.fee}`}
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
              {SERVICE_AREA_CITIES_ONLY.map(({ slug, name, county, lat, lng }) => {
                const ring = findRing(distanceFromServiceCenter(lat, lng));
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
                      {ring?.fee === 0 ? "No service-area fee" : `$${ring?.fee} service-area fee`}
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
