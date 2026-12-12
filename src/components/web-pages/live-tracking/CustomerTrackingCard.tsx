"use client";

import * as React from "react";
import { CheckCircle2, Clock, Loader2, MapPin, Navigation, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  setDestinationAction,
  type IBookingTrackingView,
} from "@/helpers/next-fetch/apiActions/trackingActions";
import { LiveMap } from "./LiveMap";
import {
  formatDistance,
  formatEta,
  geolocationError,
  useBookingTracking,
} from "./useBookingTracking";

function timeAgo(iso?: string | null) {
  if (!iso) return "";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.round(seconds / 60)} min ago`;
}

/** The customer's live view of their professional's trip (on-site jobs). */
export function CustomerTrackingCard({
  bookingId,
  socketUrl,
  initialTracking,
}: {
  bookingId: string;
  socketUrl?: string;
  initialTracking: IBookingTrackingView | null;
}) {
  const { tracking, setTracking } = useBookingTracking(bookingId, socketUrl, initialTracking);
  const [pinning, setPinning] = React.useState(false);
  const [, forceTick] = React.useState(0);

  // Refresh the "updated Xs ago" label.
  React.useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 10000);
    return () => clearInterval(id);
  }, []);

  if (!tracking?.isOnSite) return null;
  const relevant = tracking.canTrack || tracking.status === "EN_ROUTE" || tracking.status === "ARRIVED";
  if (!relevant) return null;

  const name = tracking.artisan?.name || "Your professional";
  const enRoute = tracking.status === "EN_ROUTE";

  const pinMyLocation = () => {
    if (!("geolocation" in navigator)) {
      toast.error("This browser can't share location.");
      return;
    }
    setPinning(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await setDestinationAction(bookingId, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setPinning(false);
        if (!res.success || !res.data) {
          toast.error(res.message || "Couldn't save the meeting point");
          return;
        }
        setTracking(res.data);
        toast.success("Meeting point saved. Your professional will see it.");
      },
      (error) => {
        setPinning(false);
        toast.error(geolocationError(error));
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <div className="rounded-3xl border border-line bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-3">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold text-title">
          <Navigation className="h-4 w-4 text-primary" />
          Live tracking
        </h3>
        {enRoute && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            On the way
          </span>
        )}
      </div>

      {enRoute ? (
        <div className="mt-4 space-y-3">
          <LiveMap pro={tracking.lastLocation} destination={tracking.destination} />
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-[10px] bg-smoke px-3 py-2">
              <dt className="flex items-center gap-1 text-[11px] text-muted">
                <Clock className="h-3 w-3" /> Estimated arrival
              </dt>
              <dd className="truncate font-display text-lg font-semibold text-title">{formatEta(tracking.etaMinutes)}</dd>
            </div>
            <div className="rounded-[10px] bg-smoke px-3 py-2">
              <dt className="flex items-center gap-1 text-[11px] text-muted">
                <MapPin className="h-3 w-3" /> Distance
              </dt>
              <dd className="truncate font-display text-lg font-semibold text-title">{formatDistance(tracking.distanceKm)}</dd>
            </div>
          </dl>
          <p className="text-xs text-copy">
            {name} is heading to you.
            {tracking.lastLocation?.updatedAt ? ` Updated ${timeAgo(tracking.lastLocation.updatedAt)}.` : ""}{" "}
            ETA is an estimate based on distance and travel speed.
          </p>
        </div>
      ) : tracking.status === "ARRIVED" ? (
        <div className="mt-4 flex items-start gap-3 rounded-[14px] bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">{name} has arrived.</p>
            {tracking.arrivedAt && (
              <p className="text-xs text-emerald-700">
                at {new Date(tracking.arrivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-copy">
          When {name} sets off, you&apos;ll get a notification and can follow their trip and arrival time here.
        </p>
      )}

      {tracking.canTrack && tracking.destination?.source !== "CUSTOMER" && (
        <div className="mt-4 rounded-[14px] border border-dashed border-line p-3">
          <p className="text-xs text-copy">
            {tracking.destination
              ? "Is the job somewhere else right now? Pin your current location as the meeting point."
              : "The job has no map location yet. Pin your current location so we can show the arrival time."}
          </p>
          <button
            type="button"
            onClick={pinMyLocation}
            disabled={pinning}
            className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] border border-line bg-white px-3 py-2 text-xs font-semibold text-title transition-colors hover:border-primary hover:text-primary disabled:opacity-50 cursor-pointer"
          >
            {pinning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
            Use my current location
          </button>
        </div>
      )}

      <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
        Tracking is shared by the professional only for this trip and switches off when they arrive.
      </p>
    </div>
  );
}
