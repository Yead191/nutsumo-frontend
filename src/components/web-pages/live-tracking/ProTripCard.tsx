"use client";

import * as React from "react";
import { Loader2, MapPin, Navigation, Square, CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  getTrackingAction,
  markArrivedAction,
  startTripAction,
  stopTripAction,
  updateLocationAction,
  type IBookingTrackingView,
  type ITrackingPointInput,
} from "@/helpers/next-fetch/apiActions/trackingActions";
import { LiveMap } from "./LiveMap";
import {
  TRACKING_EVENTS,
  formatDistance,
  formatEta,
  geolocationError,
  useBookingTracking,
} from "./useBookingTracking";

/** Send at most one point every few seconds. */
const SEND_INTERVAL_MS = 5000;

const toPoint = (pos: GeolocationPosition): ITrackingPointInput => ({
  lat: pos.coords.latitude,
  lng: pos.coords.longitude,
  accuracy: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null,
  heading: Number.isFinite(pos.coords.heading ?? NaN) ? pos.coords.heading : null,
  speed: Number.isFinite(pos.coords.speed ?? NaN) ? pos.coords.speed : null,
});

const getPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("This browser can't share location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
    });
  });

/**
 * The professional's "I'm on my way" control for an on-site booking.
 * Location is shared only after they press the button and the browser grants
 * permission, and only while this page is open.
 */
export function ProTripCard({
  bookingId,
  socketUrl,
}: {
  bookingId: string;
  socketUrl?: string;
}) {
  const { tracking, setTracking, connected, socketRef } = useBookingTracking(
    bookingId,
    socketUrl,
    null,
  );
  const [loaded, setLoaded] = React.useState(false);
  const [busy, setBusy] = React.useState<"start" | "arrive" | "stop" | null>(null);
  const [sharing, setSharing] = React.useState(false);
  const [myPoint, setMyPoint] = React.useState<ITrackingPointInput | null>(null);
  const watchId = React.useRef<number | null>(null);
  const lastSent = React.useRef(0);

  React.useEffect(() => {
    getTrackingAction(bookingId).then((res) => {
      if (res.success && res.data) setTracking(res.data);
      setLoaded(true);
    });
  }, [bookingId, setTracking]);

  const stopWatching = React.useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setSharing(false);
  }, []);

  React.useEffect(() => stopWatching, [stopWatching]);

  // The server ends the trip (arrived nearby / work started): stop the GPS.
  React.useEffect(() => {
    if (tracking && tracking.status !== "EN_ROUTE" && watchId.current !== null) {
      stopWatching();
      if (tracking.status === "ARRIVED") toast.success("Arrived. Location sharing stopped.");
    }
  }, [tracking, stopWatching]);

  const send = React.useCallback(
    (point: ITrackingPointInput) => {
      const now = Date.now();
      if (now - lastSent.current < SEND_INTERVAL_MS) return;
      lastSent.current = now;
      const socket = socketRef.current;
      if (socket?.connected) {
        socket
          .timeout(8000)
          .emit(
            TRACKING_EVENTS.LOCATION,
            { bookingId, ...point },
            (err: Error | null, res?: { ok: boolean; data?: IBookingTrackingView; message?: string }) => {
              if (!err && res?.ok && res.data) setTracking(res.data);
            },
          );
      } else {
        updateLocationAction(bookingId, point).then((res) => {
          if (res.success && res.data) setTracking(res.data);
        });
      }
    },
    [bookingId, setTracking, socketRef],
  );

  const watch = React.useCallback(() => {
    if (watchId.current !== null) return;
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const point = toPoint(pos);
        setMyPoint(point);
        send(point);
      },
      (error) => {
        toast.error(geolocationError(error));
        stopWatching();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    setSharing(true);
  }, [send, stopWatching]);

  const start = async () => {
    setBusy("start");
    try {
      const pos = await getPosition();
      const point = toPoint(pos);
      setMyPoint(point);
      const res = await startTripAction(bookingId, point);
      if (!res.success || !res.data) {
        toast.error(res.message || "Couldn't start sharing your location");
        return;
      }
      setTracking(res.data);
      lastSent.current = Date.now();
      watch();
      toast.success("Your client can now follow your trip live.");
    } catch (error) {
      toast.error(geolocationError(error as GeolocationPositionError));
    } finally {
      setBusy(null);
    }
  };

  const resume = () => {
    watch();
    toast.success("Location sharing resumed.");
  };

  const arrive = async () => {
    setBusy("arrive");
    const res = await markArrivedAction(bookingId);
    setBusy(null);
    if (!res.success || !res.data) {
      toast.error(res.message || "Couldn't mark as arrived");
      return;
    }
    stopWatching();
    setTracking(res.data);
    toast.success("Your client was told you've arrived.");
  };

  const stop = async () => {
    setBusy("stop");
    const res = await stopTripAction(bookingId);
    setBusy(null);
    stopWatching();
    if (res.success && res.data) setTracking(res.data);
    toast.message("Location sharing stopped.");
  };

  if (!loaded) return null;
  if (!tracking?.isOnSite || !tracking.canTrack) return null;

  const enRoute = tracking.status === "EN_ROUTE";
  const proPoint = myPoint ?? tracking.lastLocation;

  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-display text-base font-semibold text-title">
            <Navigation className="h-4 w-4 shrink-0 text-primary" />
            Trip to the client
          </p>
          <p className="mt-1 text-xs text-muted">
            {enRoute
              ? sharing
                ? "Sharing your live location with the client."
                : "Your trip is open but your location isn't being sent from this device."
              : tracking.status === "ARRIVED"
                ? "You've arrived. Location sharing is off."
                : "Heading to the job? Let the client follow your trip."}
          </p>
        </div>
        {enRoute && sharing && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Live
          </span>
        )}
      </div>

      {enRoute && (
        <>
          <div className="mt-4">
            <LiveMap pro={proPoint} destination={tracking.destination} className="h-56 w-full overflow-hidden rounded-[14px] border border-line" />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-[10px] bg-smoke px-3 py-2">
              <dt className="text-[11px] text-muted">ETA</dt>
              <dd className="font-semibold text-title">{formatEta(tracking.etaMinutes)}</dd>
            </div>
            <div className="rounded-[10px] bg-smoke px-3 py-2">
              <dt className="text-[11px] text-muted">Distance</dt>
              <dd className="font-semibold text-title">{formatDistance(tracking.distanceKm)}</dd>
            </div>
          </dl>
          {!tracking.destination && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
              The job has no map location yet, so ETA isn&apos;t available. The client can pin it from their booking page.
            </p>
          )}
          {!connected && sharing && (
            <p className="mt-2 text-[11px] text-amber-700">Reconnecting… updates are sent over a slower fallback.</p>
          )}
        </>
      )}

      <div className="mt-4 space-y-2">
        {!enRoute ? (
          <button
            type="button"
            onClick={start}
            disabled={busy !== null}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
          >
            {busy === "start" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Navigation className="h-4 w-4 shrink-0" />}
            {tracking.status === "ARRIVED" ? "Start a new trip" : "I'm on my way: share live location"}
          </button>
        ) : (
          <>
            {!sharing && (
              <button
                type="button"
                onClick={resume}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-hover cursor-pointer"
              >
                <Navigation className="h-4 w-4 shrink-0" /> Resume sharing from this device
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={arrive}
                disabled={busy !== null}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] bg-emerald-600 px-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {busy === "arrive" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                I&apos;ve arrived
              </button>
              <button
                type="button"
                onClick={stop}
                disabled={busy !== null}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-line px-2 bg-white text-sm font-semibold text-title transition-colors hover:border-primary disabled:opacity-50 cursor-pointer"
              >
                {busy === "stop" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-3.5 w-3.5" />}
                Stop sharing
              </button>
            </div>
          </>
        )}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
        Only this client sees your position, and only during this trip. Sharing stops when you arrive, start work or press stop. Keep this page open while travelling.
      </p>
    </section>
  );
}
