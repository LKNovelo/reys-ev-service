import { defineField, defineType, defineArrayMember } from "sanity";

export const blogPostSchema = defineType({
  name:  "blogPost",
  title: "Blog Post",
  type:  "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "Slug", type: "slug", options: { source: "title", maxLength: 96 }, validation: (r) => r.required() }),
    defineField({ name: "publishedAt", title: "Published at", type: "datetime", validation: (r) => r.required() }),
    defineField({ name: "excerpt", title: "Excerpt", type: "text", rows: 3, validation: (r) => r.max(300) }),
    defineField({ name: "coverImage", title: "Cover image", type: "image", options: { hotspot: true }, fields: [
      defineField({ name: "alt", title: "Alt text", type: "string", validation: (r) => r.required() }),
      defineField({ name: "caption", title: "Caption (optional)", type: "string" }),
    ]}),
    defineField({ name: "category", title: "Category", type: "string", options: { list: [
      { title: "Battery", value: "Battery" },
      { title: "Software", value: "Software" },
      { title: "Charging", value: "Charging" },
      { title: "Tires", value: "Tires" },
      { title: "Service finding", value: "Service finding" },
      { title: "EV 101", value: "EV 101" },
      { title: "Supercharger", value: "Supercharger" },
    ]}, validation: (r) => r.required() }),
    defineField({
      name: "keywords",
      title: "Keywords / filter tags",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
      description: "Used for blog filter buttons on the listing page",
    }),
    defineField({ name: "body", title: "Body", type: "array", of: [
      defineArrayMember({ type: "block" }),
      defineArrayMember({ type: "object", name: "specTable", title: "Spec / comparison table", fields: [
        defineField({ name: "caption", title: "Lead-in line (above table)", type: "string",
          description: 'e.g. "The Battery and Drive Unit in your vehicle are covered for a period of:"' }),
        defineField({ name: "col1Header", title: "Left column header", type: "string", initialValue: "Vehicle" }),
        defineField({ name: "col2Header", title: "Right column header", type: "string", initialValue: "Coverage" }),
        defineField({ name: "rows", title: "Rows", type: "array", of: [defineArrayMember({ type: "object", fields: [
          defineField({ name: "col1", title: "Left cell", type: "text", rows: 3,
            description: "One item per line \u2014 each line renders on its own row of text", validation: (r) => r.required() }),
          defineField({ name: "col2", title: "Right cell", type: "text", rows: 3, validation: (r) => r.required() }),
        ], preview: { select: { title: "col1", subtitle: "col2" } }})], validation: (r) => r.required().min(1) }),
        defineField({ name: "footnote", title: "Footnote (below table)", type: "text", rows: 2 }),
      ]}),
      defineArrayMember({ type: "image", name: "inlineImage", options: { hotspot: true }, fields: [
        defineField({ name: "alt", title: "Alt text", type: "string", validation: (r) => r.required() }),
        defineField({ name: "caption", title: "Caption", type: "string" }),
      ]}),
      defineArrayMember({ type: "object", name: "fieldNote", title: "Field note (Ray's voice — green)", fields: [
        defineField({ name: "body", title: "Note text", type: "text", rows: 4, validation: (r) => r.required() }),
      ]}),
      defineArrayMember({ type: "object", name: "warningNote", title: "Warning callout (amber)", fields: [
        defineField({ name: "heading", title: "Warning heading", type: "string" }),
        defineField({ name: "body", title: "Warning text", type: "text", rows: 3, validation: (r) => r.required() }),
      ]}),
      defineArrayMember({ type: "object", name: "faultCodeBlock", title: "Fault code block", fields: [
        defineField({ name: "codes", title: "Fault codes", type: "array", of: [defineArrayMember({ type: "object", fields: [
          defineField({ name: "code", title: "Fault code", type: "string" }),
          defineField({ name: "desc", title: "Description", type: "string" }),
        ]})] }),
      ]}),
      defineArrayMember({ type: "object", name: "checklist", title: "Checklist (green checkmarks)", fields: [
        defineField({ name: "items", title: "Checklist items", type: "array", of: [defineArrayMember({ type: "string" })], validation: (r) => r.required().min(1) }),
      ]}),
      defineArrayMember({ type: "object", name: "serviceCTA", title: "Service call-to-action box", fields: [
        defineField({ name: "heading", title: "CTA heading", type: "string", validation: (r) => r.required() }),
        defineField({ name: "ctaText", title: "CTA body text", type: "text", rows: 2, validation: (r) => r.required() }),
      ]}),
      // Hidden until /gear launches with real affiliate links and a PortableText renderer with Amazon disclosure.
      // defineArrayMember({ type: "object", name: "inlineProduct", title: "Inline product recommendation", fields: [
      //   defineField({ name: "product", title: "Product", type: "reference", to: [{ type: "gear" }], validation: (r) => r.required() }),
      // ]}),
    ]}),
    defineField({ name: "references", title: "References & further reading", type: "array", of: [
      defineArrayMember({ type: "object", name: "externalLink", fields: [
        defineField({ name: "group", title: "Group", type: "string", options: { list: [
          { title: "Tesla official", value: "Tesla official" },
          { title: "Parts & ordering", value: "Parts & ordering" },
          { title: "Further reading", value: "Further reading" },
        ]}, validation: (r) => r.required() }),
        defineField({ name: "title", title: "Link title", type: "string", validation: (r) => r.required() }),
        defineField({ name: "url", title: "URL", type: "url", validation: (r) => r.required() }),
        defineField({ name: "source", title: "Source domain", type: "string" }),
        defineField({ name: "desc", title: "Description (optional)", type: "string" }),
      ], preview: { select: { title: "title", subtitle: "source" } }}),
    ]}),
    defineField({ name: "relatedPosts", title: "Related posts (max 3)", type: "array", of: [defineArrayMember({ type: "reference", to: [{ type: "blogPost" }] })], validation: (r) => r.max(3) }),
    defineField({ name: "seoTitle", title: "SEO title override", type: "string", validation: (r) => r.max(60) }),
    defineField({ name: "seoDesc", title: "SEO meta description", type: "text", rows: 2, validation: (r) => r.max(155) }),
  ],
  orderings: [
    { title: "Published (newest)", name: "publishedAtDesc", by: [{ field: "publishedAt", direction: "desc" }] },
  ],
  preview: {
    select: { title: "title", subtitle: "publishedAt", media: "coverImage" },
    prepare(selection: Record<string, unknown>) {
      const sub = selection.subtitle as string | undefined;
      return {
        title: selection.title as string | undefined,
        subtitle: sub ? new Date(sub).toLocaleDateString() : "Draft",
        media: selection.media as React.ReactNode,
      };
    },
  },
});
