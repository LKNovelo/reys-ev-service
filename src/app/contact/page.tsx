import { Suspense } from "react";
import Nav    from "@/components/Nav";
import Footer from "@/components/Footer";
import ContactForm from "@/components/ContactForm";
import { sanityFetch } from "@/lib/sanity";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/siteConfig";
import { fetchSiteSettings } from "@/lib/siteSettings";
import JsonLd, { faqSchema } from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "Book Mobile Tesla Service",
  description: "Request mobile Tesla diagnostics or repair in Southern California. Send Ray your vehicle details, location, symptoms, and alert messages.",
  path: "/contact",
});

const faq = [
  { q: "Do I need a tow?", a: "Many diagnostics and selected repairs can be completed where the vehicle sits, provided the location is safe and the procedure is suitable for mobile work. Some conditions require transport or a controlled shop environment. Call with the symptoms before arranging a tow when the vehicle is safely parked." },
  { q: "What if the repair cannot be completed on the first visit?", a: "You will still receive the agreed diagnostic findings. If parts or another procedure are needed, Ray will explain and quote the next visit before work continues. When the repair scope was confirmed before the first dispatch, a required second dispatch does not carry an additional dispatch charge." },
  { q: "Will independent service void my Tesla warranty?", a: "Independent service does not automatically void a U.S. consumer warranty. Tesla can deny coverage for damage caused by an improper outside repair, modification, or part. Warranty repairs are performed through Tesla; Ray's report can document what was observed." },
  { q: "How do I pay?", a: "Card, cash, and Venmo are accepted on site. The diagnostic fee is due when service is performed. Parts and repair labor are quoted before authorization." },
];

const SERVICE_TITLES_QUERY = `*[_type == "service"] | order(order asc).title`;

export default async function ContactPage() {
  const [serviceTitles, settings] = await Promise.all([
    sanityFetch<string[]>(SERVICE_TITLES_QUERY, {}, []),
    fetchSiteSettings(),
  ]);

  return (
    <>
      <JsonLd data={faqSchema(faq)} />
      <Nav />
      <main id="main-content">
        {/* Hero */}
        <div className="bg-brand-green-dk px-5 py-14">
          <div className="max-w-4xl mx-auto">
            <span className="section-label text-white/80">Contact Ray</span>
            <h1 className="font-display font-semibold text-white text-4xl sm:text-5xl tracking-wide mb-4">
              Book a Visit or Ask About a Tesla Problem
            </h1>
            <p className="font-body text-white/85 text-lg leading-relaxed max-w-xl mb-6">
              Call, text, email, or use the form below. Ray typically responds within one to two business hours. If the vehicle is stranded or unsafe to drive, call instead of waiting for the form.
            </p>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <a href={settings.phoneHref} className="font-body font-semibold text-brand-amber text-base hover:underline">
                Call {settings.phoneDisplay}
              </a>
              <span className="text-white/60" aria-hidden="true">·</span>
              <a href={settings.smsHref} className="font-body font-semibold text-brand-amber text-base hover:underline">
                Text Ray
              </a>
              <span className="text-white/60" aria-hidden="true">·</span>
              <a href={settings.emailHref} className="font-body font-semibold text-white/85 text-base hover:text-white transition-colors">
                {settings.email}
              </a>
            </div>
          </div>
        </div>

        {/* Main layout */}
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_320px] gap-0 border-b border-brand-border">

          {/* Form */}
          <div className="px-5 py-12 lg:px-10 lg:border-r lg:border-brand-border">
            <span className="section-label">Request Form</span>
            <h2 className="font-display font-semibold text-brand-dark text-3xl tracking-wide mb-2">
              Tell Ray About the Vehicle
            </h2>
            <p className="font-body text-brand-muted text-sm mb-2 max-w-lg leading-relaxed">
              Plain language is fine. Include the model, year, exact location, when the problem started,
              and the full alert text when possible.
            </p>
            <p className="font-body text-xs text-brand-dark font-medium mb-8">
              Vehicles serviced: Tesla Model S, 3, X, Y, Cybertruck, and other EV makes.
            </p>

            <Suspense
              fallback={
                <div className="h-96 rounded-card bg-brand-surface border border-brand-border animate-pulse" />
              }
            >
              <ContactForm
                serviceTitles={serviceTitles}
                serviceRings={settings.serviceRings}
                phoneDisplay={settings.phoneDisplay}
                phoneHref={settings.phoneHref}
              />
            </Suspense>
          </div>

          {/* Info sidebar */}
          <div className="px-5 py-10 lg:px-7 flex flex-col gap-6 bg-brand-surface">

            {/* Direct contact */}
            <div className="bg-brand-canvas rounded-card border border-brand-border p-5">
              <h3 className="font-display font-semibold text-brand-dark text-lg tracking-wide mb-4">Reach Ray Directly</h3>
              {[
                {
                  label: "Call",
                  value: settings.phoneDisplay,
                  sub: "Ray answers — not a call center",
                  href: settings.phoneHref,
                  bg: "bg-brand-green-lt text-brand-green",
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path
                        d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h2.5a1.5 1.5 0 0 1 1.44 1.09l.72 2.52a1.5 1.5 0 0 1-.42 1.5l-1.3 1.3a11.4 11.4 0 0 0 3.95 3.95l1.3-1.3a1.5 1.5 0 0 1 1.5-.42l2.52.72A1.5 1.5 0 0 1 17.5 13.3v2.5a1.7 1.7 0 0 1-1.7 1.7h-.8C8.37 17.5 2.5 11.63 2.5 5v-.8Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ),
                },
                {
                  label: "Text fault codes",
                  value: settings.phoneDisplay,
                  sub: "Send a photo or alert text to pre-screen",
                  href: settings.smsHref,
                  bg: "bg-brand-amber-lt text-brand-amber-ink",
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path
                        d="M3.5 4.5h13a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H7.2L3.5 17.8V15H3.5A1.5 1.5 0 0 1 2 13.5V6a1.5 1.5 0 0 1 1.5-1.5Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path d="M6.5 9h7M6.5 11.8h4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  ),
                },
                {
                  label: "Email",
                  value: settings.email,
                  sub: "Good for non-urgent questions",
                  href: settings.emailHref,
                  bg: "bg-brand-blue-lt text-brand-blue",
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <rect x="2.5" y="4.5" width="15" height="11" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
                      <path d="M3.5 5.8 10 10.7l6.5-4.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ),
                },
              ].map(({ label, value, sub, href, bg, icon }) => (
                <a key={label} href={href} className="flex items-center gap-3 py-3 border-b border-brand-border last:border-0 hover:opacity-80 transition-opacity">
                  <div className={`w-9 h-9 rounded-lg ${bg} shrink-0 flex items-center justify-center`}>
                    {icon}
                  </div>
                  <div>
                    <p className="font-body text-xs text-brand-muted">{label}</p>
                    <p className="font-body font-semibold text-brand-dark text-sm">{value}</p>
                    <p className="font-body text-xs text-brand-muted">{sub}</p>
                  </div>
                </a>
              ))}
            </div>

            {/* Response time */}
            <div className="bg-brand-green-lt border border-brand-green border-opacity-40 rounded-card p-4">
              <h3 className="font-display font-semibold text-brand-green text-base tracking-wide mb-2">Response Time</h3>
              <p className="font-body text-sm leading-relaxed text-brand-green-ink">
                Ray typically responds within one to two business hours. For a stranded vehicle, call directly instead of waiting on a form.
              </p>
            </div>

            {/* Hours */}
            <div className="bg-brand-canvas rounded-card border border-brand-border p-5">
              <h3 className="font-display font-semibold text-brand-dark text-base tracking-wide mb-3">Availability</h3>
              {[
                { day: "Mon – Fri", time: settings.hoursWeekday },
                { day: "Saturday", time: settings.hoursWeekend },
                { day: "Sunday",   time: settings.hoursWeekend },
              ].map(({ day, time }) => (
                <div key={day} className="flex justify-between py-2 border-b border-brand-border last:border-0 text-sm">
                  <span className="font-body text-brand-muted">{day}</span>
                  <span className="font-body font-semibold text-brand-dark">{time}</span>
                </div>
              ))}
              <p className="font-body text-xs text-brand-muted mt-3 leading-relaxed">
                {settings.extendedHoursNote}
              </p>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="py-14 px-5 bg-brand-surface">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-6">Questions Before Booking</h2>
            <div className="border border-brand-border rounded-card overflow-hidden">
              {faq.map(({ q, a }, i) => (
                <div key={q} className={`bg-brand-canvas p-5 ${i < faq.length - 1 ? "border-b border-brand-border" : ""}`}>
                  <h3 className="font-display font-semibold text-brand-dark text-base tracking-wide mb-2">{q}</h3>
                  <p className="font-body text-brand-muted text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
