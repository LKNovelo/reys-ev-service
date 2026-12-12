export interface GoogleMapsNamespace {
  maps: {
    Map: new (element: HTMLElement, options: Record<string, unknown>) => {
      fitBounds: (bounds: unknown, padding?: number) => void;
      panTo?: (latLng: { lat: number; lng: number }) => void;
    };
    Circle: new (options: Record<string, unknown>) => {
      getBounds: () => unknown;
      setMap?: (map: unknown) => void;
    };
    LatLngBounds?: new () => {
      extend: (point: { lat: number; lng: number }) => void;
    };
    Geocoder?: new () => {
      geocode: (
        request: Record<string, unknown>,
        callback: (
          results: Array<{
            formatted_address?: string;
            geometry?: {
              location?: { lat: () => number; lng: () => number };
            };
          }> | null,
          status: string
        ) => void
      ) => void;
    };
    InfoWindow: new (options: { content: string }) => {
      open: (optionsOrMap: unknown, anchor?: unknown) => void;
      close?: () => void;
      setContent?: (content: string) => void;
    };
    Marker?: new (options: Record<string, unknown>) => {
      addListener: (event: string, handler: () => void) => void;
      setMap?: (map: unknown) => void;
    };
    SymbolPath: { CIRCLE: unknown };
    importLibrary?: (name: string) => Promise<{
      AdvancedMarkerElement?: new (options: Record<string, unknown>) => {
        addListener: (event: string, handler: () => void) => void;
        map?: unknown;
      };
    }>;
    marker?: {
      AdvancedMarkerElement?: new (options: Record<string, unknown>) => {
        addListener: (event: string, handler: () => void) => void;
        map?: unknown;
      };
    };
  };
}

declare global {
  interface Window {
    google?: GoogleMapsNamespace;
  }
}

let googleMapsPromise: Promise<GoogleMapsNamespace> | null = null;

export function loadGoogleMaps(): Promise<GoogleMapsNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps is only available in the browser."));
  }

  if (window.google?.maps) {
    return Promise.resolve(window.google);
  }

  if (googleMapsPromise) return googleMapsPromise;

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return Promise.reject(new Error("Google Maps is not configured."));
  }

  googleMapsPromise = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    const existingScript = document.getElementById("google-maps-script") as HTMLScriptElement | null;

    const handleLoad = () => {
      if (window.google?.maps) resolve(window.google);
      else reject(new Error("Google Maps did not initialize."));
    };

    const handleError = () => {
      const el = document.getElementById("google-maps-script");
      if (el) el.remove();
      reject(new Error("Google Maps failed to load."));
    };

    if (existingScript) {
      existingScript.addEventListener("load", handleLoad, { once: true });
      existingScript.addEventListener("error", handleError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&v=weekly&libraries=marker`;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    document.head.appendChild(script);
  }).catch((err) => {
    googleMapsPromise = null;
    throw err;
  });

  return googleMapsPromise;
}
