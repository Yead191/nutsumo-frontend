"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Field, TextField, TextArea, controlClass } from "@/components/ui/field";
import { ProfessionInput } from "@/components/shared/ProfessionInput";
import { PhoneInput } from "@/components/shared/PhoneInput";
import { AiPillButton, AiPolishButton, useAiWrite } from "@/components/assistant/AiWriteButton";
import { LabelListInput } from "@/components/shared/LabelListInput";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Save } from "lucide-react";
import type { ProfileFormState } from "../types";

interface ProfileDetailsFormProps {
  form: ProfileFormState;
  isSaving: boolean;
  onChange: <K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K],
  ) => void;
  onSave: () => void;
}

export function ProfileDetailsForm({
  form,
  isSaving,
  onChange,
  onSave,
}: ProfileDetailsFormProps) {
  const [locating, setLocating] = useState(false);
  const [ideas, setIdeas] = useState<{ skills: string[]; tools: string[] }>({ skills: [], tools: [] });
  const { run: runAi, loading: aiLoading } = useAiWrite();

  const suggestSkills = async () => {
    if (form.trade.trim().length < 2) {
      toast.info("Add your profession first. Nutsumo AI suggests skills that fit it.");
      return;
    }
    const out = await runAi({ kind: "skills", text: form.trade, context: form.bio });
    if (out) setIdeas({ skills: out.skills ?? [], tools: out.tools ?? [] });
  };
  const hasPoint =
    typeof form.serviceLatitude === "number" &&
    typeof form.serviceLongitude === "number";

  const shareLocation = () => {
    if (!navigator.geolocation) {
      toast.error("This browser cannot share a location");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange("serviceLatitude", position.coords.latitude);
        onChange("serviceLongitude", position.coords.longitude);
        setLocating(false);
        toast.success("Base location saved. Set how far you travel.");
      },
      () => {
        setLocating(false);
        toast.error("Location permission was blocked");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <Card className="rounded-3xl border border-line/80 bg-white p-5 sm:p-8 shadow-2xs space-y-6">
      <div className="border-b border-line pb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-title">
            Professional & Business Information
          </h2>
          <p className="text-xs text-muted">
            Configure your professional identity, business contact details, and customer bio.
          </p>
        </div>
        <span className="shrink-0 text-xs text-muted">
          Status:{" "}
          <strong className="text-title">{form.availabilityStatus}</strong>
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full Name">
          <TextField
            value={form.name}
            onChange={(e) => onChange("name", e.target.value)}
            placeholder="e.g. John Doe"
          />
        </Field>

        <Field label="Business / Trading Name">
          <TextField
            value={form.businessName}
            onChange={(e) => onChange("businessName", e.target.value)}
            placeholder="e.g. Acme Premier Crafts"
          />
        </Field>

        <Field
          label="Primary Skill / Profession"
          hint="Pick a suggestion or type any kind of work you do."
        >
          <ProfessionInput
            value={form.trade}
            onValueChange={(text) => onChange("trade", text)}
            placeholder="e.g. Private Chef, Uber driver, Instagram manager, Electrician"
            className={controlClass}
          />
        </Field>

        <Field label="Years of Experience">
          <TextField
            type="number"
            min={0}
            value={form.experienceYears}
            onChange={(e) =>
              onChange("experienceYears", Number(e.target.value) || 0)
            }
            placeholder="5"
          />
        </Field>

        <Field label="Service Location / Coverage Area">
          <AddressAutocomplete
            value={form.location}
            onChange={(text) => onChange("location", text)}
            onSelect={(place) => {
              if (typeof place.latitude === "number" && typeof place.longitude === "number") {
                onChange("serviceLatitude", place.latitude);
                onChange("serviceLongitude", place.longitude);
              }
              if (place.postCode && !form.postCode) onChange("postCode", place.postCode);
            }}
            placeholder="e.g. East Legon, Accra"
            pinned={
              typeof form.serviceLatitude === "number" && typeof form.serviceLongitude === "number"
                ? { latitude: form.serviceLatitude, longitude: form.serviceLongitude }
                : undefined
            }
            inputClassName="w-full min-h-[50px] rounded-[10px] border border-line bg-white px-4 text-[16px] text-title outline-none transition-colors placeholder:text-[14px] placeholder:text-muted focus:border-primary"
          />
        </Field>

        <Field label="Post Code">
          <TextField
            value={form.postCode}
            onChange={(e) => onChange("postCode", e.target.value)}
            placeholder="e.g. GA-123-4567"
          />
        </Field>

        <div className="sm:col-span-2 rounded-2xl border border-line bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Field label="Travel radius (km)">
              <TextField
                type="number"
                min={1}
                max={150}
                value={form.serviceRadiusKm}
                onChange={(e) =>
                  onChange("serviceRadiusKm", Number(e.target.value) || 25)
                }
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              onClick={shareLocation}
              disabled={locating}
              className="mb-0.5 flex items-center gap-2 text-xs"
            >
              {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <MapPin className="h-3.5 w-3.5" />
              )}
              Use my location
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted">
            {hasPoint
              ? `Jobs inside ${form.serviceRadiusKm} km of this point can reach you, even when the postcode text does not match.`
              : "Share a base point so nearby jobs match by distance, not only by the same postcode text."}
          </p>
        </div>

        <Field as="div" label="Direct Phone Number">
          <PhoneInput
            variant="field"
            value={form.phone}
            onChange={(value) => onChange("phone", value)}
          />
        </Field>

        <Field label="Email Address (Login)">
          <TextField
            value={form.email}
            disabled
            className="bg-slate-50 text-muted cursor-not-allowed"
          />
        </Field>

        <div className="sm:col-span-2">
          <Field label="Professional Bio & Experience">
            <TextArea
              rows={4}
              value={form.bio}
              onChange={(e) => onChange("bio", e.target.value)}
              placeholder="Describe your background, specialty skills, and client standards..."
            />
          </Field>
          <div className="mt-2 flex justify-end">
            <AiPolishButton
              value={form.bio}
              onChange={(text) => onChange("bio", text)}
              field="professional bio"
              context={[form.trade, form.businessName].filter(Boolean).join(" - ")}
            />
          </div>
        </div>
      </div>

      <div className="space-y-5 border-t border-line pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-title">Skills & Equipment</h3>
            <p className="text-xs text-muted">
              Show customers what you do best. Keep them about your own profession.
            </p>
          </div>
          <AiPillButton label="Suggest with AI" loading={aiLoading === "skills"} onClick={suggestSkills} />
        </div>
        <Field label="Skills">
          <LabelListInput
            ariaLabel="Add a skill"
            values={form.skills}
            onChange={(next) => onChange("skills", next)}
            placeholder="e.g. Tenant relations, then press Enter"
            suggestions={ideas.skills}
          />
        </Field>
        <Field label="Equipment & Tools (optional)">
          <LabelListInput
            ariaLabel="Add equipment or a tool"
            values={form.tools}
            onChange={(next) => onChange("tools", next)}
            placeholder="e.g. Pressure washer"
            suggestions={ideas.tools}
          />
        </Field>
      </div>

      <div className="pt-4 border-t border-line flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          Profile details update live across your professional storefront and client quotes.
        </p>
        <Button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="shrink-0 px-6 font-bold text-xs flex items-center justify-center gap-2"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </Card>
  );
}
