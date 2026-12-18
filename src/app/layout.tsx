import type { Metadata } from "next";
import { Oswald, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/siteConfig";
import { fetchSiteSettings } from "@/lib/siteSettings";
import JsonLd, { localBusinessSchema } from "@/components/JsonLd";
import { Analytics } from "@vercel/analytics/next";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const DEFAULT_TITLE = "Mobile Tesla Repair in Southern California | Ray's EV Service";
const DEFAULT_DESCRIPTION =
  "Mobile Tesla diagnostics and selected repairs at your home, office, or safe roadside location. " +
  "Qualified independent repairer serving Southern California from Eastvale.";

export const metadata: Metadata = {
  // Required for relative OG/canonical URLs to resolve correctly.
  metadataBase: new URL(SITE_URL),
  title: {
    // Page titles supply their own text; the brand is appended here only.
    // Pages must NOT repeat "Ray's EV Service" in their own title.
    template: "%s | Ray's EV Service",
    default: DEFAULT_TITLE,
  },
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    siteName: "Ray's EV Service",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

// Apply the saved palette before the browser paints the first page.
const themeScript = `(() => {
  if (location.pathname.startsWith("/studio")) return;
  const root = document.documentElement;
  let choice;
  try { choice = localStorage.getItem("theme"); } catch {}
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.dataset.preference = choice === "light" || choice === "dark" ? choice : "system";
  root.dataset.theme = root.dataset.preference === "system" ? system : choice;
})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await fetchSiteSettings();

  return (
    <html lang="en" suppressHydrationWarning className={`${oswald.variable} ${sourceSans.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-brand-action focus:px-4 focus:py-2.5 focus:font-body focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-amber focus:ring-offset-2 focus:ring-offset-brand-canvas"
        >
          Skip to main content
        </a>
        {/* Business identity — referenced by @id from the Service and
            BlogPosting schemas on individual pages, so it belongs on every
            page. Google accepts JSON-LD in the body, which is what Next
            recommends over hand-rolling a <head>. */}
        <JsonLd
          data={localBusinessSchema({
            phone: settings.phone,
            email: settings.email,
            weekdayOpens: settings.weekdayOpens,
            weekdayCloses: settings.weekdayCloses,
          })}
        />
        {children}
        {/* Pageview analytics. Cookieless, so no consent banner is required.
            Custom events (track()) need a Vercel Pro plan — on Hobby this
            records page views only. */}
        <Analytics />
      </body>
    </html>
  );
}
