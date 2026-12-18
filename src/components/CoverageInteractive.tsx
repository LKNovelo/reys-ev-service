"use client";

import { useState } from "react";
import CoverageMap, { type CityCoveragePoint } from "./CoverageMap";
import ZipChecker, { type CheckedLocation } from "./ZipChecker";
import { SERVICE_AREA_CENTER, type ServiceRing } from "@/lib/serviceArea";

interface CoverageInteractiveProps {
  serviceRings: readonly ServiceRing[];
  cityPoints: readonly CityCoveragePoint[];
  usingDrivingDistance: boolean;
  phoneDisplay: string;
  phoneHref: string;
}

export default function CoverageInteractive({
  serviceRings,
  cityPoints,
  usingDrivingDistance,
  phoneDisplay,
  phoneHref,
}: CoverageInteractiveProps) {
  const [selectedLocation, setSelectedLocation] = useState<CheckedLocation | null>(null);

  return (
    <>
      <section className="bg-brand-surface border-b border-brand-border px-5 py-14">
        <div className="max-w-5xl mx-auto">
          <span className="section-label">Mobile Service Area</span>
          <h1 className="font-display font-semibold text-brand-dark text-4xl sm:text-5xl tracking-wide mb-4 max-w-3xl">
            Check Your Mobile-Service Travel Fee
          </h1>
          <p className="font-body text-brand-muted text-lg leading-relaxed max-w-2xl mb-3">
            Ray&apos;s EV Service is based in Eastvale. Travel fees are calculated in 20-mile
            driving-distance bands from the Eastvale service-area center. Enter your street address
            or ZIP code for an estimate; your exact appointment address determines the final fee.
          </p>
          <p className="font-body text-brand-dark text-sm font-semibold mb-8">
            Service-area center: {SERVICE_AREA_CENTER.address}
          </p>
          <ZipChecker
            serviceRings={serviceRings}
            phoneDisplay={phoneDisplay}
            phoneHref={phoneHref}
            comeToUsHref="#come-to-us"
            onLocationFound={setSelectedLocation}
          />
        </div>
      </section>

      <section className="grid lg:grid-cols-[minmax(0,1fr)_340px] border-b border-brand-border bg-brand-canvas">
        <div className="lg:border-r border-brand-border">
          <CoverageMap
            serviceRings={serviceRings}
            cityPoints={cityPoints}
            selectedLocation={selectedLocation}
            phoneDisplay={phoneDisplay}
          />
        </div>

        <div className="p-5 sm:p-7">
          <span className="section-label">Distance Fees</span>
          <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-2">
            Five Simple Coverage Bands
          </h2>
          <p className="font-body text-brand-muted text-sm leading-relaxed mb-5">
            The applicable fee is added to the quoted service price and confirmed before dispatch.
          </p>

          <div className="border border-brand-border rounded-card overflow-hidden">
            {serviceRings.map((ring) => {
              const isSelected = selectedLocation?.ring?.maxMiles === ring.maxMiles;
              return (
                <div
                  key={ring.maxMiles}
                  className={`flex items-center gap-3 p-4 border-b border-brand-border last:border-0 transition-colors ${
                    isSelected ? "bg-brand-surface" : ""
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: ring.color }}
                  />
                  <div className="min-w-0">
                    <p className="font-body font-semibold text-brand-dark text-sm">{ring.range}</p>
                    <p className="font-body text-brand-muted text-xs">{ring.label}</p>
                  </div>
                  <span className="font-display font-semibold text-brand-dark text-lg ml-auto">
                    ${ring.fee}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="font-body text-brand-muted text-xs leading-relaxed mt-4">
            {usingDrivingDistance
              ? "Rings are shown as a visual reference and dismiss once you enter an address or ZIP above. Each city dot is colored by its driving-distance fee band from Eastvale—click any dot to see miles and fee. Exact fees are confirmed before dispatch."
              : "Rings are shown as a visual reference and dismiss once you enter an address or ZIP above. Enter your street address for the most accurate driving-distance fee band; exact fees are confirmed before dispatch."}
          </p>
        </div>
      </section>
    </>
  );
}
