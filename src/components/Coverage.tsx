import Link from "next/link";
import { fetchSiteSettings } from "@/lib/siteSettings";
import ZipChecker from "./ZipChecker";

export default async function Coverage() {
  const settings = await fetchSiteSettings();

  return (
    <section className="py-16 px-5 bg-brand-surface border-t border-brand-border">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 mb-8">
          <div>
            <span className="section-label">Where We Go</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide">
              Mobile Coverage up to 100 Miles
            </h2>
            <p className="font-body text-brand-muted text-base mt-2 max-w-2xl leading-relaxed">
              Ray&apos;s EV Service is based in Eastvale. Enter your street address or ZIP code
              below to check your distance band and estimated travel fee before you call.
            </p>
          </div>
          <Link href="/coverage" className="font-body font-semibold text-sm text-brand-blue hover:underline shrink-0">
            View coverage map →
          </Link>
        </div>

        <div className="bg-brand-canvas rounded-card border border-brand-border p-5 mb-6">
          <p className="font-body font-semibold text-brand-dark text-sm mb-1">
            Check your address or ZIP code
          </p>
          <p className="font-body text-brand-muted text-xs mb-3 leading-relaxed">
            Entering a street address gives the most accurate driving-distance estimate if you&apos;re near the edge of a ZIP code.
          </p>
          <ZipChecker
            serviceRings={settings.serviceRings}
            phoneDisplay={settings.phoneDisplay}
            phoneHref={settings.phoneHref}
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {settings.serviceRings.map((ring) => (
            <div key={ring.maxMiles} className="bg-brand-canvas rounded-card border border-brand-border p-4">
              <span className="w-3 h-3 rounded-full block mb-3" style={{ backgroundColor: ring.color }} />
              <p className="font-body text-brand-muted text-xs mb-1">{ring.range}</p>
              <p className="font-display font-semibold text-brand-dark text-2xl tracking-wide">
                ${ring.fee}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-brand-canvas rounded-card border border-brand-border p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <p className="font-body font-semibold text-brand-dark text-sm">
            Normal hours: {settings.hoursWeekdayCompact}
          </p>
          <span className="hidden sm:block text-brand-border">|</span>
          <p className="font-body text-brand-muted text-sm">
            Extended Service Hours outside that window: <strong className="text-brand-dark">${settings.extendedHoursFee} flat fee</strong>
          </p>
          <a href={settings.phoneHref} className="font-body font-semibold text-sm text-brand-green hover:underline sm:ml-auto shrink-0">
            Call {settings.phoneDisplay}
          </a>
        </div>
      </div>
    </section>
  );
}
