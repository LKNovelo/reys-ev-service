import Image  from "next/image";
import Link   from "next/link";
import Nav    from "@/components/Nav";
import Footer from "@/components/Footer";
import { CTABar } from "@/components/CTABlocks";
import { sanityFetch } from "@/lib/sanity";
import type { Metadata } from "next";
import { BUSINESS, pageMeta } from "@/lib/siteConfig";
import JsonLd, { servicesSchema } from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "Mobile Tesla Diagnostics and Repair Services",
  description: "Compare prices for mobile Tesla diagnostics, inspections, low-voltage battery service, charging-system diagnosis, and selected repairs.",
  path: "/services",
});

interface Service {
  _id: string;
  title: string;
  shortDesc: string;
  price: number;
  priceSuffix: string;
  featured: boolean;
  category?: string;
  tag?: string;
  includedItems?: string[];
  footerNote?: string;
  slug: { current: string };
}

const SERVICES_QUERY = `*[_type == "service"] | order(order asc) {
  _id, title, shortDesc, price, priceSuffix, featured, category, tag, includedItems, footerNote, slug
}`;

// Legacy fallback bullet lists keyed by title until all Sanity service docs have `includedItems` backfilled.
const legacyIncludes: Record<string, string[]> = {
  "EV Diagnostics": ["Relevant alerts and diagnostic data reviewed", "Current battery SOH estimate when supported", "Written findings and next steps", "Repair recommendation without an obligation to proceed"],
  "Remote Diagnostics": ["Owner-authorized Toolbox 3 review", "Initial scope and parts planning", "Written pre-visit summary", "Credited toward an eligible on-site repair"],
  "High Voltage Diagnostics": ["Charging and onboard-charger diagnosis", "Charge-port and latch inspection", "Available high-voltage battery data", "DC-to-DC system testing when indicated"],
  "Pre-Purchase Inspection": ["Available Toolbox and Service Mode information", "Visible safety and condition checks", "Available battery-health information", "Written purchase report"],
  "Basic Warranty Inspection": ["Inspection before 4 years or 50,000 miles", "Possible defects documented for Tesla to evaluate", "Maintenance and wear items separated", "Written findings"],
  "Battery & Drivetrain Warranty Inspection": ["Current SOH estimate when supported", "Full Battery Health Test when booked", "Drive-unit and powertrain review", "Written result identifying the method used"],
  "12V/16V LV Battery Replacement": ["Low-voltage system test and replacement", "Same-day service may be available", "Low-voltage wiring diagnosis", "Correct battery confirmed by vehicle"],
  "HVAC Tune-Up": ["Cooling-performance test", "Blower and cabin-airflow check", "Leak and refrigerant-charge diagnosis", "Certified top-off or recharge when indicated"],
};

// Section subtitles keyed by the category (or legacy tag) used as the group name.
const groupSubtitles: Record<string, string> = {
  "Diagnostics": "Find the problem",
  "Inspections": "Know before a deadline",
  "Service & Repair": "Fix it and maintain it",
};

const warrantyNotes = [
  { miles: "Basic Vehicle Limited Warranty", note: "Tesla currently lists four years or 50,000 miles for new U.S. vehicles. Tesla decides whether a fault is covered under the warranty issued with the vehicle." },
  { miles: "Battery and drive-unit warranty", note: "Time, mileage, and capacity terms vary by model and configuration. Check the vehicle's warranty document before booking paid work." },
  { miles: "Independent service", note: "Independent service does not automatically void a U.S. warranty, but damage caused by an outside repair, part, or modification may be excluded. Warranty repairs are handled through Tesla." },
];

export default async function ServicesPage() {
  const services = await sanityFetch<Service[]>(SERVICES_QUERY, {}, []);

  // Group services by category (falling back to legacy `tag`), preserving order.
  const groups: { category: string; items: Service[] }[] = [];
  for (const s of services) {
    const key = s.category || s.tag || "Services";
    let group = groups.find((g) => g.category === key);
    if (!group) {
      group = { category: key, items: [] };
      groups.push(group);
    }
    group.items.push(s);
  }

  return (
    <>
      <JsonLd data={servicesSchema(services)} />
      <Nav />
      <main id="main-content">
        {/* Page hero */}
        <div className="bg-brand-surface border-b border-brand-border px-5 py-14">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">Services and Starting Prices</span>
            <h1 className="font-display font-semibold text-brand-dark text-4xl sm:text-5xl tracking-wide mb-4">
              Mobile Tesla Diagnostics, Inspections, and Selected Repairs
            </h1>
            <p className="font-body text-brand-muted text-lg leading-relaxed max-w-2xl mb-3">
              Mobile diagnostics, inspections, and selected repairs at homes, offices,
              and safe roadside locations. Scope, price, and travel fees are confirmed before dispatch.
            </p>
            <p className="font-body text-sm text-brand-dark font-medium mb-6">
              Vehicles serviced: Tesla Model S, 3, X, Y, Cybertruck, and other EV makes.
            </p>
            <div className="flex flex-wrap gap-2">
              {["Qualified independent repairer", "Tesla Toolbox 3 access", "EPA Section 609 certified", "Veteran-owned"].map((t) => (
                <span key={t} className="font-body text-xs font-semibold bg-brand-canvas border border-brand-border text-brand-muted px-3 py-1.5 rounded-full">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Service cards */}
        <section className="py-16 px-5 bg-brand-canvas">
          <div className="max-w-5xl mx-auto">
            <span className="section-label">Core Services</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-4">
              Services and Prices
            </h2>

            {/* Mobile convenience & travel-fee awareness note */}
            <div className="bg-brand-surface border border-brand-border rounded-card px-5 py-4 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-body text-brand-dark text-sm leading-relaxed">
                <strong className="font-semibold">Mobile service that comes to you</strong> — home, office, or safe roadside across Southern California at reasonable travel rates (free within 20 miles of Eastvale, or meet Ray in Eastvale by appointment to skip the travel fee).
              </p>
              <Link
                href="/coverage"
                className="font-body font-semibold text-sm text-brand-green hover:underline shrink-0 whitespace-nowrap"
              >
                Check your address →
              </Link>
            </div>

            {groups.length === 0 ? (
              <div className="rounded-card border border-brand-border bg-brand-surface p-6 text-center">
                <p className="font-body text-brand-dark text-base mb-3">
                  Our live service menu is temporarily unavailable. Call or text Ray directly for current pricing and availability.
                </p>
                <a
                  href={BUSINESS.phoneHref}
                  className="font-body inline-flex items-center justify-center bg-brand-action text-white font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-brand-green-dk transition-colors"
                >
                  Call {BUSINESS.phoneDisplay}
                </a>
              </div>
            ) : (
              groups.map(({ category, items }) => (
              <div key={category} className="mb-12 last:mb-0">
                <div className="flex items-baseline gap-3 mb-5">
                  <h3 className="font-display font-semibold text-brand-dark text-lg tracking-wide uppercase">
                    {category}
                  </h3>
                  {groupSubtitles[category] && (
                    <span className="font-body text-brand-muted text-sm">{groupSubtitles[category]}</span>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {items.map(({ _id, title, shortDesc, price, priceSuffix, featured, includedItems, footerNote, slug }) => {
                    const bullets = includedItems?.length ? includedItems : (legacyIncludes[title] ?? []);
                    return (
                    <div
                      id={slug?.current}
                      key={_id}
                      className={`rounded-card border flex flex-col p-5 scroll-mt-20 ${
                        featured ? "border-brand-green" : "border-brand-border"
                      }`}
                    >
                      {featured && (
                        <span className="font-body text-[10px] font-semibold bg-brand-action text-white px-2.5 py-1 rounded-full mb-3 self-start">
                          Most requested
                        </span>
                      )}
                      <h4 className="font-display font-semibold text-brand-dark text-xl tracking-wide mb-2">
                        {title}
                      </h4>
                      <p className="font-body text-brand-muted text-sm leading-relaxed mb-4 flex-1">
                        {shortDesc}
                      </p>
                      <ul className="flex flex-col gap-1.5 mb-4">
                        {bullets.map((item) => (
                          <li key={item} className="flex items-start gap-2 font-body text-xs text-brand-muted">
                            <span className="text-brand-green mt-0.5 shrink-0">✓</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                      <div className="pt-3 border-t border-brand-border flex items-center justify-between">
                        <div>
                          <span className="font-display font-semibold text-brand-green text-xl">${price}</span>
                          <span className="font-body text-brand-muted text-xs ml-1">{priceSuffix}</span>
                        </div>
                        {footerNote && (
                          <span className="font-body text-[10px] text-brand-blue bg-brand-blue-lt px-2 py-1 rounded-full">
                            {footerNote}
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/contact?service=${encodeURIComponent(title)}`}
                        className="font-body text-xs font-semibold text-brand-green hover:underline mt-3 inline-flex items-center gap-1 transition-colors"
                      >
                        Book this service →
                      </Link>
                    </div>
                    );
                  })}
                </div>
              </div>
              ))
            )}
          </div>
        </section>

        {/* From the field — real diagnostic & repair photography */}
        <section className="py-16 px-5 bg-brand-canvas border-t border-brand-border">
          <div className="max-w-5xl mx-auto">
            <span className="section-label">From the Field</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-3">
              Real Diagnostics &amp; Verified Results
            </h2>
            <p className="font-body text-brand-muted text-base leading-relaxed max-w-2xl mb-10">
              Every diagnostic appointment uses live Service Mode Plus and Toolbox 3 data to confirm the fault before quoting parts — and verify the fix before handoff.
            </p>

            {/* Verified Battery Calibration & Range Estimate */}
            <div className="bg-brand-surface border border-brand-border rounded-card p-5 sm:p-6 mb-8">
              <div className="grid md:grid-cols-[1.1fr_1fr] gap-6 items-center">
                <div>
                  <span className="section-label">From Service Mode Plus · Battery Calibration</span>
                  <h3 className="font-display font-semibold text-brand-dark text-xl tracking-wide mb-2">
                    Successful Battery Calibration &amp; Verified Range Estimate
                  </h3>
                  <p className="font-body text-brand-muted text-sm leading-relaxed mb-3">
                    When a battery management system drifts out of calibration, the vehicle can display a lower, more conservative range estimate than the pack&apos;s actual usable capacity.
                  </p>
                  <p className="font-body text-brand-muted text-sm leading-relaxed">
                    Completing a proper battery calibration and health verification confirms balanced green cell modules across the pack and restores an accurate range estimate — so you know whether a drop in displayed miles is a calibration issue or real degradation.
                  </p>
                </div>
                <figure className="bg-brand-canvas border border-brand-border rounded-card overflow-hidden">
                  <Image
                    src="/images/tesla-battery-health-after.webp"
                    alt="Tesla Service Mode Plus screen showing all green high-voltage battery modules after successful battery calibration"
                    width={1400}
                    height={1050}
                    sizes="(max-width: 768px) 100vw, 480px"
                    className="w-full h-56 sm:h-64 object-cover"
                  />
                  <figcaption className="px-4 py-3 font-body text-xs text-brand-dark border-t border-brand-border">
                    <span className="font-semibold text-brand-green uppercase tracking-wider mr-2">Verified</span>
                    All pack modules green after battery calibration, restoring an accurate range estimate
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Additional diagnostic & HV work photos */}
            <div className="grid sm:grid-cols-3 gap-5">
              <figure className="bg-brand-canvas border border-brand-border rounded-card overflow-hidden flex flex-col">
                <Image
                  src="/images/tesla-service-mode-bms-overview.webp"
                  alt="Tesla Service Mode charging and BMS overview showing green High Voltage Interlock Loop, pack contactors, and charge port status"
                  width={1400}
                  height={1050}
                  sizes="(max-width: 640px) 100vw, 320px"
                  className="w-full h-48 object-cover"
                />
                <figcaption className="p-4 font-body text-xs text-brand-muted leading-relaxed">
                  <strong className="text-brand-dark block mb-1">Charging &amp; BMS Verification</strong>
                  Live HVIL, pack contactor, and charge-port telemetry checked in Service Mode.
                </figcaption>
              </figure>
              <figure className="bg-brand-canvas border border-brand-border rounded-card overflow-hidden flex flex-col">
                <Image
                  src="/images/tesla-hvac-routine-passed.webp"
                  alt="Tesla Service Mode HVAC System Performance Test displaying Routine Passed with a green checkmark"
                  width={1400}
                  height={1050}
                  sizes="(max-width: 640px) 100vw, 320px"
                  className="w-full h-48 object-cover"
                />
                <figcaption className="p-4 font-body text-xs text-brand-muted leading-relaxed">
                  <strong className="text-brand-dark block mb-1">HVAC Performance Test</strong>
                  Post-service thermal routine verification after certified refrigerant work.
                </figcaption>
              </figure>
              <figure className="bg-brand-canvas border border-brand-border rounded-card overflow-hidden flex flex-col">
                <Image
                  src="/images/ray-high-voltage-wiring.webp"
                  alt="Ray Novelo servicing orange high-voltage wiring and connections in the rear trunk area of an electric vehicle"
                  width={960}
                  height={1280}
                  sizes="(max-width: 640px) 100vw, 320px"
                  className="w-full h-48 object-cover object-top"
                />
                <figcaption className="p-4 font-body text-xs text-brand-muted leading-relaxed">
                  <strong className="text-brand-dark block mb-1">High-Voltage System Service</strong>
                  Hands-on inspection of orange HV harnesses, interlocks, and power electronics.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 px-5 bg-brand-surface border-t border-brand-border">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">The Process</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-10">
              How an Appointment Works
            </h2>
            <div className="grid sm:grid-cols-3 gap-8">
              {[
                { n: "1", title: "Call, Text, or Send the Form", body: "Share the model, year, location, symptoms, and exact alert text. Ray confirms whether remote review or an on-site visit is the right first step.", tag: "Direct response from Ray" },
                { n: "2", title: "Approve the Scope", body: "You receive the appointment window, service price, and travel fee before dispatch. Parts are quoted before ordering.", tag: "Price confirmed first" },
                { n: "3", title: "Get Written Findings", body: "Ray performs the agreed service and documents the result. Additional work is quoted before you authorize it.", tag: "Clear next steps" },
              ].map(({ n, title, body, tag }) => (
                <div key={n} className="flex flex-col gap-3">
                  <div className="w-11 h-11 rounded-full border-2 border-brand-green flex items-center justify-center font-display font-semibold text-brand-green text-xl">
                    {n}
                  </div>
                  <h3 className="font-display font-semibold text-brand-dark text-xl tracking-wide">{title}</h3>
                  <p className="font-body text-brand-muted text-sm leading-relaxed flex-1">{body}</p>
                  <span className="font-body text-xs font-semibold text-brand-blue">{tag}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Warranty note */}
        <section className="py-16 px-5 bg-brand-canvas border-t border-brand-border">
          <div className="max-w-4xl mx-auto">
            <span className="section-label">Before You Book</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-3">
              Check the Vehicle Warranty First
            </h2>
            <p className="font-body text-brand-muted text-base mb-8 max-w-2xl">
              Possible warranty items should be evaluated under the document issued with the vehicle. Ray will recommend checking Tesla coverage before independent paid work when appropriate.
            </p>
            <div className="flex flex-col gap-3 max-w-2xl">
              {warrantyNotes.map(({ miles, note }) => (
                <div key={miles} className="flex gap-4 bg-brand-surface rounded-lg border border-brand-border p-4">
                  <span className="text-brand-amber text-lg shrink-0 mt-0.5">◈</span>
                  <div>
                    <p className="font-body font-semibold text-brand-dark text-sm mb-1">{miles}</p>
                    <p className="font-body text-brand-muted text-sm leading-relaxed">{note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <CTABar />
      </main>
      <Footer />
    </>
  );
}
