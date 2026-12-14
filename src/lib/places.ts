/**
 * Address autocomplete.
 *
 * Uses Google Places (New) when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set, otherwise the free
 * Photon geocoder (OpenStreetMap data, no key). Results are limited to Ghana.
 */

export interface PlaceSuggestion {
  id: string;
  /** Main line, e.g. "East Legon". */
  title: string;
  /** Second line, e.g. "Accra, Greater Accra". */
  subtitle: string;
  /** Full text to put in the field. */
  label: string;
  street?: string;
  city?: string;
  postCode?: string;
  latitude?: number;
  longitude?: number;
  /** Google only: coordinates come from a second lookup. */
  googlePlaceId?: string;
}

const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
const COUNTRY = "gh";
// Ghana: west, south, east, north.
const GHANA_BBOX = "-3.26,4.74,1.20,11.17";
// Accra, used to rank nearby places first.
const BIAS = { lat: 5.6037, lng: -0.187 };

let session = "";
function sessionToken() {
  if (!session) session = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return session;
}

const uniq = (parts: (string | undefined)[]) => {
  const out: string[] = [];
  for (const p of parts) {
    const v = p?.trim();
    if (v && !out.some((o) => o.toLowerCase() === v.toLowerCase())) out.push(v);
  }
  return out;
};

interface PhotonProps {
  osm_id?: number;
  osm_type?: string;
  name?: string;
  housenumber?: string;
  street?: string;
  postcode?: string;
  district?: string;
  locality?: string;
  city?: string;
  county?: string;
  state?: string;
}

async function photon(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=8&lang=en` +
    `&bbox=${GHANA_BBOX}&lat=${BIAS.lat}&lon=${BIAS.lng}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  const data = (await res.json()) as {
    features?: { properties: PhotonProps; geometry: { coordinates: [number, number] } }[];
  };
  const seen = new Set<string>();
  const out: PlaceSuggestion[] = [];
  for (const f of data.features ?? []) {
    const p = f.properties;
    const street = uniq([p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street])[0];
    const title = p.name || street || p.district || p.locality || p.city || "";
    if (!title) continue;
    const rest = uniq([p.name ? street : undefined, p.district, p.locality, p.city, p.state]).filter(
      (v) => v.toLowerCase() !== title.toLowerCase(),
    );
    const subtitle = rest.join(", ");
    const label = [title, ...rest.filter((v) => v !== p.state)].join(", ");
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `${p.osm_type ?? "x"}${p.osm_id ?? out.length}`,
      title,
      subtitle,
      label,
      street,
      city: p.city || p.locality || p.county,
      postCode: p.postcode,
      latitude: f.geometry.coordinates[1],
      longitude: f.geometry.coordinates[0],
    });
  }
  return out.slice(0, 6);
}

async function google(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": GOOGLE_KEY },
    body: JSON.stringify({
      input: query,
      includedRegionCodes: [COUNTRY],
      languageCode: "en",
      sessionToken: sessionToken(),
      locationBias: { circle: { center: { latitude: BIAS.lat, longitude: BIAS.lng }, radius: 50000 } },
    }),
  });
  if (!res.ok) throw new Error(`Places ${res.status}`);
  const data = (await res.json()) as {
    suggestions?: {
      placePrediction?: {
        placeId: string;
        text?: { text: string };
        structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
      };
    }[];
  };
  return (data.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => !!p)
    .slice(0, 6)
    .map((p) => {
      const title = p.structuredFormat?.mainText?.text || p.text?.text || "";
      const subtitle = (p.structuredFormat?.secondaryText?.text || "").replace(/,?\s*Ghana$/i, "");
      return {
        id: p.placeId,
        googlePlaceId: p.placeId,
        title,
        subtitle,
        label: (p.text?.text || title).replace(/,?\s*Ghana$/i, ""),
        city: subtitle.split(",")[0]?.trim() || undefined,
      };
    });
}

/** Suggestions for what the user has typed so far. Empty under 3 characters. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  if (GOOGLE_KEY) {
    try {
      return await google(q, signal);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") throw e;
      // Key missing an API or over quota: fall back to the free geocoder.
    }
  }
  return photon(q, signal);
}

/** Fills in coordinates for a Google suggestion. Photon suggestions already have them. */
export async function resolvePlace(place: PlaceSuggestion): Promise<PlaceSuggestion> {
  if (place.latitude !== undefined || !place.googlePlaceId || !GOOGLE_KEY) return place;
  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${place.googlePlaceId}?sessionToken=${sessionToken()}`,
      { headers: { "X-Goog-Api-Key": GOOGLE_KEY, "X-Goog-FieldMask": "location,postalAddress" } },
    );
    session = "";
    if (!res.ok) return place;
    const d = (await res.json()) as {
      location?: { latitude: number; longitude: number };
      postalAddress?: { postalCode?: string; locality?: string; addressLines?: string[] };
    };
    return {
      ...place,
      latitude: d.location?.latitude,
      longitude: d.location?.longitude,
      postCode: d.postalAddress?.postalCode || place.postCode,
      city: d.postalAddress?.locality || place.city,
      street: d.postalAddress?.addressLines?.[0] || place.street,
    };
  } catch {
    return place;
  }
}

/** Nearest address for a map point (free Photon reverse geocoder). Falls back to coordinates. */
export async function reversePlace(latitude: number, longitude: number, signal?: AbortSignal): Promise<PlaceSuggestion> {
  const fallback: PlaceSuggestion = {
    id: `${latitude},${longitude}`,
    title: "Pinned location",
    subtitle: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
    label: `Pinned location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
    latitude,
    longitude,
  };
  try {
    const res = await fetch(`https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}&lang=en&limit=1`, { signal });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { features?: { properties: PhotonProps }[] };
    const p = data.features?.[0]?.properties;
    if (!p) return fallback;
    const street = uniq([p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street])[0];
    const parts = uniq([p.name, street, p.district, p.locality, p.city]);
    if (!parts.length) return fallback;
    return {
      ...fallback,
      title: parts[0],
      subtitle: parts.slice(1).join(", "),
      label: parts.join(", "),
      street,
      city: p.city || p.locality || p.county,
      postCode: p.postcode,
    };
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    return fallback;
  }
}
