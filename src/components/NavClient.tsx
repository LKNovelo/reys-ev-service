"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import ThemePicker from "./ThemePicker";
import { BUSINESS } from "@/lib/siteConfig";

// "Ray's Gear" is intentionally omitted until the gear posts are written and
// real affiliate links replace the placeholders (/gear returns 404 for now).
const links = [
  { href: "/services",   label: "Services"   },
  { href: "/coverage",   label: "Coverage"   },
  { href: "/ev-guide",   label: "EV Guide"   },
  { href: "/blog",       label: "Blog"       },
  { href: "/about",      label: "About"      },
  { href: "/contact",    label: "Contact"    },
];

interface NavClientProps {
  phoneDisplay?: string;
  phoneHref?: string;
}

export default function NavClient({
  phoneDisplay = BUSINESS.phoneDisplay,
  phoneHref = BUSINESS.phoneHref,
}: NavClientProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <header className="bg-brand-canvas border-b border-brand-border sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-5 flex items-center justify-between h-14">

        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <Logo size={38} priority />
          <div className="leading-tight">
            <span className="text-brand-dark font-semibold text-sm tracking-tight block font-body">
              Ray&rsquo;s EV Service
            </span>
            <span className="text-brand-muted text-[10px] tracking-wide hidden sm:block font-body">
              Mobile Tesla Service &middot; Southern California
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-3 lg:gap-6">
          {links.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`text-sm font-body transition-colors ${
                  active
                    ? "text-brand-green font-semibold"
                    : "text-brand-muted hover:text-brand-green"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 lg:gap-4">
          <ThemePicker />

          {/* Desktop phone CTA */}
          <a
            href={phoneHref}
            className="hidden md:inline-flex bg-brand-action text-white text-sm font-semibold font-body px-4 py-2 rounded-lg hover:bg-brand-green-dk transition-colors"
          >
            {phoneDisplay}
          </a>

          {/* Mobile call CTA + hamburger */}
          <a
            href={phoneHref}
            aria-label={`Call ${BUSINESS.name} at ${phoneDisplay}`}
            className="inline-flex md:hidden items-center gap-1.5 bg-brand-action text-white text-xs font-semibold font-body px-3 py-1.5 rounded-lg hover:bg-brand-green-dk transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h2.5a1.5 1.5 0 0 1 1.44 1.09l.72 2.52a1.5 1.5 0 0 1-.42 1.5l-1.3 1.3a11.4 11.4 0 0 0 3.95 3.95l1.3-1.3a1.5 1.5 0 0 1 1.5-.42l2.52.72A1.5 1.5 0 0 1 17.5 13.3v2.5a1.7 1.7 0 0 1-1.7 1.7h-.8C8.37 17.5 2.5 11.63 2.5 5v-.8Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Call
          </a>
          <button
            type="button"
            className="md:hidden text-brand-dark p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
              {open ? (
                <path d="M4 4L18 18M18 4L4 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              ) : (
                <>
                  <line x1="3" y1="6"  x2="19" y2="6"  stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  <line x1="3" y1="11" x2="19" y2="11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  <line x1="3" y1="16" x2="19" y2="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <nav id="mobile-nav" aria-label="Mobile navigation" className="md:hidden bg-brand-canvas border-t border-brand-border px-5 pb-4">
          {links.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`block py-3 text-sm font-body border-b border-brand-border last:border-0 ${
                  active
                    ? "text-brand-green font-semibold"
                    : "text-brand-muted hover:text-brand-green"
                }`}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            );
          })}
          <a
            href={phoneHref}
            className="mt-4 flex items-center justify-center bg-brand-action text-white text-sm font-semibold font-body px-4 py-3 rounded-lg"
          >
            Call {phoneDisplay}
          </a>
        </nav>
      )}
    </header>
  );
}
