#!/usr/bin/env node
/**
 * Idempotent migration to backfill `category`, `includedItems`, and `iconKey`
 * on existing Sanity `service` documents.
 *
 * Only sets fields that are missing or empty, so re-running will never overwrite
 * manual edits made in Sanity Studio.
 *
 * Usage:
 *   NEXT_PUBLIC_SANITY_PROJECT_ID=<id> SANITY_TOKEN=<write-token> node scripts/migrate-services.mjs
 *   NEXT_PUBLIC_SANITY_PROJECT_ID=<id> SANITY_TOKEN=<write-token> node scripts/migrate-services.mjs --dry-run
 *
 * Also reads NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET from `.env.local` if present.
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
const TOKEN = process.env.SANITY_TOKEN?.trim();
const DRY_RUN = process.argv.includes("--dry-run");

if (!PROJECT_ID) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID env var (or set it in .env.local).");
  process.exit(1);
}

if (!TOKEN && !DRY_RUN) {
  console.error("Missing SANITY_TOKEN env var (Editor / Write token from sanity.io/manage).");
  console.error("Pass --dry-run to preview changes without a write token.");
  process.exit(1);
}

const client = createClient({
  projectId: PROJECT_ID,
  dataset: DATASET,
  token: TOKEN || undefined,
  apiVersion: "2025-01-01",
  useCdn: false,
});

const DEFAULTS_BY_TITLE = {
  "EV Diagnostics": {
    category: "Diagnostics",
    iconKey: "ev-diagnostics",
    includedItems: [
      "Relevant alerts and diagnostic data reviewed",
      "Current battery SOH estimate when supported",
      "Written findings and next steps",
      "Repair recommendation without an obligation to proceed",
    ],
  },
  "Remote Diagnostics": {
    category: "Diagnostics",
    iconKey: "remote-diagnostics",
    includedItems: [
      "Owner-authorized Toolbox 3 review",
      "Initial scope and parts planning",
      "Written pre-visit summary",
      "Credited toward an eligible on-site repair",
    ],
  },
  "High Voltage Diagnostics": {
    category: "Diagnostics",
    iconKey: "hv-diagnostics",
    includedItems: [
      "Charging and onboard-charger diagnosis",
      "Charge-port and latch inspection",
      "Available high-voltage battery data",
      "DC-to-DC system testing when indicated",
    ],
  },
  "Pre-Purchase Inspection": {
    category: "Inspections",
    iconKey: "pre-purchase",
    includedItems: [
      "Available Toolbox and Service Mode information",
      "Visible safety and condition checks",
      "Available battery-health information",
      "Written purchase report",
    ],
  },
  "Basic Warranty Inspection": {
    category: "Inspections",
    iconKey: "basic-warranty",
    includedItems: [
      "Inspection before 4 years or 50,000 miles",
      "Possible defects documented for Tesla to evaluate",
      "Maintenance and wear items separated",
      "Written findings",
    ],
  },
  "Battery & Drivetrain Warranty Inspection": {
    category: "Inspections",
    iconKey: "battery-warranty",
    includedItems: [
      "Current SOH estimate when supported",
      "Full Battery Health Test when booked",
      "Drive-unit and powertrain review",
      "Written result identifying the method used",
    ],
  },
  "12V/16V LV Battery Replacement": {
    category: "Service & Repair",
    iconKey: "lv-battery",
    includedItems: [
      "Low-voltage system test and replacement",
      "Same-day service may be available",
      "Low-voltage wiring diagnosis",
      "Correct battery confirmed by vehicle",
    ],
  },
  "HVAC Tune-Up": {
    category: "Service & Repair",
    iconKey: "hvac-tune-up",
    includedItems: [
      "Cooling-performance test",
      "Blower and cabin-airflow check",
      "Leak and refrigerant-charge diagnosis",
      "Certified top-off or recharge when indicated",
    ],
  },
};

const VALID_CATEGORIES = new Set(["Diagnostics", "Inspections", "Service & Repair"]);

async function run() {
  const docs = await client.fetch(
    `*[_type == "service"] | order(order asc) {
      _id, title, tag, category, iconKey, includedItems
    }`
  );

  console.log(`Found ${docs.length} service document(s) in ${PROJECT_ID}/${DATASET}.${DRY_RUN ? " [DRY RUN]" : ""}`);

  let updated = 0;
  let skipped = 0;

  for (const doc of docs) {
    const defaults = DEFAULTS_BY_TITLE[doc.title];
    const patch = {};

    if (!doc.category) {
      const inferredCategory =
        defaults?.category ||
        (VALID_CATEGORIES.has(doc.tag) ? doc.tag : undefined);
      if (inferredCategory) patch.category = inferredCategory;
    }

    if (!doc.iconKey && defaults?.iconKey) {
      patch.iconKey = defaults.iconKey;
    }

    if ((!Array.isArray(doc.includedItems) || doc.includedItems.length === 0) && defaults?.includedItems) {
      patch.includedItems = defaults.includedItems;
    }

    const keys = Object.keys(patch);
    if (keys.length === 0) {
      console.log(`  - ${doc.title} (${doc._id}): already complete, skipping`);
      skipped++;
      continue;
    }

    console.log(`  - ${doc.title} (${doc._id}): setting ${keys.join(", ")}`);
    if (!DRY_RUN) {
      await client.patch(doc._id).set(patch).commit();
    }
    updated++;
  }

  console.log(`\nDone. ${updated} ${DRY_RUN ? "would be updated" : "updated"}, ${skipped} skipped.`);
}

run().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
