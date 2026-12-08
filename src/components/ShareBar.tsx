"use client";

import { useState } from "react";

interface ShareBarProps {
  title: string;
  url: string;
}

export default function ShareBar({ title, url }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const shareUrl = typeof window !== "undefined" ? window.location.href : url;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement("input");
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser context — fail silently
    }
  }

  const smsHref = `sms:?&body=${encodeURIComponent(`${title} — ${url}`)}`;

  return (
    <div className="border-t border-brand-border pt-5 mt-6 flex flex-wrap items-center gap-3">
      <span className="font-body text-sm text-brand-muted">Share this post:</span>
      <button
        type="button"
        onClick={handleCopy}
        className={`font-body text-xs border px-3.5 py-1.5 rounded-full transition-colors ${
          copied
            ? "border-brand-green bg-brand-green-lt text-brand-green font-semibold"
            : "border-brand-border text-brand-muted hover:border-brand-green hover:text-brand-green"
        }`}
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
      <a
        href={smsHref}
        className="font-body text-xs border border-brand-border text-brand-muted px-3.5 py-1.5 rounded-full hover:border-brand-green hover:text-brand-green transition-colors"
      >
        Text to a friend
      </a>
    </div>
  );
}
