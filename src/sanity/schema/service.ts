import { defineField, defineType } from "sanity";

export const serviceSchema = defineType({
  name:  "service",
  title: "Service",
  type:  "document",
  fields: [
    defineField({
      name:  "title",
      title: "Title",
      type:  "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name:    "slug",
      title:   "Slug",
      type:    "slug",
      options: { source: "title" },
      validation: (r) => r.required(),
    }),
    defineField({
      name:  "price",
      title: "Price (USD, no $)",
      type:  "number",
      validation: (r) => r.required().positive(),
    }),
    defineField({
      name:  "priceSuffix",
      title: "Price suffix",
      type:  "string",
      description: 'e.g. "flat" or "credited to repair"',
    }),
    defineField({
      name:  "featured",
      title: "Featured / Most Popular",
      type:  "boolean",
      initialValue: false,
    }),
    defineField({
      name: "category",
      title: "Category (section group)",
      type: "string",
      description: "Groups this service under the matching section heading on the home and /services pages.",
      options: {
        list: [
          { title: "Diagnostics", value: "Diagnostics" },
          { title: "Inspections", value: "Inspections" },
          { title: "Service & Repair", value: "Service & Repair" },
        ],
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name:  "tag",
      title: "Badge label (legacy / optional)",
      type:  "string",
      description: 'Optional badge label — section grouping now uses the Category field above.',
    }),
    defineField({
      name:  "shortDesc",
      title: "Short description (card)",
      type:  "text",
      rows:  3,
      validation: (r) => r.required().max(200),
    }),
    defineField({
      name: "includedItems",
      title: "Included items (bullet list)",
      type: "array",
      of: [{ type: "string" }],
      description: "Checkmarked bullet points shown on the /services page card.",
    }),
    defineField({
      name: "iconKey",
      title: "Card icon",
      type: "string",
      description: "Icon displayed on the homepage Popular Services card.",
      options: {
        list: [
          { title: "EV Diagnostics (green check)", value: "ev-diagnostics" },
          { title: "Remote Diagnostics (blue target)", value: "remote-diagnostics" },
          { title: "High Voltage Diagnostics (amber bolt)", value: "hv-diagnostics" },
          { title: "Pre-Purchase Inspection (blue checklist)", value: "pre-purchase" },
          { title: "Basic Warranty Inspection (blue shield)", value: "basic-warranty" },
          { title: "Battery & Drivetrain Warranty (blue battery)", value: "battery-warranty" },
          { title: "12V/16V LV Battery (green plus)", value: "lv-battery" },
          { title: "HVAC Tune-Up (amber fan)", value: "hvac-tune-up" },
        ],
      },
    }),
    defineField({
      name:  "footerNote",
      title: "Footer note (coverage / hours)",
      type:  "string",
    }),
    defineField({
      name:  "order",
      title: "Display order",
      type:  "number",
      initialValue: 0,
    }),
  ],
  orderings: [
    {
      title: "Display order",
      name:  "order",
      by:    [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "title", subtitle: "price" },
    prepare(selection: Record<string, unknown>) {
      return {
        title: selection.title as string | undefined,
        subtitle: `$${selection.subtitle as string ?? ""}`,
      };
    },
  },
});
