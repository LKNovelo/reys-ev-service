import Link from "next/link";
import Logo from "./Logo";
import { sanityFetch } from "@/lib/sanity";
import { BUSINESS } from "@/lib/siteConfig";
import { fetchSiteSettings, type ResolvedSiteSettings } from "@/lib/siteSettings";

interface FooterService {
  _id: string;
  title: string;
  slug?: { current?: string };
}

// Single source of truth: the same `service` documents the home and services
// pages render. Editing a service in the Studio updates the footer too.
const FOOTER_SERVICES_QUERY = `*[_type == "service"] | order(order asc) {
  _id, title, slug
}`;

// Used only if Sanity is unreachable at build time, so the footer never
// renders an empty column.
const fallbackServiceLinks = [
  { href: "/services", label: "EV Diagnostics"                  },
  { href: "/services", label: "Remote Diagnostics"              },
  { href: "/services", label: "Pre-Purchase Inspection"         },
  { href: "/services", label: "12V/16V LV Battery Replacement"  },
];

// "Ray's Gear" is omitted until the gear posts are written and the placeholder
// affiliate links are replaced. The /gear route stays live.
const resourceLinks = [
  { href: "/ev-guide",  label: "New Owners Guide" },
  { href: "/blog",      label: "Blog"             },
  { href: "/coverage",  label: "Coverage Map"     },
  { href: "/about",     label: "About Ray"        },
  { href: "/contact",   label: "Contact"          },
];

export default async function Footer() {
  let serviceLinks = fallbackServiceLinks;
  const [servicesResult, settings] = await Promise.all([
    sanityFetch<FooterService[]>(FOOTER_SERVICES_QUERY, {}, []),
    fetchSiteSettings(),
  ]);

  if (servicesResult?.length) {
    serviceLinks = servicesResult.map(({ title, slug }) => ({
      // Anchors match the id on each service card in /services.
      href: slug?.current ? `/services#${slug.current}` : "/services",
      label: title,
    }));
  }

  return renderFooter(serviceLinks, settings);
}

function renderFooter(
  serviceLinks: { href: string; label: string }[],
  settings: ResolvedSiteSettings
) {
  return (
    <footer className="bg-brand-dark text-white">
      <div className="max-w-6xl mx-auto px-5 pt-14 pb-8">

        {/* Top grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">

          {/* Brand col */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <Logo size={38} />
              <div className="leading-tight">
                <span className="font-body text-white font-semibold text-sm block">
                  Ray&apos;s EV Service
                </span>
                <span className="font-body text-white/70 text-[10px] block">
                  Mobile Tesla Service
                </span>
              </div>
            </Link>
            <p className="font-body text-white/75 text-sm leading-relaxed mb-4">
              Mobile Tesla diagnostics and selected repairs across Southern California. Based in Eastvale; travel fees are calculated from the Eastvale service-area center.
            </p>
            <div className="flex flex-col gap-1.5">
              <a href={settings.phoneHref} className="font-body text-white/70 hover:text-white text-sm transition-colors">
                {settings.phoneDisplay}
              </a>
              <a href={settings.emailHref} className="font-body text-white/70 hover:text-white text-sm transition-colors">
                {settings.email}
              </a>
            </div>
          </div>

          {/* Services col */}
          <div>
            <h3 className="font-display font-semibold text-white text-base tracking-wider mb-4 uppercase">
              Services
            </h3>
            <ul className="flex flex-col gap-2">
              {serviceLinks.map(({ href, label }) => (
                <li key={label}>
                  <Link href={href} className="font-body text-white/80 hover:text-white text-sm transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources col */}
          <div>
            <h3 className="font-display font-semibold text-white text-base tracking-wider mb-4 uppercase">
              Resources
            </h3>
            <ul className="flex flex-col gap-2">
              {resourceLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="font-body text-white/80 hover:text-white text-sm transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Hours + contact col */}
          <div>
            <h3 className="font-display font-semibold text-white text-base tracking-wider mb-4 uppercase">
              Availability
            </h3>
            <div className="flex flex-col gap-2 mb-6">
              {[
                { day: "Monday – Friday", time: settings.hoursWeekday },
                { day: "Saturday",        time: settings.hoursWeekend },
                { day: "Sunday",          time: settings.hoursWeekend },
              ].map(({ day, time }) => (
                <div key={day} className="flex justify-between gap-4 text-sm border-b border-white/10 pb-2">
                  <span className="font-body text-white/70">{day}</span>
                  <span className="font-body text-white/80 text-right">{time}</span>
                </div>
              ))}
            </div>
            <p className="font-body text-white/70 text-xs leading-relaxed mb-4">
              {settings.extendedHoursNote}
            </p>
            <a
              href={settings.phoneHref}
              className="font-body inline-flex w-full justify-center items-center bg-brand-amber text-brand-dark font-semibold text-sm px-5 py-2.5 rounded-lg hover:brightness-95 transition-all"
            >
              Call {settings.phoneDisplay}
            </a>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-body text-white/70 text-xs">
            &copy; {new Date().getFullYear()} {BUSINESS.name}. {BUSINESS.city}, {BUSINESS.region}. All rights reserved.
          </p>
          <p className="font-body text-white/60 text-xs">
            Tesla&reg; is a registered trademark of Tesla, Inc. Ray&apos;s EV Service is an independent service provider and is not affiliated with Tesla, Inc.
          </p>
        </div>
      </div>
    </footer>
  );
}
