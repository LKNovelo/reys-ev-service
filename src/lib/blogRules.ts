/**
 * What a blog post must have before it is published, as far as code can judge.
 * Used by `npm run check:post` for drafts and for the live posts.
 */

export const BLOG_CATEGORIES = [
  "Battery", "Software", "Charging", "Tires", "Service finding", "EV 101", "Supercharger",
] as const;

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;

export interface Post {
  title: string;
  description: string;
  category: string;
  keywords: string[];
  /** H2 headings only. */
  sections: string[];
  links: { text: string; href: string }[];
  images: { alt: string }[];
  /** Number of call-to-action boxes, and whether one closes the post. */
  ctas: number;
  endsWithCta: boolean;
  /** Everything a reader sees, one paragraph per line. */
  text: string;
}

export interface Problem {
  /** "fix": must be fixed. "ask Ray": only Ray knows if it is true. "note": style advisory on older live posts. */
  kind: "fix" | "ask Ray" | "note";
  message: string;
}

export interface CheckOptions {
  mode?: "draft" | "live";
}

const INTERNAL = /^(\/(?!\/)|https:\/\/(www\.)?raysevservice\.com)/;
const VAGUE_LINK = /^(click here|here|read more|learn more|this|this post|link)$/i;
const FILLER = /\b(in today['’]s world|as previously mentioned|it['’]s important to note|furthermore|needless to say|studies show|experts say|many people|some owners)\b/gi;
/** Numbers about the shop's own work, customers or records (excluding Tesla model numbers like "Model 3"). */
const SHOP_CLAIM = /\b(we|we['’]ve|our (shop|customers?|records|data|service)|I|I['’]ve|Ray)\b[^.\n]{0,80}?((?<!Model\s)\b\d+(?:,\d{3})*(?:\.\d+)?\s?(%|percent|x\b|cars?|vehicles?|EVs?|Teslas?|owners?|customers?|jobs?|packs?|batteries|years?|miles)\b|\$\d)/gi;
const NUMBER = /\d+(?:,\d{3})*(?:\.\d+)?\s?%|\$\d[\d,]*/;

/** Claims from the first seeded posts that are wrong or that Ray doesn't offer. */
const KNOWN_WRONG: [RegExp, string][] = [
  [/\b154\s*v\b/i, "154 V is not a Tesla pack voltage."],
  [/fuse\s+box[^.\n]{0,40}frunk|frunk[^.\n]{0,40}fuse\s+box/i, "Model 3 and Y use eFuses. There is no fuse box under the frunk."],
  [/120[,\s]?000[^.\n]{0,40}150[,\s]?000|120k\s*\/\s*150k/i, "Battery warranty miles are 100,000, 120,000 or 150,000, depending on the model."],
  [/78%[^.\n]{0,80}70%|beyond\s+70%/i, "This wording about 70% battery health is wrong."],
  [/mobile[^.\n]{0,50}(tire\s+(service|mount)|mount(?:ing)?\s+and\s+balanc|alignment)|tire\s+mount(?:ing)?|wheel\s+alignment/i, "Ray doesn't offer tire mounting, balancing or alignment."],
  [/tpms[^.\n]{0,60}no\s+batter|no\s+batter(?:y|ies)[^.\n]{0,60}tpms/i, "TPMS sensors do have batteries."],
  [/idle\s+fee[^.\n]{0,60}80%|80%[^.\n]{0,60}idle\s+fee/i, "Idle fees start when charging ends. Congestion fees can start at 80%."],
  [/TSB\s*2021-006/i, "TSB 2021-006 is not a real reference."],
  [/support\.tesla\.com\/en_US\/article\/da4xx/i, "This Tesla support link is broken."],
];

function snippet(text: string, index: number, length: number) {
  return text.slice(Math.max(0, index - 20), index + length + 30).replace(/\s+/g, " ").trim();
}

export function checkPost(post: Post, options: CheckOptions = {}): Problem[] {
  const isLive = options.mode === "live";
  const problems: Problem[] = [];
  const fix = (message: string) => problems.push({ kind: "fix", message });
  const draftFix = (message: string) => problems.push({ kind: isLive ? "note" : "fix", message });
  const askRay = (message: string, always = false) =>
    problems.push({ kind: isLive && !always ? "note" : "ask Ray", message });

  if (!post.title) fix("Add a title.");
  if (post.title.length > TITLE_MAX) fix(`Shorten the title to ${TITLE_MAX} characters. It has ${post.title.length}.`);
  if (!post.description) fix("Add a description for search results.");
  if (post.description.length > DESCRIPTION_MAX) {
    fix(`Shorten the description to ${DESCRIPTION_MAX} characters. It has ${post.description.length}.`);
  }
  if (!(BLOG_CATEGORIES as readonly string[]).includes(post.category)) {
    fix(`Choose one category: ${BLOG_CATEGORIES.join(", ")}.`);
  }
  if (post.keywords.length < 3 || post.keywords.length > 6) {
    draftFix(`Use 3 to 6 keywords, not ${post.keywords.length}.`);
  }
  if (post.sections.length < 3 || post.sections.length > 6) {
    draftFix(`Use 3 to 6 main sections (H2), not ${post.sections.length}.`);
  }

  const words = post.text.split(/\s+/).filter(Boolean).length;
  if (words < 400 || words > 1500) draftFix(`Aim for 400 to 1,500 words. This has ${words}.`);

  const internal = post.links.filter(({ href }) => INTERNAL.test(href)).length;
  const external = post.links.filter(({ href }) => /^https?:/.test(href) && !INTERNAL.test(href)).length;
  if (internal < 2) draftFix(`Link to at least 2 pages on this site. This links to ${internal}.`);
  if (external < 1) draftFix("Link to at least 1 outside source for the facts.");
  for (const { text, href } of post.links) {
    if (VAGUE_LINK.test(text.trim())) fix(`Say where the link "${text}" goes (${href}).`);
  }
  if (post.images.some(({ alt }) => !alt.trim())) fix("Describe every image in its alt text.");

  if (post.ctas !== 1) draftFix(`Use exactly one call to action, not ${post.ctas}.`);
  else if (!post.endsWithCta) draftFix("Put the call to action at the very end.");

  for (const match of post.text.matchAll(FILLER)) fix(`Cut or replace "${match[0]}".`);
  const searchableWithUrls = [
    post.text,
    ...post.links.map(({ text, href }) => `${text} ${href}`),
  ].join("\n");
  for (const [pattern, why] of KNOWN_WRONG) {
    const match = searchableWithUrls.match(pattern);
    if (match) fix(`${why} Found: "${snippet(searchableWithUrls, match.index ?? 0, match[0].length)}"`);
  }

  for (const match of post.text.matchAll(SHOP_CLAIM)) {
    askRay(`Is this true? "${match[0].replace(/\s+/g, " ")}"`);
  }
  for (const match of post.text.matchAll(/\[RAY:[^\]]*\]/g)) askRay(match[0], true);
  const linked = post.links.map(({ text }) => text).join(" ");
  if (NUMBER.test(post.text) && external < 1 && !NUMBER.test(linked)) {
    draftFix("The post gives percentages or prices but links to no source for them.");
  }
  return problems;
}

/** Read a Markdown draft: `key: value` lines between --- lines, then the post. */
export function parseMarkdown(source: string): Post {
  const [, head = "", body = source] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const meta = Object.fromEntries(
    head.split("\n").filter((line) => line.includes(":")).map((line) => {
      const at = line.indexOf(":");
      return [line.slice(0, at).trim(), line.slice(at + 1).trim().replace(/^["']|["']$/g, "")];
    })
  );
  const images = [...body.matchAll(/!\[([^\]]*)\]\([^)]*\)/g)].map(([, alt]) => ({ alt }));
  const prose = body.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  const blocks = prose.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  return {
    title: meta.title ?? "",
    description: meta.description ?? "",
    category: meta.category ?? "",
    keywords: (meta.keywords ?? "").replace(/^\[|\]$/g, "").split(",").map((k) => k.trim()).filter(Boolean),
    sections: [...prose.matchAll(/^## +(.+)$/gm)].map(([, heading]) => heading),
    links: [...prose.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map(([, text, href]) => ({ text, href })),
    images,
    ctas: blocks.filter((block) => block.startsWith("CTA:")).length,
    endsWithCta: blocks.at(-1)?.startsWith("CTA:") ?? false,
    text: prose.replace(/\]\([^)]*\)/g, "]").replace(/^#+ +/gm, ""),
  };
}

interface SanityBlock {
  _type: string;
  style?: string;
  children?: { text?: string }[];
  markDefs?: { _key: string; _type: string; href?: string }[];
  [field: string]: unknown;
}

export interface SanityPost {
  title?: string;
  seoTitle?: string;
  excerpt?: string;
  seoDesc?: string;
  category?: string;
  keywords?: string[];
  coverImage?: { alt?: string };
  body?: SanityBlock[];
  references?: { title?: string; url?: string; desc?: string }[];
  relatedPosts?: { title?: string; slug?: string }[];
}

const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value]
    : Array.isArray(value) ? value.flatMap(strings)
    : value && typeof value === "object"
      ? Object.entries(value).filter(([key]) => !key.startsWith("_")).flatMap(([, inner]) => strings(inner))
      : [];

export function fromSanity(post: SanityPost): Post {
  const body = post.body ?? [];
  const plain = (block: SanityBlock) => (block.children ?? []).map(({ text }) => text ?? "").join("");
  const text = body.map((block) => {
    if (block._type === "block") return plain(block);
    if (block._type === "inlineImage") return String(block.caption ?? "");
    return strings(block).join(" ");
  });
  const links = body.flatMap((block) =>
    (block.markDefs ?? []).filter(({ href }) => href).map((mark) => ({
      text: ((block.children ?? []) as { text?: string; marks?: string[] }[])
        .filter(({ marks }) => marks?.includes(mark._key)).map(({ text }) => text ?? "").join(""),
      href: mark.href!,
    })));
  return {
    title: post.seoTitle || post.title || "",
    description: post.seoDesc || post.excerpt || "",
    category: post.category ?? "",
    keywords: post.keywords ?? [],
    sections: body.filter(({ style }) => style === "h2").map(plain),
    links: [
      ...links,
      ...(post.references ?? []).map(({ title, url }) => ({ text: title ?? "", href: url ?? "" })),
      ...(post.relatedPosts ?? []).map(({ title, slug }) => ({ text: title ?? "", href: `/blog/${slug}` })),
    ],
    images: [post.coverImage, ...body.filter(({ _type }) => _type === "inlineImage")]
      .filter((image) => image !== undefined && image !== null)
      .map((image) => ({ alt: String((image as { alt?: string }).alt ?? "") })),
    ctas: body.filter(({ _type }) => _type === "serviceCTA").length,
    endsWithCta: body.at(-1)?._type === "serviceCTA",
    text: text.join("\n"),
  };
}
