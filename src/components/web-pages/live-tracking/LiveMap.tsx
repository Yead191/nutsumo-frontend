"use client";

import * as React from "react";
import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import type { ILatLng } from "@/helpers/next-fetch/apiActions/trackingActions";

/**
 * Small OpenStreetMap view with the professional's position and the job
 * destination. Leaflet is loaded on the client only (it needs `window`).
 */
export function LiveMap({
  pro,
  destination,
  className,
}: {
  pro: ILatLng | null;
  destination: ILatLng | null;
  className?: string;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<Leaflet.Map | null>(null);
  const leafletRef = React.useRef<typeof Leaflet | null>(null);
  const proMarker = React.useRef<Leaflet.Marker | null>(null);
  const destMarker = React.useRef<Leaflet.Marker | null>(null);
  const line = React.useRef<Leaflet.Polyline | null>(null);
  const fittedOnce = React.useRef(false);
  const [ready, setReady] = React.useState(false);

  // Create the map once.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;
      const start = pro || destination || { lat: 5.6037, lng: -0.187 }; // Accra
      const map = L.map(containerRef.current, {
        zoomControl: true,
        attributionControl: true,
      }).setView([start.lat, start.lng], 14);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      proMarker.current = null;
      destMarker.current = null;
      line.current = null;
      fittedOnce.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep markers in sync with the latest positions.
  React.useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    const dot = (className: string) =>
      L.divIcon({
        className: "",
        html: `<span class="${className}"></span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

    if (pro) {
      if (!proMarker.current) {
        proMarker.current = L.marker([pro.lat, pro.lng], {
          icon: dot(
            "block h-[22px] w-[22px] rounded-full border-[3px] border-white bg-[#0D56D6] shadow-[0_0_0_6px_rgba(13,86,214,0.25)]",
          ),
          title: "Professional",
        }).addTo(map);
      } else {
        proMarker.current.setLatLng([pro.lat, pro.lng]);
      }
    } else if (proMarker.current) {
      proMarker.current.remove();
      proMarker.current = null;
    }

    if (destination) {
      if (!destMarker.current) {
        destMarker.current = L.marker([destination.lat, destination.lng], {
          icon: dot(
            "block h-[22px] w-[22px] rounded-full border-[3px] border-white bg-[#FA951F] shadow-md",
          ),
          title: "Job location",
        }).addTo(map);
      } else {
        destMarker.current.setLatLng([destination.lat, destination.lng]);
      }
    } else if (destMarker.current) {
      destMarker.current.remove();
      destMarker.current = null;
    }

    if (pro && destination) {
      const pts: [number, number][] = [
        [pro.lat, pro.lng],
        [destination.lat, destination.lng],
      ];
      if (!line.current) {
        line.current = L.polyline(pts, {
          color: "#0D56D6",
          weight: 3,
          dashArray: "6 8",
          opacity: 0.7,
        }).addTo(map);
      } else {
        line.current.setLatLngs(pts);
      }
      if (!fittedOnce.current) {
        map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
        fittedOnce.current = true;
      }
    } else {
      line.current?.remove();
      line.current = null;
      const focus = pro || destination;
      if (focus) map.panTo([focus.lat, focus.lng]);
    }
  }, [ready, pro, destination]);

  return (
    <div
      ref={containerRef}
      className={className ?? "h-72 w-full overflow-hidden rounded-[14px] border border-line"}
      role="img"
      aria-label="Map showing the professional's live position and the job location"
    />
  );
}
