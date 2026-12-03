"use server";

import { nextFetch, type FetchResponse } from "../core/NextFetch";

export type TripStatus = "IDLE" | "EN_ROUTE" | "ARRIVED" | "ENDED";

export interface ILatLng {
  lat: number;
  lng: number;
}

export interface ITrackingPoint extends ILatLng {
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
  updatedAt: string;
}

/** Live tracking state for an on-site booking (see backend booking.tracking.ts). */
export interface IBookingTrackingView {
  bookingId: string;
  status: TripStatus;
  isOnSite: boolean;
  canTrack: boolean;
  startedAt: string | null;
  arrivedAt: string | null;
  endedAt: string | null;
  lastLocation: ITrackingPoint | null;
  destination: (ILatLng & { source: "JOB" | "CUSTOMER" }) | null;
  distanceKm: number | null;
  etaMinutes: number | null;
  artisan?: { _id: string; name?: string; image?: string };
}

export interface ITrackingPointInput extends ILatLng {
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

type R = Promise<FetchResponse<IBookingTrackingView>>;

export async function getTrackingAction(bookingId: string): R {
  return nextFetch<IBookingTrackingView>(`/booking/${bookingId}/tracking`, {
    method: "GET",
    cache: "no-store",
  });
}

export async function startTripAction(bookingId: string, point: ITrackingPointInput): R {
  return nextFetch<IBookingTrackingView>(`/booking/${bookingId}/tracking/start`, {
    method: "POST",
    body: point,
  });
}

/** REST fallback; the socket event `tracking:location` is used when connected. */
export async function updateLocationAction(bookingId: string, point: ITrackingPointInput): R {
  return nextFetch<IBookingTrackingView>(`/booking/${bookingId}/tracking/location`, {
    method: "PATCH",
    body: point,
  });
}

export async function markArrivedAction(bookingId: string): R {
  return nextFetch<IBookingTrackingView>(`/booking/${bookingId}/tracking/arrive`, {
    method: "POST",
  });
}

export async function stopTripAction(bookingId: string): R {
  return nextFetch<IBookingTrackingView>(`/booking/${bookingId}/tracking/stop`, {
    method: "POST",
  });
}

export async function setDestinationAction(bookingId: string, point: ILatLng): R {
  return nextFetch<IBookingTrackingView>(`/booking/${bookingId}/tracking/destination`, {
    method: "PATCH",
    body: point,
  });
}
