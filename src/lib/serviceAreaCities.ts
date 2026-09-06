/**
 * Per-city landing page content.
 *
 * IMPORTANT — these pages only work if each one says something genuinely
 * different. Templated pages that differ only by city name are "doorway pages"
 * and Google devalues or penalizes them. Every field below should carry real,
 * city-specific substance. If you add a city and can't fill these fields with
 * something true and particular to it, don't add the city.
 *
 * `rayNote` is a placeholder in every entry. Replace each one with a real job
 * Ray actually did in that city — that single paragraph is what makes the page
 * defensible and is also the part an AI assistant is most likely to quote.
 *
 * Distance and fee are NOT stored here. They're computed at render time from
 * serviceArea.ts, so they can never drift from the coverage map.
 */

export interface ServiceAreaCity {
  slug: string;
  name: string;
  /** County, for copy and structured data. */
  county: string;
  lat: number;
  lng: number;
  /** Meta description. Must be distinct per city. */
  metaDescription: string;
  /** Opening paragraph — lead with something true about this city. */
  intro: string;
  /** How Ray physically gets there from the Eastvale service-area center. */
  route: string;
  /** Why Teslas in this specific area tend to need what they need. */
  localContext: string;
  /** Jobs weighted toward what this area actually calls about. */
  commonJobs: { title: string; detail: string }[];
  /** REPLACE with a real job from this city. */
  rayNote: string;
  /** Slugs of neighbouring city pages, for internal linking. */
  nearby: string[];
  faqs: { q: string; a: string }[];
}

export const SERVICE_AREA_CITIES_CONTENT: ServiceAreaCity[] = [
  {
    slug: "riverside",
    name: "Riverside",
    county: "Riverside County",
    lat: 33.9806,
    lng: -117.3755,
    metaDescription:
      "Mobile Tesla diagnostics and repair in Riverside, CA. Ray comes to your home or office — no service-area fee. Toolbox 3 access, veteran-owned.",
    intro:
      "Riverside is one of the areas Ray covers most often. Between UCR, the county offices downtown, and the residential spread toward Canyon Crest and Orangecrest, there are a lot of Teslas here doing a lot of freeway miles \u2014 and Ray brings the diagnostics to wherever the car is parked.",
    route:
      "A straight run east from the Eastvale service-area center — Limonite across to the 15, then the 60 east, or surface streets through Jurupa Valley when traffic is bad. It's one of the shortest, most predictable drives in the whole coverage area.",
    localContext:
      "Riverside is hot and it's a commuter city. Summer runs well past 100°F for weeks at a stretch, which is hard on 12V batteries and on HVAC systems that have been quietly low on refrigerant since last year. Combine that with 91 and 60 commute mileage and you get a specific pattern: cars that accumulate miles fast and reveal thermal problems every June.",
    commonJobs: [
      {
        title: "HVAC not cooling",
        detail:
          "The single most common summer call inland. Usually a refrigerant top-up and performance test rather than a failed compressor.",
      },
      {
        title: "12V / 16V battery failure",
        detail:
          "Heat shortens low-voltage battery life. Riverside cars tend to hit this earlier than coastal ones.",
      },
      {
        title: "Warranty inspection before 50k",
        detail:
          "Commuter mileage means the bumper-to-bumper window closes on miles, not years — often well before four years are up.",
      },
    ],
    rayNote:
      "REPLACE ME — a real Riverside job. What was the car, what was the fault, what did the scan show, how did it end?",
    nearby: ["corona", "ontario"],
    faqs: [
      {
        q: "Is there a service-area fee in Riverside?",
        a: "No. Riverside is inside the 20-mile band from the Eastvale service-area center, so no service-area fee applies. The exact address is confirmed before dispatch either way.",
      },
      {
        q: "Can you come to UCR or a workplace parking lot?",
        a: "Yes — home, office, or any lot with safe working room alongside the car. Mention it when you book if it's a structure with low clearance.",
      },
    ],
  },
  {
    slug: "corona",
    name: "Corona",
    county: "Riverside County",
    lat: 33.8753,
    lng: -117.5664,
    metaDescription:
      "Mobile Tesla diagnostics and repair in Corona, CA. Home turf — same-day availability is common, with no service-area fee. Veteran-owned.",
    intro:
      "Corona is home turf. Ray lives and works out of this area, so it's usually the fastest response in the entire coverage map — same-day is common rather than exceptional.",
    route:
      "Straight down the 15 from Eastvale, or surface streets if the 15 is backed up at the 91 interchange. Under ten miles either way.",
    localContext:
      "Corona's defining feature for Tesla owners is the 91. A large share of the city commutes west into Orange County daily, which puts serious mileage on cars very quickly — 25,000 miles a year is normal here, not high. That compresses every maintenance interval and, more importantly, burns through the 50,000-mile bumper-to-bumper warranty in roughly two years instead of four.",
    commonJobs: [
      {
        title: "Pre-warranty-expiration inspection",
        detail:
          "The 91 commute means warranty miles run out fast. Catching covered defects before the window closes is worth real money here.",
      },
      {
        title: "Tire and suspension wear",
        detail:
          "High freeway mileage plus rough pavement. Control arm and alignment complaints are common past 60k.",
      },
      {
        title: "Unknown alerts and fault codes",
        detail:
          "Full Service Mode Plus scan, written findings, and a repair recommendation with no obligation.",
      },
    ],
    rayNote:
      "REPLACE ME — a real Corona job. Local specificity is what makes this page worth ranking.",
    nearby: ["riverside", "chino-hills"],
    faqs: [
      {
        q: "How fast can you get to me in Corona?",
        a: "Corona is the closest part of the coverage area, so same-day is often available. For anything that leaves the car undriveable, call rather than using the form — Ray can triage faster by phone.",
      },
      {
        q: "Is there a service-area fee in Corona?",
        a: "No. Corona is about seven miles from the Eastvale service-area center — inside the 20-mile band, where no service-area fee applies.",
      },
    ],
  },
  {
    slug: "ontario",
    name: "Ontario",
    county: "San Bernardino County",
    lat: 34.0633,
    lng: -117.6509,
    metaDescription:
      "Mobile Tesla diagnostics and repair in Ontario, CA. On-site at home, work, or near ONT airport, with no service-area fee. Veteran-owned.",
    intro:
      "Ontario brings a mix Ray sees nowhere else — residential Teslas, plus a steady number of cars tied to the airport and the logistics corridor along the 60 and the 10. Service happens at your driveway, your office, or the lot where the car is sitting.",
    route:
      "North from Eastvale on Hamner or Milliken — barely eight miles. No freeway required, which makes timing unusually predictable.",
    localContext:
      "Two things shape Ontario calls. First, the same inland heat that drives HVAC and 12V failures across the IE. Second, airport proximity: people park long-term at ONT, come back to a car that won't wake up, and discover the 12V died while they were away. A Tesla that sits for two weeks in July with a marginal low-voltage battery frequently doesn't come back.",
    commonJobs: [
      {
        title: "Car won't wake after long-term parking",
        detail:
          "Classic 12V failure after the car has sat. Ray carries replacement units and can meet you at the lot.",
      },
      {
        title: "HVAC performance",
        detail:
          "Full tune-up, refrigerant top-up, and cooling performance testing before summer rather than during it.",
      },
      {
        title: "Charging faults",
        detail:
          "Onboard charger, charge port, and DC-DC circuit diagnosis.",
      },
    ],
    rayNote:
      "REPLACE ME — a real Ontario job. The airport 12V scenario would be a strong one if you've done it.",
    nearby: ["chino-hills", "riverside"],
    faqs: [
      {
        q: "Can you meet me at Ontario airport parking?",
        a: "Yes, provided the lot allows access and there's safe working room alongside the car. Call first so Ray can confirm with you before dispatch.",
      },
      {
        q: "Is there a service-area fee in Ontario?",
        a: "No. Ontario is roughly eight miles from the Eastvale service-area center — inside the 20-mile band, where no service-area fee applies.",
      },
    ],
  },
  {
    slug: "chino-hills",
    name: "Chino Hills",
    county: "San Bernardino County",
    lat: 33.9898,
    lng: -117.7326,
    metaDescription:
      "Mobile Tesla diagnostics and repair in Chino Hills, CA. No service-area fee. On-site diagnostics at your home. Veteran-owned, Toolbox 3 access.",
    intro:
      "Chino Hills has one of the higher Tesla concentrations per household in the Inland Empire. Almost all of the work here happens in the driveway \u2014 no drop-off, no service-center appointment three weeks out.",
    route:
      "West from Eastvale on Limonite and up the 71, or across through Chino. About ten miles, and the 71 rarely gives trouble outside peak.",
    localContext:
      "Chino Hills is hilly, which matters more for EVs than people expect. Sustained descents mean heavy regenerative braking use and very light friction brake use — great for pad life, but it lets rotors surface-rust and calipers seize from disuse, especially on cars that mostly do short local trips. It's one of the few places where Ray regularly recommends deliberately using the friction brakes.",
    commonJobs: [
      {
        title: "Brake caliper seizure from underuse",
        detail:
          "Grinding or clicking on a car with plenty of pad left. More common in hill towns with heavy regen use.",
      },
      {
        title: "Home charging faults",
        detail:
          "Charge port latch, onboard charger, and wall-connector-side diagnosis.",
      },
      {
        title: "Pre-purchase inspection",
        detail:
          "Full Toolbox 3 scan, battery degradation assessment, and fault history before you buy a used Tesla.",
      },
    ],
    rayNote:
      "REPLACE ME — a real Chino Hills job.",
    nearby: ["ontario", "corona"],
    faqs: [
      {
        q: "Is there a service-area fee in Chino Hills?",
        a: "No. Chino Hills is about ten miles from the Eastvale service-area center — inside the 20-mile band, where no service-area fee applies.",
      },
      {
        q: "Do you work in gated communities?",
        a: "Yes — you'll just need to arrange gate access. Mention it when you book so the visit isn't held up at the entrance.",
      },
    ],
  },
  {
    slug: "anaheim",
    name: "Anaheim",
    county: "Orange County",
    lat: 33.8366,
    lng: -117.9143,
    metaDescription:
      "Mobile Tesla diagnostics and repair in Anaheim, CA. On-site service via the 91 corridor from the Inland Empire. Veteran-owned, Toolbox 3 access.",
    intro:
      "Anaheim is the anchor of Ray's Orange County coverage — a straight run down the 91 and part of the regular route rather than a special trip. Diagnostics happen at your home, your office, or wherever the car is parked.",
    route:
      "The 91 west, straight shot. It's a longer drive than the IE cities but a predictable one outside peak hours, which is why OC is part of the regular coverage area rather than a special trip.",
    localContext:
      "Orange County has a much higher Tesla density than the Inland Empire, and a different ownership pattern — more leases, more three-year-old cars changing hands, more people buying used from private parties. That shifts the work toward inspections: people wanting to know what they're buying, and lessees wanting covered defects fixed before they hand the car back.",
    commonJobs: [
      {
        title: "Pre-purchase inspection",
        detail:
          "Heavy used-Tesla market here. Battery health, fault history, and a written report before you sign.",
      },
      {
        title: "End-of-lease / warranty inspection",
        detail:
          "Find the defects Tesla should fix free while the car is still covered.",
      },
      {
        title: "On-site diagnostics",
        detail:
          "Full Service Mode Plus scan without giving up the car to a service center for a week.",
      },
    ],
    rayNote:
      "REPLACE ME — a real Anaheim job. A pre-purchase inspection that saved someone from a bad buy would land well here.",
    nearby: ["irvine", "corona"],
    faqs: [
      {
        q: "What's the service-area fee for Anaheim?",
        a: "Anaheim is about 23 miles from the Eastvale service-area center, which puts it in the 21–40 mile band — a $25 service-area fee. It's confirmed on the quote before dispatch and never added to the invoice afterward.",
      },
      {
        q: "Do you cover the rest of Orange County?",
        a: "Yes. Most of north and central OC falls in the same band. Enter your ZIP on the coverage page for an exact estimate, or call and Ray will confirm.",
      },
    ],
  },
  {
    slug: "irvine",
    name: "Irvine",
    county: "Orange County",
    lat: 33.6846,
    lng: -117.8265,
    metaDescription:
      "Mobile Tesla diagnostics and repair in Irvine, CA. On-site at your home or office park. Veteran-owned, Toolbox 3 access, written report every job.",
    intro:
      "Irvine has one of the densest Tesla populations in Southern California, and almost none of those owners want to surrender the car for a week. Ray works on-site — home, office park, or apartment garage.",
    route:
      "The 91 west then south on the 55, or the 241 toll road when the 91 is backed up. Ray plans Irvine visits around traffic rather than distance, which is why booking a mid-morning window usually beats a late-afternoon one.",
    localContext:
      "Irvine's pattern is corporate and residential density: a lot of cars parked all day in office structures and apartment garages. That creates two practical constraints — clearance in subterranean parking, and cars that sit on Sentry mode all day, quietly draining. It also means a lot of newer cars still inside warranty, where the honest answer is often 'use your warranty first.'",
    commonJobs: [
      {
        title: "Vampire drain and Sentry-related complaints",
        detail:
          "Cars losing more range parked than owners expect. Diagnosis separates normal behavior from an actual fault.",
      },
      {
        title: "Warranty-window inspection",
        detail:
          "Lots of newer cars here. Knowing what Tesla should cover free is worth more than paying for the repair.",
      },
      {
        title: "Pre-purchase inspection",
        detail:
          "Battery health and fault history on used cars before money changes hands.",
      },
    ],
    rayNote:
      "REPLACE ME — a real Irvine job.",
    nearby: ["anaheim", "corona"],
    faqs: [
      {
        q: "Can you work in an apartment or office subterranean garage?",
        a: "Usually yes, but clearance matters — the van needs to fit, or you'll need to bring the car up to an open level. Mention the garage when you book and Ray will confirm.",
      },
      {
        q: "What's the service-area fee for Irvine?",
        a: "Irvine is roughly 26 miles from the Eastvale service-area center, so it's in the 21–40 mile band with a $25 service-area fee, quoted before dispatch.",
      },
    ],
  },
];

export function getCity(slug: string) {
  return SERVICE_AREA_CITIES_CONTENT.find((c) => c.slug === slug);
}
