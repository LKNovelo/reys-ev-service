/**
 * Check a blog post before it is published. Changes nothing.
 *
 *   npm run check:post -- draft.md     a Markdown draft
 *   npm run check:post -- --live       every published post, read from Sanity
 *
 * A draft looks like this:
 *
 *   ---
 *   title: What a failing 12V battery looks like
 *   description: One sentence for search results.
 *   category: Battery
 *   keywords: 12V battery, Model 3, warning signs
 *   ---
 *   The first paragraph.
 *
 *   ## A main section
 *
 *   CTA: Book a battery test. The last paragraph starts with "CTA:".
 *
 * Write [RAY: question] where only Ray knows the answer.
 */
import fs from "node:fs";
import { createClient } from "@sanity/client";
import { checkPost, fromSanity, parseMarkdown, type SanityPost } from "../src/lib/blogRules";

function report(name: string, problems: ReturnType<typeof checkPost>) {
  const blocking = problems.filter(({ kind }) => kind !== "note");
  console.log(`${blocking.length ? "✗" : "✓"} ${name}`);
  for (const { kind, message } of problems) console.log(`   ${kind}: ${message}`);
  return blocking.length;
}

async function livePosts() {
  if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  if (!projectId) throw new Error("Set NEXT_PUBLIC_SANITY_PROJECT_ID, for example in .env.local.");
  const client = createClient({
    projectId,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
    apiVersion: "2025-01-01",
    useCdn: false,
  });
  return client.fetch<(SanityPost & { slug: string })[]>(`*[_type == "blogPost"] | order(publishedAt desc) {
    ..., "slug": slug.current, relatedPosts[]->{ title, "slug": slug.current }
  }`);
}

async function main() {
  const target = process.argv[2];
  if (!target) throw new Error("Name a draft, or use --live. See the top of scripts/check-blog-post.ts.");
  let count = 0;
  if (target === "--live") {
    for (const post of await livePosts()) count += report(`/blog/${post.slug}`, checkPost(fromSanity(post), { mode: "live" }));
  } else {
    count = report(target, checkPost(parseMarkdown(fs.readFileSync(target, "utf8"))));
  }
  process.exitCode = count ? 1 : 0;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 2;
});
