import Link from "next/link";
import { sanityFetch } from "@/lib/sanity";
import { BUSINESS } from "@/lib/siteConfig";

interface Service {
  _id: string;
  title: string;
  shortDesc: string;
  price: number;
  priceSuffix: string;
  featured: boolean;
  category?: string;
  tag?: string;
  iconKey?: string;
  footerNote?: string;
  slug: { current: string };
}

const SERVICES_QUERY = `*[_type == "service"] | order(order asc) {
  _id, title, shortDesc, price, priceSuffix, featured, category, tag, iconKey, footerNote,
  slug
}`;

// Section subtitles keyed by the category (or legacy tag) used as the group name.
const groupSubtitles: Record<string, string> = {
  "Diagnostics": "Find the problem",
  "Inspections": "Know before a deadline",
  "Service & Repair": "Fix it and maintain it",
};

const defaultIcon = (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <circle cx="11" cy="11" r="9" stroke="rgb(var(--green))" strokeWidth="1.4" />
    <path d="M7 11l3 3 5-5" stroke="rgb(var(--green))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Icons keyed by the schema's `iconKey` field.
const iconsByKey: Record<string, React.ReactNode> = {
  "ev-diagnostics": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="9" stroke="rgb(var(--green))" strokeWidth="1.4" />
      <path d="M7 11l3 3 5-5" stroke="rgb(var(--green))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  "remote-diagnostics": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path d="M11 7v8M7 11h8" stroke="rgb(var(--blue))" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="11" cy="11" r="4" stroke="rgb(var(--blue))" strokeWidth="1.4" />
    </svg>
  ),
  "hv-diagnostics": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path d="M11 3L5 10h5l-1 8 8-10h-5z" stroke="var(--amber-ink)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  "pre-purchase": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="16" height="12" rx="2" stroke="rgb(var(--blue))" strokeWidth="1.4" />
      <path d="M7 10h8M7 13h5" stroke="rgb(var(--blue))" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  "basic-warranty": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path d="M11 3l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V5z" stroke="rgb(var(--blue))" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8.5 11l2 2 3.5-4" stroke="rgb(var(--blue))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  "battery-warranty": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="14" height="10" rx="2" stroke="rgb(var(--blue))" strokeWidth="1.4" />
      <path d="M7 7V5a4 4 0 018 0v2" stroke="rgb(var(--blue))" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  "lv-battery": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="9" stroke="rgb(var(--green))" strokeWidth="1.4" />
      <path d="M11 7v8M7 11h8" stroke="rgb(var(--green))" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  "hvac-tune-up": (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="2" stroke="var(--amber-ink)" strokeWidth="1.4" />
      <path d="M11 9V4M11 13v5M9 11H4M13 11h5" stroke="var(--amber-ink)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
};

// Legacy fallback map by title until all Sanity service docs have `iconKey` backfilled.
const legacyIconKeyByTitle: Record<string, string> = {
  "EV Diagnostics": "ev-diagnostics",
  "Remote Diagnostics": "remote-diagnostics",
  "High Voltage Diagnostics": "hv-diagnostics",
  "Pre-Purchase Inspection": "pre-purchase",
  "Basic Warranty Inspection": "basic-warranty",
  "Battery & Drivetrain Warranty Inspection": "battery-warranty",
  "12V/16V LV Battery Replacement": "lv-battery",
  "HVAC Tune-Up": "hvac-tune-up",
};

function resolveServiceIcon(iconKey: string | undefined, title: string): React.ReactNode {
  if (iconKey && iconsByKey[iconKey]) return iconsByKey[iconKey];
  const fallbackKey = legacyIconKeyByTitle[title];
  if (fallbackKey && iconsByKey[fallbackKey]) return iconsByKey[fallbackKey];
  return defaultIcon;
}

export default async function Services() {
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
    <section className="py-16 px-5 bg-brand-canvas">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <span className="section-label">Core Services</span>
          <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide">
            Popular Services
          </h2>
          <p className="font-body text-brand-muted text-base mt-2 max-w-xl">
            Mobile diagnostics, inspections, low-voltage battery service, and selected repairs at your location.
          </p>
        </div>

        {groups.length === 0 ? (
          <div className="rounded-card border border-brand-border bg-brand-surface p-6 text-center mb-8">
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
          <div key={category} className="mb-10">
            <div className="flex items-baseline gap-3 mb-4">
              <h3 className="font-display font-semibold text-brand-dark text-lg tracking-wide uppercase">
                {category}
              </h3>
              {groupSubtitles[category] && (
                <span className="font-body text-brand-muted text-sm">{groupSubtitles[category]}</span>
              )}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map(({ _id, title, shortDesc, price, priceSuffix, featured, iconKey, footerNote, slug }) => (
                <div
                  key={_id}
                  className={`rounded-card border flex flex-col p-5 transition-shadow hover:shadow-sm ${
                    featured ? "border-brand-green" : "border-brand-border"
                  }`}
                >
                  {featured && (
                    <span className="font-body text-[10px] font-semibold bg-brand-action text-white px-2.5 py-1 rounded-full mb-3 self-start tracking-wide">
                      Most Requested
                    </span>
                  )}
                  <div className="mb-3">{resolveServiceIcon(iconKey, title)}</div>
                  <h4 className="font-display font-semibold text-brand-dark text-lg tracking-wide mb-2">
                    {title}
                  </h4>
                  <p className="font-body text-brand-muted text-sm leading-relaxed flex-1 mb-4">
                    {shortDesc}
                  </p>
                  <div className="flex items-center justify-between pt-3 border-t border-brand-border">
                    <div>
                      <span className="font-body font-semibold text-brand-green text-sm">
                        ${price}
                      </span>
                      <span className="font-body text-brand-muted text-xs ml-1">{priceSuffix}</span>
                    </div>
                    {footerNote && (
                      <span className="font-body text-[10px] text-brand-blue bg-brand-blue-lt px-2 py-1 rounded-full">
                        {footerNote}
                      </span>
                    )}
                  </div>
                  <Link
                    href={slug?.current ? `/services#${slug.current}` : "/services"}
                    className="font-body text-xs font-semibold text-brand-green hover:underline mt-3 inline-flex items-center gap-1 transition-colors"
                  >
                    Details &amp; pricing →
                  </Link>
                </div>
              ))}
            </div>
          </div>
          ))
        )}

        <div className="mt-4 text-center">
          <Link
            href="/services"
            className="font-body inline-flex items-center gap-2 text-brand-green font-semibold text-sm border border-brand-green px-6 py-3 rounded-lg hover:bg-brand-green-lt transition-colors"
          >
            View All Services &amp; Pricing
          </Link>
        </div>
      </div>
    </section>
  );
}
