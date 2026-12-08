"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/googleMaps";
import { SERVICE_AREA_CENTER, SERVICE_RINGS } from "@/lib/serviceArea";
import { BUSINESS } from "@/lib/siteConfig";

const METERS_PER_MILE = 1609.344;
const GOOGLE_MAPS_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim() || "";

export default function CoverageMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const [requested, setRequested] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!requested) return;

    let active = true;
    setLoading(true);
    setLoadError(false);

    loadGoogleMaps()
      .then(async (google) => {
        if (!active || !mapRef.current) return;

        const center = {
          lat: SERVICE_AREA_CENTER.lat,
          lng: SERVICE_AREA_CENTER.lng,
        };

        // Use AdvancedMarkerElement only when a real Google Cloud Map ID is configured;
        // avoids Google Maps "DEMO_MAP_ID" warnings in production.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let AdvancedMarkerElement: any = null;
        if (GOOGLE_MAPS_MAP_ID) {
          try {
            if (typeof google.maps.importLibrary === "function") {
              const markerLib = await google.maps.importLibrary("marker");
              AdvancedMarkerElement = markerLib?.AdvancedMarkerElement ?? null;
            } else if (google.maps.marker?.AdvancedMarkerElement) {
              AdvancedMarkerElement = google.maps.marker.AdvancedMarkerElement;
            }
          } catch {
            AdvancedMarkerElement = null;
          }
        }

        if (!active || !mapRef.current) return;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mapOptions: Record<string, any> = {
          center,
          zoom: 8,
          mapTypeId: "roadmap",
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        };

        if (AdvancedMarkerElement) {
          mapOptions.mapId = GOOGLE_MAPS_MAP_ID;
        } else {
          mapOptions.styles = [
            { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
            { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] },
            { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#f5f5f2" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9e8f5" }] },
            { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#e8d9a0" }] },
            { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
            { featureType: "road.local", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
          ];
        }

        const map = new google.maps.Map(mapRef.current, mapOptions);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let outerCircle: any = null;

        [...SERVICE_RINGS].reverse().forEach((ring) => {
          const circle = new google.maps.Circle({
            center,
            radius: ring.maxMiles * METERS_PER_MILE,
            strokeColor: ring.color,
            strokeOpacity: 0.95,
            strokeWeight: ring.maxMiles === 100 ? 3 : 2,
            fillColor: ring.fillColor,
            fillOpacity: 0.2,
            clickable: false,
            map,
          });

          if (ring.maxMiles === 100) outerCircle = circle;
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `<div style="font-family:Arial,sans-serif;line-height:1.35;padding:2px 4px"><strong>Service-area center</strong><br>${SERVICE_AREA_CENTER.address}</div>`,
        });

        if (AdvancedMarkerElement) {
          const pin = document.createElement("div");
          pin.style.width = "18px";
          pin.style.height = "18px";
          pin.style.borderRadius = "9999px";
          pin.style.backgroundColor = "#1A5C00";
          pin.style.border = "3px solid #ffffff";
          pin.style.boxShadow = "0 1px 4px rgba(0,0,0,0.35)";

          const marker = new AdvancedMarkerElement({
            position: center,
            map,
            title: `Service-area center: ${SERVICE_AREA_CENTER.address}`,
            content: pin,
          });
          marker.addListener("click", () => infoWindow.open({ anchor: marker, map }));
        } else if (google.maps.Marker) {
          const marker = new google.maps.Marker({
            position: center,
            map,
            title: `Service-area center: ${SERVICE_AREA_CENTER.address}`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 9,
              fillColor: "#1A5C00",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 3,
            },
          });
          marker.addListener("click", () => infoWindow.open(map, marker));
        }

        if (outerCircle?.getBounds()) map.fitBounds(outerCircle.getBounds(), 28);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setLoadError(true);
        }
      });

    return () => {
      active = false;
    };
  }, [requested, attempt]);

  if (!requested) {
    return (
      <div className="bg-brand-surface flex flex-col items-center justify-center h-full min-h-[480px] p-8 text-center">
        {/* Lightweight concentric-ring preview graphic — zero external API calls until clicked */}
        <svg
          width="180"
          height="180"
          viewBox="0 0 180 180"
          fill="none"
          aria-hidden="true"
          className="mb-5"
        >
          <circle cx="90" cy="90" r="82" fill="#F3DDE2" fillOpacity="0.4" stroke="#7B3441" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="66" fill="#FBE4D5" fillOpacity="0.45" stroke="#9A4E19" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="50" fill="#FFF0CF" fillOpacity="0.5" stroke="#8F5900" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="34" fill="#DCE8F8" fillOpacity="0.55" stroke="#2B5FA6" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="18" fill="#DFF0D8" fillOpacity="0.8" stroke="#1A5C00" strokeWidth="2" />
          <circle cx="90" cy="90" r="5" fill="#1A5C00" stroke="#ffffff" strokeWidth="2" />
        </svg>

        <span className="section-label">Interactive Southern California Map</span>
        <h2 className="font-display font-semibold text-brand-dark text-2xl tracking-wide mb-2">
          100-Mile Coverage Centered in Eastvale
        </h2>
        <p className="font-body text-brand-muted text-sm max-w-md leading-relaxed mb-6">
          Explore the five 20-mile distance bands from {SERVICE_AREA_CENTER.address} across the Inland Empire,
          Orange County, Los Angeles, and San Diego.
        </p>

        <button
          type="button"
          onClick={() => setRequested(true)}
          className="font-body font-semibold text-sm bg-brand-green text-white px-6 py-3 rounded-lg hover:bg-brand-green-dk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 focus-visible:ring-offset-2 transition-colors"
        >
          Load interactive coverage map
        </button>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-brand-surface flex flex-col items-center justify-center h-full min-h-[480px] p-8 text-center gap-4">
        <p className="font-body text-brand-muted text-sm max-w-md">
          The coverage map is temporarily unavailable. Call or text {BUSINESS.phoneDisplay} to confirm your service-area fee.
        </p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="font-body font-semibold text-sm border border-brand-green text-brand-green px-5 py-2.5 rounded-lg hover:bg-white transition-colors"
        >
          Try loading map again
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[480px]">
      {loading && (
        <div className="absolute inset-0 z-10 bg-brand-surface flex items-center justify-center">
          <p className="font-body text-brand-muted text-sm">Loading interactive coverage map…</p>
        </div>
      )}
      <div
        ref={mapRef}
        className="w-full h-full min-h-[480px]"
        role="region"
        aria-label="Southern California mobile service coverage map with 20-mile rings centered in Eastvale"
      />
    </div>
  );
}
