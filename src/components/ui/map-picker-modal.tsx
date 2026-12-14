"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { Crosshair, Loader2, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { reversePlace, type PlaceSuggestion } from "@/lib/places";

const ACCRA = { latitude: 5.6037, longitude: -0.187 };

/**
 * Full-screen map to pin an exact spot, for places with no registered address.
 * The pin stays in the middle; the user drags the map under it.
 */
export function MapPickerModal({
  open,
  initial,
  onClose,
  onConfirm,
}: {
  open: boolean;
  initial?: { latitude: number; longitude: number };
  onClose: () => void;
  onConfirm: (place: PlaceSuggestion) => void;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<Leaflet.Map | null>(null);
  const [center, setCenter] = React.useState(initial ?? ACCRA);
  const [place, setPlace] = React.useState<PlaceSuggestion | null>(null);
  const [looking, setLooking] = React.useState(false);
  const [locating, setLocating] = React.useState(false);

  const locate = React.useCallback((quiet = false) => {
    if (!navigator.geolocation) {
      if (!quiet) toast.error("This browser cannot share a location");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        mapRef.current?.setView([pos.coords.latitude, pos.coords.longitude], 17);
      },
      () => {
        setLocating(false);
        if (!quiet) toast.error("Location permission was blocked", { description: "Drag the map to your spot instead." });
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }, []);

  // Build the map each time the dialog opens.
  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;
      const start = initial ?? ACCRA;
      const map = L.map(containerRef.current, { zoomControl: true, attributionControl: true }).setView(
        [start.latitude, start.longitude],
        initial ? 17 : 13,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
      map.on("moveend", () => {
        const c = map.getCenter();
        setCenter({ latitude: c.lat, longitude: c.lng });
      });
      mapRef.current = map;
      setCenter(start);
      if (!initial) locate(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Address under the pin, once the map stops moving.
  React.useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLooking(true);
      reversePlace(center.latitude, center.longitude, ctrl.signal)
        .then(setPlace)
        .catch(() => {})
        .finally(() => {
          if (!ctrl.signal.aborted) setLooking(false);
        });
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [center, open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  // Portal: the field may sit inside a <label>, which would steal clicks on the map.
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Pin your location on the map">
      <div className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white sm:h-[80vh] sm:max-w-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <p className="text-sm font-bold text-title">Pin your exact location</p>
            <p className="text-xs text-muted">Drag the map so the pin sits on your spot</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-slate-100"
          >
            <X className="h-5 w-5 text-title" />
          </button>
        </div>

        <div className="relative flex-1">
          <div ref={containerRef} className="absolute inset-0" />
          {/* The pin's tip marks the map centre. */}
          <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center">
            <MapPin className="-mt-10 h-10 w-10 fill-primary text-white drop-shadow-md" strokeWidth={1.6} />
          </div>
          <button
            type="button"
            onClick={() => locate()}
            className="absolute bottom-4 right-4 z-[500] inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-title shadow-lg hover:bg-slate-50"
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Crosshair className="h-4 w-4 text-primary" />}
            Use my current location
          </button>
        </div>

        <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <MapPin className="h-4 w-4 text-primary" />
            </span>
            <div className="min-w-0">
              {looking && !place ? (
                <p className="text-sm text-muted">Finding address…</p>
              ) : (
                <>
                  <p className="truncate text-sm font-semibold text-title">{place?.title ?? "Pinned location"}</p>
                  <p className="truncate text-xs text-muted">{place?.subtitle || "Your pro will come to this exact spot"}</p>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={looking}
            onClick={() =>
              onConfirm({
                ...(place ?? { id: "pin", title: "Pinned location", subtitle: "", label: "Pinned location" }),
                latitude: center.latitude,
                longitude: center.longitude,
              })
            }
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-primary-hover disabled:opacity-60"
          >
            Use this location
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
