"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, type GoogleMapsNamespace } from "@/lib/googleMaps";
import {
  formatServiceAreaFee,
  SERVICE_AREA_CENTER,
  SERVICE_RINGS,
  type ServiceRing,
} from "@/lib/serviceArea";
import { BUSINESS } from "@/lib/siteConfig";
import type { CheckedLocation } from "./ZipChecker";

const METERS_PER_MILE = 1609.344;
const GOOGLE_MAPS_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim() || "";

export interface CityCoveragePoint {
  name: string;
  lat: number;
  lng: number;
  miles: number;
  source: "driving" | "straight-line";
  ring: ServiceRing | null;
  slug?: string;
}

interface CoverageMapProps {
  serviceRings?: readonly ServiceRing[];
  cityPoints?: readonly CityCoveragePoint[];
  selectedLocation?: CheckedLocation | null;
  phoneDisplay?: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function CoverageMap({
  serviceRings = SERVICE_RINGS,
  cityPoints = [],
  selectedLocation = null,
  phoneDisplay = BUSINESS.phoneDisplay,
}: CoverageMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Map"]> | null>(null);
  const googleRef = useRef<GoogleMapsNamespace | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const advancedMarkerCtorRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const locationMarkerRef = useRef<any>(null);
  const locationInfoRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["InfoWindow"]> | null>(null);
  const circlesRef = useRef<Array<InstanceType<GoogleMapsNamespace["maps"]["Circle"]>>>([]);
  const defaultBoundsRef = useRef<unknown>(null);

  const [inView, setInView] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [mapReady, setMapReady] = useState(false);

  // Auto-load when the map container enters (or nears) the viewport — zero extra clicks.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || inView) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, [inView]);

  useEffect(() => {
    if (!inView) return;

    let active = true;
    setLoading(true);
    setLoadError(false);

    loadGoogleMaps()
      .then(async (google) => {
        if (!active || !mapRef.current) return;
        googleRef.current = google;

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
        advancedMarkerCtorRef.current = AdvancedMarkerElement;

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
        mapInstanceRef.current = map;

        // Draw subtle concentric rings as an initial visual reference;
        // they are dismissed once a customer checks a specific address or ZIP.
        const maxRingMiles = serviceRings[serviceRings.length - 1]?.maxMiles ?? 100;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let outerCircle: any = null;
        const createdCircles: Array<InstanceType<GoogleMapsNamespace["maps"]["Circle"]>> = [];

        [...serviceRings].reverse().forEach((ring) => {
          const circle = new google.maps.Circle({
            center,
            radius: ring.maxMiles * METERS_PER_MILE,
            strokeColor: ring.color,
            strokeOpacity: 0.75,
            strokeWeight: ring.maxMiles === maxRingMiles ? 2.5 : 1.5,
            fillColor: ring.fillColor,
            fillOpacity: 0.14,
            clickable: false,
            map,
          });
          createdCircles.push(circle);
          if (ring.maxMiles === maxRingMiles) outerCircle = circle;
        });
        circlesRef.current = createdCircles;

        const bounds = google.maps.LatLngBounds
          ? new google.maps.LatLngBounds()
          : null;
        bounds?.extend(center);

        const sharedInfoWindow = new google.maps.InfoWindow({ content: "" });

        // Plot cities colored by driving-distance fee band instead of circles.
        cityPoints.forEach((point) => {
          if (!point.ring) return;

          const position = { lat: point.lat, lng: point.lng };
          bounds?.extend(position);

          const milesLabel =
            point.source === "driving"
              ? `~${Math.round(point.miles)} driving mi`
              : `~${Math.round(point.miles)} mi (est.)`;
          const feeText = formatServiceAreaFee(point.ring.fee);
          const pageLink = point.slug
            ? `<div style="margin-top:4px"><a href="/service-area/${escapeHtml(point.slug)}" style="color:#1A5C00;font-weight:600;text-decoration:underline">View ${escapeHtml(point.name)} details &rarr;</a></div>`
            : "";
          const infoHtml = `<div style="font-family:Arial,sans-serif;line-height:1.4;padding:2px 4px"><strong>${escapeHtml(point.name)}</strong><br>${milesLabel} from Eastvale &middot; <strong>${escapeHtml(feeText)}</strong>${pageLink}</div>`;

          if (AdvancedMarkerElement) {
            const dot = document.createElement("div");
            dot.style.width = "12px";
            dot.style.height = "12px";
            dot.style.borderRadius = "9999px";
            dot.style.backgroundColor = point.ring.color;
            dot.style.border = "2px solid #ffffff";
            dot.style.boxShadow = "0 1px 3px rgba(0,0,0,0.35)";
            dot.style.cursor = "pointer";

            const marker = new AdvancedMarkerElement({
              position,
              map,
              title: `${point.name} — ${feeText}`,
              content: dot,
            });
            marker.addListener("click", () => {
              sharedInfoWindow.setContent?.(infoHtml);
              sharedInfoWindow.open({ anchor: marker, map });
            });
          } else if (google.maps.Marker) {
            const marker = new google.maps.Marker({
              position,
              map,
              title: `${point.name} — ${feeText}`,
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 6,
                fillColor: point.ring.color,
                fillOpacity: 0.95,
                strokeColor: "#ffffff",
                strokeWeight: 2,
              },
            });
            marker.addListener("click", () => {
              sharedInfoWindow.setContent?.(infoHtml);
              sharedInfoWindow.open(map, marker);
            });
          }
        });

        const centerInfoHtml = `<div style="font-family:Arial,sans-serif;line-height:1.35;padding:2px 4px"><strong>Service-area center</strong><br>${escapeHtml(SERVICE_AREA_CENTER.address)}</div>`;

        if (AdvancedMarkerElement) {
          const pin = document.createElement("div");
          pin.style.width = "20px";
          pin.style.height = "20px";
          pin.style.borderRadius = "9999px";
          pin.style.backgroundColor = "#1A5C00";
          pin.style.border = "3px solid #ffffff";
          pin.style.boxShadow = "0 0 0 2px #1A5C00, 0 2px 5px rgba(0,0,0,0.35)";

          const marker = new AdvancedMarkerElement({
            position: center,
            map,
            title: `Service-area center: ${SERVICE_AREA_CENTER.address}`,
            content: pin,
            zIndex: 50,
          });
          marker.addListener("click", () => {
            sharedInfoWindow.setContent?.(centerInfoHtml);
            sharedInfoWindow.open({ anchor: marker, map });
          });
        } else if (google.maps.Marker) {
          const marker = new google.maps.Marker({
            position: center,
            map,
            zIndex: 50,
            title: `Service-area center: ${SERVICE_AREA_CENTER.address}`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: "#1A5C00",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 3,
            },
          });
          marker.addListener("click", () => {
            sharedInfoWindow.setContent?.(centerInfoHtml);
            sharedInfoWindow.open(map, marker);
          });
        }

        const fitTarget =
          outerCircle?.getBounds() ??
          (bounds && cityPoints.some((p) => p.ring !== null) ? bounds : null);
        defaultBoundsRef.current = fitTarget;
        if (fitTarget) {
          map.fitBounds(fitTarget, 28);
        }
        setLoading(false);
        setMapReady(true);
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
  }, [inView, attempt, serviceRings, cityPoints]);

  // Drop/update a pin whenever the customer checks an address or ZIP on /coverage.
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !googleRef.current) return;

    const map = mapInstanceRef.current;
    const google = googleRef.current;
    const AdvancedMarkerElement = advancedMarkerCtorRef.current;

    // Clear previous customer pin & info window.
    if (locationInfoRef.current?.close) {
      locationInfoRef.current.close();
      locationInfoRef.current = null;
    }
    if (locationMarkerRef.current) {
      if (typeof locationMarkerRef.current.setMap === "function") {
        locationMarkerRef.current.setMap(null);
      } else {
        locationMarkerRef.current.map = null;
      }
      locationMarkerRef.current = null;
    }

    // Dismiss the visual reference rings while inspecting a searched address/ZIP,
    // and restore them if the search is cleared.
    circlesRef.current.forEach((circle) => {
      circle.setMap?.(selectedLocation ? null : map);
    });

    if (!selectedLocation) {
      if (defaultBoundsRef.current) {
        map.fitBounds(defaultBoundsRef.current, 28);
      }
      return;
    }

    const position = { lat: selectedLocation.lat, lng: selectedLocation.lng };
    const feeText = selectedLocation.ring
      ? formatServiceAreaFee(selectedLocation.ring.fee)
      : "Outside regular coverage — call to confirm";
    const pinColor = selectedLocation.ring?.color ?? "#7B3441";

    const milesLabel =
      selectedLocation.distanceSource === "driving"
        ? `~${Math.round(selectedLocation.distanceMiles)} driving mi`
        : `~${Math.round(selectedLocation.distanceMiles)} mi`;
    const infoWindow = new google.maps.InfoWindow({
      content: `<div style="font-family:Arial,sans-serif;line-height:1.4;padding:2px 4px"><strong>${escapeHtml(selectedLocation.label)}</strong><br>${milesLabel} from Eastvale &middot; <strong>${escapeHtml(feeText)}</strong></div>`,
    });
    locationInfoRef.current = infoWindow;

    if (AdvancedMarkerElement) {
      const pin = document.createElement("div");
      pin.style.width = "16px";
      pin.style.height = "16px";
      pin.style.borderRadius = "9999px";
      pin.style.backgroundColor = pinColor;
      pin.style.border = "3px solid #ffffff";
      pin.style.boxShadow = "0 2px 6px rgba(0,0,0,0.4)";

      const marker = new AdvancedMarkerElement({
        position,
        map,
        title: selectedLocation.label,
        content: pin,
      });
      marker.addListener("click", () => infoWindow.open({ anchor: marker, map }));
      infoWindow.open({ anchor: marker, map });
      locationMarkerRef.current = marker;
    } else if (google.maps.Marker) {
      const marker = new google.maps.Marker({
        position,
        map,
        title: selectedLocation.label,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: pinColor,
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3,
        },
      });
      marker.addListener("click", () => infoWindow.open(map, marker));
      infoWindow.open(map, marker);
      locationMarkerRef.current = marker;
    }

    if (google.maps.LatLngBounds) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend({ lat: SERVICE_AREA_CENTER.lat, lng: SERVICE_AREA_CENTER.lng });
      bounds.extend(position);
      map.fitBounds(bounds, 72);
    } else if (map.panTo) {
      map.panTo(position);
    }
  }, [mapReady, selectedLocation]);

  if (loadError) {
    return (
      <div
        ref={containerRef}
        className="bg-brand-surface flex flex-col items-center justify-center h-full min-h-[480px] p-8 text-center gap-4"
      >
        <p className="font-body text-brand-muted text-sm max-w-md">
          The coverage map is temporarily unavailable. Call or text {phoneDisplay} to confirm your service-area fee.
        </p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="font-body font-semibold text-sm border border-brand-green text-brand-green px-5 py-2.5 rounded-lg hover:bg-brand-canvas transition-colors"
        >
          Try loading map again
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[480px]">
      {loading && (
        <div className="absolute inset-0 z-10 bg-brand-surface flex items-center justify-center">
          <p className="font-body text-brand-muted text-sm">Loading interactive coverage map…</p>
        </div>
      )}
      <div
        ref={mapRef}
        className="w-full h-full min-h-[480px] text-brand-ink [color-scheme:light]"
        role="region"
        aria-label="Southern California mobile service coverage map with reference distance rings and cities colored by driving-distance fee band from Eastvale"
      />
    </div>
  );
}
