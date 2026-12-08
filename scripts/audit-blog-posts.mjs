#!/usr/bin/env node
/**
 * Read-only audit of live Sanity `blogPost` documents.
 * Flags any remaining unedited seeded placeholder claims or broken reference URLs.
 *
 * Usage:
 *   node scripts/audit-blog-posts.mjs
 *   (reads NEXT_PUBLIC_SANITY_PROJECT_ID / NEXT_PUBLIC_SANITY_DATASET from env or .env.local)
 */

import { createClient } from "@sanity/client";
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";

if (!PROJECT_ID) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID env var (or set it in .env.local).");
  process.exit(1);
}

const client = createClient({
  projectId: PROJECT_ID,
  dataset: DATASET,
  apiVersion: "2025-01-01",
  useCdn: false,
});

const CHECKS = [
  {
    id: "hv-154v",
    label: 'Seeded "154V" HV pack voltage claim',
    pattern: /\b154\s*v\b/i,
  },
  {
    id: "frunk-fuse-box",
    label: 'Seeded "fuse box under the frunk" claim (Model 3/Y use eFuses)',
    pattern: /fuse\s+box[^.\n]{0,40}frunk|frunk[^.\n]{0,40}fuse\s+box/i,
  },
  {
    id: "warranty-120k-150k",
    label: "HV battery warranty mileage (check 100k/120k/150k accuracy)",
    pattern: /120[,\s]?000[^.\n]{0,40}150[,\s]?000|120k\s*\/\s*150k/i,
  },
  {
    id: "soh-78-beyond-70",
    label: 'Seeded "78% ... beyond 70%" battery degradation phrasing',
    pattern: /78%[^.\n]{0,80}70%|beyond\s+70%/i,
  },
  {
    id: "mobile-tire-mount-align",
    label: "Unoffered mobile tire mounting / balancing / alignment claim",
    pattern: /mobile[^.\n]{0,50}(tire\s+mount|mount(?:ing)?\s+and\s+balanc|alignment)|tire\s+mount(?:ing)?|wheel\s+alignment/i,
  },
  {
    id: "tpms-no-batteries",
    label: 'Seeded "TPMS sensors have no batteries" claim',
    pattern: /tpms[^.\n]{0,60}no\s+batter|no\s+batter(?:y|ies)[^.\n]{0,60}tpms/i,
  },
  {
    id: "idle-fees-80",
    label: 'Seeded "idle fees at 80%" claim (Tesla idle fees apply after charging completes; congestion fees may apply at 80%+)',
    pattern: /idle\s+fee[^.\n]{0,60}80%|80%[^.\n]{0,60}idle\s+fee/i,
  },
  {
    id: "tsb-2021-006",
    label: 'Seeded "TSB 2021-006" reference',
    pattern: /TSB\s*2021-006/i,
  },
  {
    id: "broken-da4xx-url",
    label: "Broken support.tesla.com/en_US/article/da4xx URL",
    pattern: /support\.tesla\.com\/en_US\/article\/da4xx/i,
  },
];

function extractAllText(post) {
  const parts = [post.title || "", post.excerpt || ""];

  for (const block of post.body || []) {
    if (block._type === "block" && Array.isArray(block.children)) {
      parts.push(block.children.map((c) => c.text || "").join(""));
    } else if (block._type === "fieldNote" || block._type === "warningNote") {
      if (block.heading) parts.push(block.heading);
      if (block.body) parts.push(block.body);
    } else if (block._type === "serviceCTA") {
      if (block.heading) parts.push(block.heading);
      if (block.ctaText) parts.push(block.ctaText);
    } else if (block._type === "checklist" && Array.isArray(block.items)) {
      parts.push(block.items.join(" "));
    } else if (block._type === "faultCodeBlock" && Array.isArray(block.codes)) {
      parts.push(block.codes.map((c) => `${c.code || ""} ${c.desc || ""}`).join(" "));
    } else if (block._type === "specTable") {
      if (block.caption) parts.push(block.caption);
      if (block.footnote) parts.push(block.footnote);
      for (const row of block.rows || []) {
        parts.push(`${row.col1 || ""} ${row.col2 || ""}`);
      }
    }
  }

  for (const ref of post.references || []) {
    parts.push(`${ref.title || ""} ${ref.url || ""} ${ref.desc || ""}`);
  }

  return parts.join("\n");
}

async function run() {
  const posts = await client.fetch(
    `*[_type == "blogPost"] | order(publishedAt desc) {
      _id,
      _updatedAt,
      title,
      "slug": slug.current,
      excerpt,
      body,
      references[] { title, url, desc }
    }`
  );

  console.log(`Audited ${posts.length} published blogPost document(s) in ${PROJECT_ID}/${DATASET}.\n`);

  let totalFlags = 0;

  for (const post of posts) {
    const fullText = extractAllText(post);
    const hits = [];

    for (const check of CHECKS) {
      const match = fullText.match(check.pattern);
      if (match) {
        const idx = match.index ?? 0;
        const snippet = fullText
          .slice(Math.max(0, idx - 45), Math.min(fullText.length, idx + match[0].length + 45))
          .replace(/\s+/g, " ")
          .trim();
        hits.push({ ...check, snippet });
      }
    }

    if (hits.length > 0) {
      totalFlags += hits.length;
      console.log(`⚠️  ${post.title} (/blog/${post.slug}) [updated ${post._updatedAt?.slice(0, 10)}]`);
      for (const h of hits) {
        console.log(`   - [${h.id}] ${h.label}`);
        console.log(`     match: "...${h.snippet}..."`);
      }
      console.log("");
    } else {
      console.log(`✅  ${post.title} (/blog/${post.slug}) — 0 seeded-claim flags`);
    }
  }

  console.log(`\nSummary: ${totalFlags} flag(s) across ${posts.length} post(s).`);
}

run().catch((err) => {
  console.error("Audit failed:", err);
  process.exit(1);
});
