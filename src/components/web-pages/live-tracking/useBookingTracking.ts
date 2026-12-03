"use client";

import * as React from "react";
import type { Socket } from "socket.io-client";
import { acquireChatSocket } from "@/lib/chat-socket";
import type { IBookingTrackingView } from "@/helpers/next-fetch/apiActions/trackingActions";

/** Must match the backend's TRACKING_EVENTS. */
export const TRACKING_EVENTS = {
  UPDATE: "tracking:update",
  LOCATION: "tracking:location",
} as const;

/**
 * Live tracking state for one booking. Uses the same authenticated socket as
 * chat (the backend sends tracking:update to each participant's user room).
 */
export function useBookingTracking(
  bookingId: string,
  socketUrl: string | undefined,
  initial: IBookingTrackingView | null,
) {
  const [tracking, setTracking] = React.useState<IBookingTrackingView | null>(initial);
  const [connected, setConnected] = React.useState(false);
  const socketRef = React.useRef<Socket | null>(null);

  React.useEffect(() => {
    if (!socketUrl) return;
    const { socket, release } = acquireChatSocket(socketUrl);
    socketRef.current = socket;

    const onUpdate = (view: IBookingTrackingView) => {
      if (view?.bookingId === bookingId) setTracking(view);
    };
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on(TRACKING_EVENTS.UPDATE, onUpdate);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    // The shared socket may already be connected (no "connect" event then).
    const initial = setTimeout(() => setConnected(socket.connected), 0);
    return () => {
      clearTimeout(initial);
      socket.off(TRACKING_EVENTS.UPDATE, onUpdate);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socketRef.current = null;
      release();
    };
  }, [bookingId, socketUrl]);

  return { tracking, setTracking, connected, socketRef };
}

export function formatEta(minutes: number | null | undefined) {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatDistance(km: number | null | undefined) {
  if (km === null || km === undefined) return "—";
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export function geolocationError(error: GeolocationPositionError | Error) {
  if ("code" in error) {
    if (error.code === 1) return "Location permission was denied. Allow location access in your browser settings to share your trip.";
    if (error.code === 2) return "Your location isn't available right now. Check that GPS/location services are on.";
    if (error.code === 3) return "Getting your location took too long. Please try again.";
  }
  return error.message || "Couldn't get your location.";
}
