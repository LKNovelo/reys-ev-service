/** Facts that used to live in README.md, images.md and code comments. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { MAX_SERVICE_MILES, SERVICE_AREA_CITIES, STATIC_ROUTES } from "../src/lib/siteConfig";
import { SERVICE_AREA_CENTER, SERVICE_RINGS, distanceFromServiceCenter, getServiceRing } from "../src/lib/serviceArea";
import { SERVICE_AREA_CITIES_CONTENT, type ServiceAreaCity } from "../src/lib/serviceAreaCities";

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
  .split("\n").filter((name) => name && fs.existsSync(name));
const read = (name: string) => fs.readFileSync(name, "utf8");

test("travel fees match the WhatsApp assistant", () => {
  assert.deepEqual(
    SERVICE_RINGS.map(({ maxMiles, fee }) => [maxMiles, fee]),
    [[20, 0], [40, 25], [60, 50], [80, 75], [100, 100]],
    "The assistant bills these fees too: REVS-shop-ai, rag-indexer/app/travel_calendar_service.py. Change both, then this test.");
  assert.equal(SERVICE_AREA_CENTER.address, "12571 Limonite Ave, Eastvale, CA 91752");
});

test("every advertised city is inside the service area", () => {
  const outside = SERVICE_AREA_CITIES.filter(({ lat, lng }) => distanceFromServiceCenter(lat, lng) > MAX_SERVICE_MILES);
  assert.deepEqual(outside.map(({ name }) => name), []);
});

test("fees written in city pages match the fee table", () => {
  for (const city of SERVICE_AREA_CITIES_CONTENT) {
    const text = JSON.stringify(city);
    for (const [, from, to, fee] of text.matchAll(/(\d+)–(\d+)[ -](?:driving[ -])?miles?\b[^.;"]{0,30}?\$(\d+)/g)) {
      const ring = getServiceRing(Number(to));
      assert.equal(ring?.fee, Number(fee), `${city.slug}: ${from}–${to} miles costs $${ring?.fee}, not $${fee}.`);
    }
  }
});

function phrases(city: ServiceAreaCity) {
  const words = [city.intro, city.route, city.localContext, ...city.commonJobs.map(({ detail }) => detail)]
    .join(" ").toLowerCase().replaceAll(city.name.toLowerCase(), "city").match(/[a-z0-9]+/g) ?? [];
  return new Set(words.slice(4).map((_, at) => words.slice(at, at + 5).join(" ")));
}

test("each city page says something of its own", () => {
  const cities = SERVICE_AREA_CITIES_CONTENT;
  for (const field of ["slug", "metaDescription", "intro", "route", "localContext"] as const) {
    assert.equal(new Set(cities.map((city) => city[field])).size, cities.length, `Two city pages share the same ${field}.`);
  }
  for (const [at, city] of cities.entries()) {
    for (const other of cities.slice(at + 1)) {
      const [a, b] = [phrases(city), phrases(other)];
      const shared = [...a].filter((phrase) => b.has(phrase)).length / Math.min(a.size, b.size);
      assert.ok(shared < 0.2,
        `${city.slug} and ${other.slug} share ${Math.round(shared * 100)}% of their wording. Google penalizes copied city pages.`);
    }
    for (const slug of city.nearby) {
      assert.ok(cities.some((other) => other.slug === slug), `${city.slug} links to a missing page: ${slug}`);
    }
  }
});

test("the sitemap lists every finished page", () => {
  const pages = files.filter((name) => /^src\/app\/.*page\.tsx$/.test(name) && !name.includes("["))
    .map((name) => "/" + path.dirname(path.relative("src/app", name)).replace(/^\.$/, ""));
  const hidden = ["/gear"]; // its product links are still placeholders
  assert.deepEqual(STATIC_ROUTES.map(({ path: route }) => route).sort(), pages.filter((page) => !hidden.includes(page)).sort());
});

test("every setting is in .env.example, and no real settings are in Git", () => {
  const example = read(".env.example");
  const provided = /^(NODE_ENV|VERCEL_)/; // set by Node and Vercel
  for (const name of files.filter((file) => /\.(ts|tsx|mjs)$/.test(file))) {
    for (const [, key] of read(name).matchAll(/process\.env\.([A-Z_]+)/g)) {
      assert.ok(provided.test(key) || new RegExp(`^${key}=`, "m").test(example), `Add ${key} to .env.example (used in ${name}).`);
    }
  }
  assert.deepEqual(files.filter((name) => /(^|\/)\.env/.test(name) && name !== ".env.example"), []);
});

test("text loaded into every agent session stays short", () => {
  for (const [name, limit] of [["AGENTS.md", 120], [".claude/skills/Blog_optimizer/SKILL.md", 200]] as const) {
    const words = read(name).split(/\s+/).filter(Boolean).length;
    assert.ok(words <= limit, `${name} has ${words} words; the limit is ${limit}. Turn a rule into a check instead.`);
  }
});
