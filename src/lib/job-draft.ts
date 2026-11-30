/**
 * A job draft prepared by the Nutsumo Assistant, carried to the post-job page
 * in the URL (?draft=...) so the wizard renders pre-filled on the server.
 */
export interface AssistantJobDraft {
  title: string;
  description: string;
  categoryId?: string;
  categoryName?: string;
  serviceId?: string;
  serviceName?: string;
  location?: string;
  preferredDate?: string;
  budget?: number;
}

const toBase64Url = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (value: string) => {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
};

export function encodeJobDraft(draft: AssistantJobDraft): string {
  return toBase64Url(JSON.stringify(draft));
}

const str = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : undefined;
const id = (value: unknown) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value) ? value : undefined;

/** Parses untrusted ?draft= input; returns null when it isn't a usable draft. */
export function decodeJobDraft(value: string | undefined | null): AssistantJobDraft | null {
  if (!value || value.length > 12_000) return null;
  try {
    const raw = JSON.parse(fromBase64Url(value)) as Record<string, unknown>;
    const title = str(raw.title, 120);
    const description = str(raw.description, 4000);
    if (!title || !description) return null;
    const budget = Number(raw.budget);
    const date = str(raw.preferredDate, 10);
    return {
      title,
      description,
      categoryId: id(raw.categoryId),
      categoryName: str(raw.categoryName, 120),
      serviceId: id(raw.serviceId),
      serviceName: str(raw.serviceName, 120),
      location: str(raw.location, 120),
      preferredDate: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
      budget: Number.isFinite(budget) && budget > 0 ? Math.round(budget) : undefined,
    };
  } catch {
    return null;
  }
}
