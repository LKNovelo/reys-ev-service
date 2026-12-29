import assert from "node:assert/strict";
import test from "node:test";
import { checkPost, fromSanity, parseMarkdown } from "../src/lib/blogRules";

const filler = "Cold weather slows the chemistry inside a battery, so the car limits power until the pack warms up. ".repeat(24);
const GOOD = `---
title: Why your Tesla loses range in cold weather
description: What cold does to a battery, what is normal, and when to book a test.
category: Battery
keywords: winter, range, battery
---
Your range drops when it is cold. This post shows what is normal.

## Why range drops

${filler}

## What is normal

See [how we test a battery](/services) and [who we serve](/coverage). The [EPA explains range tests](https://www.epa.gov/).

## When to book a test

![A battery health screen](/a.webp)

CTA: Book a battery test if your range stays low in warm weather.
`;
const messages = (source: string) => checkPost(parseMarkdown(source)).map(({ kind, message }) => `${kind}: ${message}`);

test("a good draft passes", () => assert.deepEqual(messages(GOOD), []));

const BREAKS: [string, (draft: string) => string, RegExp][] = [
  ["long title", (d) => d.replace("title: Why", "title: A very long title that goes on and on, why"), /Shorten the title/],
  ["no description", (d) => d.replace(/description: .*/, ""), /Add a description/],
  ["long description", (d) => d.replace("description: ", "description: " + "word ".repeat(40)), /Shorten the description/],
  ["unknown category", (d) => d.replace("category: Battery", "category: News"), /Choose one category/],
  ["too few keywords", (d) => d.replace("winter, range, battery", "winter"), /3 to 6 keywords/],
  ["too few sections", (d) => d.replace("## What is normal", "").replace("## Why range drops", ""), /main sections/],
  ["too short", (d) => d.replace(filler, "Short."), /400 to 1,500 words/],
  ["no internal links", (d) => d.replace("](/services)", "](https://a.com)").replace("](/coverage)", "](https://b.com)"), /at least 2 pages/],
  ["no outside source", (d) => d.replace("https://www.epa.gov/", "/about"), /outside source/],
  ["vague link", (d) => d.replace("[who we serve]", "[click here]"), /Say where the link/],
  ["image without alt text", (d) => d.replace("![A battery health screen]", "![]"), /alt text/],
  ["no call to action", (d) => d.replace("CTA: ", ""), /exactly one call to action/],
  ["call to action in the middle", (d) => d + "\nOne more thing.\n", /very end/],
  ["filler", (d) => d.replace("Your range", "In today's world, your range"), /Cut or replace/],
  ["wrong claim", (d) => d.replace("Your range", "The fuse box under the frunk. Your range"), /eFuses/],
  ["broken Tesla link", (d) => d.replace("https://www.epa.gov/", "https://support.tesla.com/en_US/article/da4xx"), /Tesla support link is broken/],
  ["invented shop number", (d) => d.replace("Your range", "We serviced 500 EVs in 2025. Your range"), /ask Ray: Is this true/],
  ["open question", (d) => d.replace("Your range", "[RAY: how many cars?] Your range"), /ask Ray: \[RAY/],
];
for (const [name, edit, expected] of BREAKS) {
  test(`finds: ${name}`, () => {
    const draft = edit(GOOD);
    assert.notEqual(draft, GOOD);
    assert.match(messages(draft).join("\n"), expected);
  });
}

test("reads a post from Sanity", () => {
  const post = fromSanity({
    title: "T", excerpt: "E", category: "Battery", keywords: ["a"], coverImage: { alt: "" },
    body: [
      { _type: "block", style: "h2", children: [{ text: "Heading" }] },
      { _type: "block", style: "normal", markDefs: [{ _key: "k", _type: "link", href: "/services" }],
        children: [{ text: "See " }, { text: "our services", marks: ["k"] } as { text: string }] },
      { _type: "fieldNote", body: "We fixed 40 cars." },
      { _type: "serviceCTA", heading: "Book", ctaText: "Call" },
    ],
    references: [{ title: "EPA", url: "https://www.epa.gov/" }],
  });
  assert.deepEqual(post.sections, ["Heading"]);
  assert.deepEqual(post.links.map(({ href }) => href), ["/services", "https://www.epa.gov/"]);
  assert.equal(post.endsWithCta, true);
  const found = checkPost(post).map(({ message }) => message).join("\n");
  assert.match(found, /We fixed 40 cars/);
  assert.match(found, /alt text/);
});

test("Model 3 is not misread as a shop count, and live mode catches broken references", () => {
  const model3Draft = GOOD.replace("Your range", "The filter we pulled from the Model 3, packed with leaves.");
  assert.deepEqual(messages(model3Draft), []);

  const liveLegacyPost = fromSanity({
    title: "Tesla 12V Battery Guide",
    excerpt: "How to spot a weak low-voltage battery before your car will not wake.",
    category: "Battery",
    keywords: ["12V"],
    coverImage: { alt: "12V battery test" },
    body: [
      { _type: "block", style: "h2", children: [{ text: "Signs" }] },
      { _type: "block", style: "normal", children: [{ text: filler }] },
    ],
    references: [{ title: "Tesla Guide", url: "https://support.tesla.com/en_US/article/da4xx" }],
  });
  const liveProblems = checkPost(liveLegacyPost, { mode: "live" });
  assert.deepEqual(
    liveProblems.filter(({ kind }) => kind !== "note").map(({ message }) => message),
    ['This Tesla support link is broken. Found: "Tesla Guide https://support.tesla.com/en_US/article/da4xx"']
  );
});
