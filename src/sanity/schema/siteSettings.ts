import { defineField, defineType, defineArrayMember } from "sanity";

export const siteSettingsSchema = defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  fields: [
    defineField({
      name: "phone",
      title: "Phone (E.164 / schema format)",
      type: "string",
      description: 'Machine-readable phone number, e.g. "+1-951-622-6222". Leave blank to use code default.',
    }),
    defineField({
      name: "phoneDisplay",
      title: "Phone (display format)",
      type: "string",
      description: 'Shown on buttons and links, e.g. "(951) 622-6222". Leave blank to use code default.',
    }),
    defineField({
      name: "email",
      title: "Contact email",
      type: "string",
      description: 'e.g. "RaysEVService@gmail.com". Leave blank to use code default.',
      validation: (r) => r.email().warning("Enter a valid email address"),
    }),
    defineField({
      name: "weekdayOpens",
      title: "Weekday opening time (24h HH:MM)",
      type: "string",
      description: '24-hour format, e.g. "09:00". Leave blank to use code default.',
      validation: (r) =>
        r.regex(/^([01]\d|2[0-3]):[0-5]\d$/, { name: "HH:MM" }).warning("Use 24-hour HH:MM format, e.g. 09:00"),
    }),
    defineField({
      name: "weekdayCloses",
      title: "Weekday closing time (24h HH:MM)",
      type: "string",
      description: '24-hour format, e.g. "17:00". Leave blank to use code default.',
      validation: (r) =>
        r.regex(/^([01]\d|2[0-3]):[0-5]\d$/, { name: "HH:MM" }).warning("Use 24-hour HH:MM format, e.g. 17:00"),
    }),
    defineField({
      name: "weekendHours",
      title: "Weekend availability text",
      type: "string",
      description: 'e.g. "By appointment". Leave blank to use code default.',
    }),
    defineField({
      name: "extendedHoursFee",
      title: "Extended Service Hours fee (USD)",
      type: "number",
      description: "Flat fee for appointments outside normal weekday hours or on weekends. Leave blank to use code default ($50).",
      validation: (r) => r.min(0),
    }),
    defineField({
      name: "travelRings",
      title: "Travel-ring fees",
      type: "array",
      description:
        "Override the 20-mile distance fee bands. Leave empty to use the default 5 bands from code ($0 / $25 / $50 / $75 / $100).",
      of: [
        defineArrayMember({
          type: "object",
          name: "travelRing",
          fields: [
            defineField({
              name: "maxMiles",
              title: "Max miles",
              type: "number",
              validation: (r) => r.required().positive(),
            }),
            defineField({
              name: "range",
              title: "Range label",
              type: "string",
              description: 'e.g. "Within 20 miles" or "21–40 miles"',
              validation: (r) => r.required(),
            }),
            defineField({
              name: "fee",
              title: "Fee (USD)",
              type: "number",
              validation: (r) => r.required().min(0),
            }),
            defineField({
              name: "label",
              title: "Area label",
              type: "string",
              description: 'e.g. "Standard Service Area" or "Extended Service Area"',
              validation: (r) => r.required(),
            }),
          ],
          preview: {
            select: { title: "range", subtitle: "fee" },
            prepare(selection: Record<string, unknown>) {
              const fee = selection.subtitle;
              return {
                title: (selection.title as string) || "Travel ring",
                subtitle: typeof fee === "number" ? `$${fee}` : "",
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: "Site Settings",
        subtitle: "Hours, contact info, extended-hours fee & travel rings",
      };
    },
  },
});
