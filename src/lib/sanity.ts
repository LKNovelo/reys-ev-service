import { createClient } from "next-sanity";
import imageUrlBuilder from "@sanity/image-url";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || "";
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";

export const isSanityConfigured = Boolean(projectId);

export const config = {
  projectId,
  dataset,
  apiVersion: "2025-01-01",
  useCdn: process.env.NODE_ENV === "production",
};

export const client = isSanityConfigured ? createClient(config) : null;

// ── Image URL helper ──────────────────────────────────────────────────────────
const builder = client ? imageUrlBuilder(client) : null;

interface SafeImageUrlBuilder {
  width: (w: number) => SafeImageUrlBuilder;
  height: (h: number) => SafeImageUrlBuilder;
  fit: (mode: string) => SafeImageUrlBuilder;
  auto: (mode: string) => SafeImageUrlBuilder;
  url: () => string;
}

const unconfiguredImageBuilder: SafeImageUrlBuilder = {
  width: () => unconfiguredImageBuilder,
  height: () => unconfiguredImageBuilder,
  fit: () => unconfiguredImageBuilder,
  auto: () => unconfiguredImageBuilder,
  url: () => "",
};

export function urlFor(source: SanityImageSource) {
  if (!builder) return unconfiguredImageBuilder;
  return builder.image(source);
}

// ── Typed GROQ fetcher ────────────────────────────────────────────────────────
export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> = {},
  fallback?: T
): Promise<T> {
  if (!client) {
    if (fallback !== undefined) return fallback;
    return null as T;
  }

  try {
    return await client.fetch<T>(query, params, {
      // Revalidate every 60 s in production; always fresh in dev
      next: { revalidate: process.env.NODE_ENV === "production" ? 60 : 0 },
    });
  } catch (err) {
    console.warn("Sanity fetch failed:", err instanceof Error ? err.message : err);
    if (fallback !== undefined) return fallback;
    return null as T;
  }
}
