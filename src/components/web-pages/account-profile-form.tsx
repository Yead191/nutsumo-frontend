"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, TextField } from "@/components/ui/field";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { UserAvatar } from "@/components/shared/user-avatar";
import { PhoneInput, isValidPhone } from "@/components/shared/PhoneInput";
import { getImageUrl } from "@/lib/getImageUrl";
import { getMyProfile, updateUserProfile } from "@/helpers/next-fetch/apiActions/profileActions";

interface ProfileState {
  name: string;
  email: string;
  phone: string;
  location: string;
  postCode: string;
  latitude?: number;
  longitude?: number;
  image?: string;
}

const EMPTY: ProfileState = { name: "", email: "", phone: "", location: "", postCode: "" };

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** The signed-in customer's own profile: photo, name, phone and service address. */
export function AccountProfileForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProfileState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  // The phone as loaded: an old number saved without a country code may stay as it is.
  const [savedPhone, setSavedPhone] = useState("");

  const set = <K extends keyof ProfileState>(key: K, value: ProfileState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    let alive = true;
    getMyProfile()
      .then((res) => {
        if (!alive) return;
        if (!res?.success || !res.data) {
          setLoadError(res?.message || "Couldn't load your profile.");
          return;
        }
        const u = res.data as Record<string, unknown>;
        setSavedPhone(String(u.phone ?? u.contact ?? ""));
        setForm({
          name: String(u.name ?? ""),
          email: String(u.email ?? ""),
          phone: String(u.phone ?? u.contact ?? ""),
          location: String(u.location ?? ""),
          postCode: String(u.postCode ?? ""),
          image: getImageUrl(u.image),
        });
      })
      .catch(() => alive && setLoadError("Couldn't load your profile."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function onPhotoPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("Keep the photo under 5 MB.");
      return;
    }
    setPhotoError("");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function resetPhoto() {
    setPhoto(null);
    setPreview(null);
  }

  async function submitProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = form.name.trim();
    if (name.length < 2) {
      toast.error("Enter your full name.");
      return;
    }
    const phone = form.phone.trim();
    if (phone && phone !== savedPhone && !isValidPhone(phone)) {
      toast.error("Enter a valid phone number with the country code.");
      return;
    }

    const data: Record<string, unknown> = {
      name,
      phone,
      location: form.location.trim(),
      postCode: form.postCode.trim(),
    };
    if (typeof form.latitude === "number" && typeof form.longitude === "number") {
      data.serviceLatitude = form.latitude;
      data.serviceLongitude = form.longitude;
    }

    const body = new FormData();
    if (photo) body.append("image", photo);
    body.append("data", JSON.stringify(data));

    setSaving(true);
    try {
      const res = await updateUserProfile(body);
      if (!res?.success) {
        toast.error(res?.message || "Couldn't save your profile.");
        return;
      }
      const updated = (res.data ?? {}) as Record<string, unknown>;
      if (updated.image) set("image", getImageUrl(updated.image));
      resetPhoto();
      setSavedPhone(phone);
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
      toast.success("Profile saved");
      // Navbar and menus read the profile on the server: refresh them.
      window.dispatchEvent(new Event("auth-changed"));
      router.refresh();
    } catch {
      toast.error("Couldn't save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const avatar = preview ?? form.image ?? "";

  return (
    <div className="space-y-6">
      <div className="border-b border-line/70 pb-4 pt-1">
        <h1 className="font-display text-[22px] sm:text-[26px] font-semibold text-title tracking-tight">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-muted">Photo, contact and service address.</p>
      </div>

      <Card className="rounded-[16px] border border-line/80 bg-white p-4 sm:p-6 shadow-xs hover:shadow-xs">
        <div className="mb-5 border-b border-line/60 pb-3">
          <h2 className="font-display text-base font-semibold text-title">Personal information</h2>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your profile…
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-error">
            {loadError}{" "}
            <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">
              Try again
            </button>
          </div>
        ) : (
          <form id="profile-form" className="space-y-5" onSubmit={submitProfile}>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 border-b border-line/60 pb-6">
              <div className="relative shrink-0">
                <UserAvatar user={{ name: form.name || "You", avatar }} size="lg" />
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-primary text-white shadow-sm ring-2 ring-white transition hover:bg-primary-hover"
                  title="Change photo"
                  aria-label="Change photo"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="min-w-0">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={onPhotoPick}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInput.current?.click()}
                    className="rounded-full"
                  >
                    <Camera className="h-4 w-4" />
                    Upload new photo
                  </Button>
                  {photo ? (
                    <button
                      type="button"
                      onClick={resetPhoto}
                      className="text-xs font-medium text-muted hover:text-error transition"
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  JPG, PNG or WebP · Max 5 MB · No phone numbers or contact details in the photo
                </p>
                {photoError ? <p className="mt-1 text-xs font-medium text-error">{photoError}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" className="sm:col-span-2">
                <TextField
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  required
                  autoComplete="name"
                  placeholder="e.g. Ama Mensah"
                />
              </Field>

              <Field label="Email address">
                <div className="relative">
                  <TextField
                    type="email"
                    value={form.email}
                    disabled
                    readOnly
                    autoComplete="email"
                    className="bg-smoke/60 text-muted cursor-not-allowed pr-24"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                    <Check className="h-3 w-3" />
                    Verified
                  </span>
                </div>
              </Field>

              <Field as="div" label="Phone number" hint="Private: professionals never see it.">
                <PhoneInput
                  variant="field"
                  value={form.phone}
                  onChange={(value) => set("phone", value)}
                />
              </Field>
            </div>

            <div className="border-t border-line/60 pt-5">
              <h3 className="mb-3 flex items-center gap-1.5 font-display text-sm font-semibold text-title">
                <MapPin className="h-4 w-4 text-primary" />
                Service address
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Area or street" className="sm:col-span-2">
                  <AddressAutocomplete
                    value={form.location}
                    onChange={(text) => set("location", text)}
                    onSelect={(place) =>
                      setForm((prev) => ({
                        ...prev,
                        location: place.label || place.title,
                        postCode: prev.postCode || place.postCode || "",
                        latitude: place.latitude,
                        longitude: place.longitude,
                      }))
                    }
                    placeholder="Start typing, e.g. East Legon, Accra"
                  />
                </Field>
                <Field label="Digital address / post code" hint="Your GhanaPost GPS code, if you know it.">
                  <TextField
                    value={form.postCode}
                    onChange={(e) => set("postCode", e.target.value.toUpperCase())}
                    placeholder="e.g. GA-123-4567"
                    maxLength={20}
                  />
                </Field>
              </div>
            </div>
          </form>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
          <Button
            type="submit"
            form="profile-form"
            size="sm"
            className="rounded-full"
            disabled={loading || saving || Boolean(loadError)}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {saving ? "Saving…" : "Save personal details"}
          </Button>
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success animate-in fade-in">
              <Check className="h-4 w-4" />
              Profile changes saved.
            </span>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
