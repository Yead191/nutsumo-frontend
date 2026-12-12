"use client";

import React, { useState } from "react";
import { Modal } from "antd";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField, TextArea } from "@/components/ui/field";
import { toast } from "sonner";
import type { ArtisanServiceItem } from "../types";

interface EditServiceModalProps {
  service: ArtisanServiceItem | null;
  onClose: () => void;
  onSave: (data: {
    service: ArtisanServiceItem;
    rateAmount: number;
    rateType: "hourly" | "daily";
    description: string;
    isActive: boolean;
    customName?: string;
  }) => void;
  isSaving: boolean;
}

function EditServiceForm({
  service,
  onClose,
  onSave,
  isSaving,
}: {
  service: ArtisanServiceItem;
  onClose: () => void;
  onSave: EditServiceModalProps["onSave"];
  isSaving: boolean;
}) {
  const [editRateType, setEditRateType] = useState<"hourly" | "daily">(
    service.rateType || "hourly",
  );
  const [editRateAmount, setEditRateAmount] = useState<number>(service.rate || 75);
  const [editDescription, setEditDescription] = useState(service.description || "");
  const [editIsActive, setEditIsActive] = useState(service.isActive !== false);
  const [customName, setCustomName] = useState(
    service.serviceName || "",
  );
  const isCustom = service.source === "CUSTOM";

  const handleSubmit = () => {
    if (!editRateAmount || editRateAmount <= 0) {
      toast.error("Please enter a valid rate amount");
      return;
    }

    if (isCustom && customName.trim().length < 3) {
      toast.error("Custom service name must be at least 3 characters");
      return;
    }

    onSave({
      service,
      customName: isCustom ? customName.trim() : undefined,
      rateAmount: Number(editRateAmount),
      rateType: editRateType,
      description: editDescription.trim(),
      isActive: editIsActive,
    });
  };

  return (
        <div className="flex flex-col max-h-[85dvh] bg-white">
          {/* Fixed Header */}
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7 shrink-0">
            <div>
              <h3 className="font-display text-lg font-bold text-title">
                Edit Service & Rates
              </h3>
              <p className="text-xs text-muted">
                Update your rate amount, billing unit, active status, or scope details.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 p-1.5 rounded-lg text-muted hover:text-title hover:bg-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="overflow-y-auto px-5 py-4 sm:px-7 space-y-4 flex-1">
            {/* Service Info Banner */}
            <div className="rounded-2xl bg-slate-50 border border-line/80 p-3.5 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                {service.categoryName || "Service Category"}
              </span>
              {isCustom ? (
                <TextField
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Custom service name"
                />
              ) : (
                <h4 className="font-display text-base font-bold text-title">
                  {service.serviceName}
                </h4>
              )}
            </div>

            {/* Rate Type and Amount */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-title block mb-1.5">
                  Rate Type
                </label>
                <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 border border-line">
                  <button
                    type="button"
                    onClick={() => setEditRateType("hourly")}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      editRateType === "hourly"
                        ? "bg-white text-primary shadow-2xs"
                        : "text-muted hover:text-title"
                    }`}
                  >
                    Hourly
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditRateType("daily")}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      editRateType === "daily"
                        ? "bg-white text-primary shadow-2xs"
                        : "text-muted hover:text-title"
                    }`}
                  >
                    Daily
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-title block mb-1.5">
                  Rate Amount (GH₵)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs font-bold">
                    GH₵
                  </span>
                  <TextField
                    type="number"
                    min={1}
                    value={editRateAmount}
                    onChange={(e) => setEditRateAmount(Number(e.target.value) || 0)}
                    className="pl-11"
                    placeholder="75"
                  />
                </div>
              </div>
            </div>

            {/* Scope & Details */}
            <div>
              <label className="text-xs font-bold text-title block mb-1.5">
                Scope & Details
              </label>
              <TextArea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Describe standard labor scope, exclusions, diagnostic approach, and warranty..."
                className="text-xs"
              />
            </div>

            {/* Active / Paused Toggle */}
            <div className="rounded-xl border border-line p-3 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-title block">
                  Service Status
                </span>
                <p className="text-[11px] text-muted">
                  {editIsActive
                    ? "Active and bookable by platform clients."
                    : "Temporarily paused from appearing on quotes."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditIsActive(!editIsActive)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  editIsActive
                    ? "bg-emerald-500 text-white shadow-2xs"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {editIsActive ? "Active" : "Paused"}
              </button>
            </div>
          </div>

          {/* Fixed Footer */}
          <div className="flex items-center justify-end gap-3 px-5 py-4 sm:px-7 border-t border-line bg-white shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving}
              className="font-bold text-xs px-5"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
  );
}

export function EditServiceModal({
  service,
  onClose,
  onSave,
  isSaving,
}: EditServiceModalProps) {
  return (
    <Modal
      open={Boolean(service)}
      onCancel={onClose}
      destroyOnClose
      footer={null}
      closable={false}
      centered
      width={560}
      className="[&_.ant-modal-content]:!p-0 [&_.ant-modal-content]:!rounded-3xl [&_.ant-modal-content]:!overflow-hidden [&_.ant-modal-content]:!border [&_.ant-modal-content]:!border-line [&_.ant-modal-content]:!shadow-2xl"
      styles={{
        body: {
          padding: 0,
        },
        mask: {
          backdropFilter: "blur(4px)",
          backgroundColor: "rgba(0, 0, 0, 0.6)",
        },
      }}
    >
      {service ? (
        <EditServiceForm
          key={service._id || service.serviceName}
          service={service}
          onClose={onClose}
          onSave={onSave}
          isSaving={isSaving}
        />
      ) : null}
    </Modal>
  );
}
