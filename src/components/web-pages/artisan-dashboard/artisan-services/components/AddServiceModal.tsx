"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Modal } from "antd";
import { Search, Loader2, X, Check, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField, TextArea } from "@/components/ui/field";
import { toast } from "sonner";
import {
  getCatalogServices,
  getServiceCategories,
} from "@/helpers/next-fetch/apiActions/artisanActions";
import type { AddServiceInput, CatalogServiceItem } from "../types";
import { RateTypePicker } from "./RateTypePicker";
import { AiPolishButton } from "@/components/assistant/AiWriteButton";
import type { RateTypeKey } from "@/lib/rate-type";

interface CategoryOption {
  _id: string;
  name: string;
}

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: AddServiceInput) => void;
  isSaving: boolean;
}

export function AddServiceModal({
  isOpen,
  onClose,
  onAdd,
  isSaving,
}: AddServiceModalProps) {
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogServices, setCatalogServices] = useState<CatalogServiceItem[]>([]);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogTotalPages, setCatalogTotalPages] = useState(1);
  const [isCatalogLoading, setIsCatalogLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedService, setSelectedService] = useState<CatalogServiceItem | null>(null);
  const [addRateType, setAddRateType] = useState<RateTypeKey>("hourly");
  const [addRateAmount, setAddRateAmount] = useState<number>(75);
  const [addDescription, setAddDescription] = useState("");
  const [mode, setMode] = useState<"catalog" | "custom">("catalog");
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("");
  const [customCategoryName, setCustomCategoryName] = useState("");
  const [customName, setCustomName] = useState("");

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const fetchCatalogServices = useCallback(
    async (page: number, search: string, category: string, append = false) => {
      if (page === 1) {
        setIsCatalogLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const res = await getCatalogServices({
          page,
          limit: 10,
          searchTerm: search.trim() || undefined,
          category: category || undefined,
        });

        if (res?.success && res.data) {
          const list = (res.data as CatalogServiceItem[]).filter((item) => item?._id);
          if (append) {
            setCatalogServices((prev) => {
              const seen = new Set(prev.map((item) => item._id));
              return [...prev, ...list.filter((item) => !seen.has(item._id))];
            });
          } else {
            setCatalogServices(list);
          }
          if (res.pagination) {
            setCatalogTotalPages(res.pagination.totalPage || 1);
          }
          setCatalogPage(page);
        }
      } catch (err) {
        console.error("Error fetching catalog services:", err);
      } finally {
        setIsCatalogLoading(false);
        setIsLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!isOpen || mode !== "catalog") return;
    const timer = setTimeout(() => {
      fetchCatalogServices(1, catalogSearch, catalogCategory, false);
    }, catalogSearch ? 300 : 0);
    return () => clearTimeout(timer);
  }, [catalogSearch, catalogCategory, isOpen, mode, fetchCatalogServices]);

  useEffect(() => {
    if (!isOpen || categories.length > 0) return;
    let cancelled = false;
    getServiceCategories({ limit: 500 }).then((res) => {
      if (cancelled) return;
      const list = Array.isArray(res.data) ? res.data : [];
      setCategories(
        list
          .filter((item: CategoryOption) => item?._id && item?.name)
          .map((item: CategoryOption) => ({ _id: item._id, name: item.name })),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, categories.length]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight - scrollTop <= clientHeight + 30) {
      if (catalogPage < catalogTotalPages && !isLoadingMore && !isCatalogLoading) {
        fetchCatalogServices(catalogPage + 1, catalogSearch, catalogCategory, true);
      }
    }
  };

  const handleSubmit = () => {
    if (!addRateAmount || addRateAmount <= 0) {
      toast.error("Please enter a valid rate amount");
      return;
    }

    if (mode === "custom") {
      if (customName.trim().length < 3) {
        toast.error("Custom service name must be at least 3 characters");
        return;
      }
      const category = categories.find((item) => item._id === categoryId);
      onAdd({
        mode: "custom",
        categoryId: categoryId || undefined,
        categoryName: category?.name,
        proposedCategory: categoryId ? undefined : customCategoryName.trim() || undefined,
        customName: customName.trim(),
        rateAmount: Number(addRateAmount),
        rateType: addRateType,
        description: addDescription.trim(),
      });
      return;
    }

    if (!selectedService) {
      toast.error("Please select a service from the suggestions list");
      return;
    }

    onAdd({
      mode: "catalog",
      selectedService,
      rateAmount: Number(addRateAmount),
      rateType: addRateType,
      description: addDescription.trim(),
    });
  };

  return (
    <Modal
      open={isOpen}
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
      <div className="flex flex-col max-h-[85dvh] bg-white">
        {/* Fixed Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7 shrink-0">
          <div>
            <h3 className="font-display text-lg font-bold text-title">
              {mode === "catalog" ? "Add Service from Catalog" : "Offer a Custom Service"}
            </h3>
            <p className="text-xs text-muted">
              {mode === "catalog"
                ? "Search approved services, set your rate, and provide your service scope."
                : "Name the service you offer. Pick a category if one fits. If none does, type your own or leave it blank. It still goes on your profile."}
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
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 border border-line">
            <button
              type="button"
              onClick={() => setMode("catalog")}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === "catalog"
                  ? "bg-white text-primary shadow-2xs"
                  : "text-muted hover:text-title"
              }`}
            >
              Catalog service
            </button>
            <button
              type="button"
              onClick={() => setMode("custom")}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === "custom"
                  ? "bg-white text-primary shadow-2xs"
                  : "text-muted hover:text-title"
              }`}
            >
              Add your own service
            </button>
          </div>

          {mode === "custom" && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-title block mb-1.5">
                  Trade category <span className="font-medium text-muted">(optional)</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-xs text-title"
                >
                  <option value="">No matching category</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              {!categoryId && (
                <div>
                  <label className="text-xs font-bold text-title block mb-1.5">
                    Your category name <span className="font-medium text-muted">(optional)</span>
                  </label>
                  <TextField
                    value={customCategoryName}
                    onChange={(e) => setCustomCategoryName(e.target.value)}
                    placeholder="e.g. Healthcare"
                    maxLength={80}
                    className="text-xs"
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-title block mb-1.5">
                  Service name
                </label>
                <TextField
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Solar water heater installation, Uber driver, Instagram management"
                  maxLength={80}
                  className="text-xs"
                />
                <p className="mt-1.5 text-[11px] text-muted">
                  This is added to your profile even if the admin has no category for it. A similar customer job still notifies you by name.
                </p>
              </div>
            </div>
          )}

          {mode === "catalog" && (
          <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-title block mb-1.5">
              1. Search Service Catalog
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <TextField
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="e.g. Pipe Leak Repair, Wiring, Painting..."
                className="pl-9 text-xs"
              />
              {isCatalogLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted animate-spin" />
              )}
            </div>
            <select
              aria-label="Filter by category"
              value={catalogCategory}
              onChange={(e) => setCatalogCategory(e.target.value)}
              className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-xs text-title"
            >
              <option value="">All categories ({categories.length || "…"})</option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Suggestions List with Infinite Scroll */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-title">
                Available Services
              </label>
              <span className="text-[11px] text-muted">
                Scroll down for more suggestions
              </span>
            </div>

            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="max-h-40 overflow-y-auto rounded-2xl border border-line p-2 space-y-1.5 bg-slate-50/50"
            >
              {isCatalogLoading && catalogServices.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading catalog services...
                </div>
              ) : catalogServices.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted space-y-2">
                  <p>No matching services found in catalog.</p>
                  {catalogSearch.trim().length >= 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomName(catalogSearch.trim().slice(0, 80));
                        setMode("custom");
                      }}
                      className="font-bold text-primary hover:underline"
                    >
                      Offer &quot;{catalogSearch.trim()}&quot; as a custom service
                    </button>
                  )}
                </div>
              ) : (
                catalogServices.map((service) => {
                  const isSelected = selectedService?._id === service._id;
                  const catName =
                    (service.category && typeof service.category === "object"
                      ? service.category.name
                      : null) || "General Service";

                  return (
                    <div
                      key={service._id}
                      onClick={() => setSelectedService(service)}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-2xs"
                          : "border-line/70 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-title truncate">
                            {service.name}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                            {catName}
                          </span>
                        </div>
                        {service.description && (
                          <p className="text-xs text-muted truncate">
                            {service.description}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <div className="h-5 w-5 rounded-full bg-primary text-white flex items-center justify-center shrink-0 shadow-2xs">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {isLoadingMore && (
                <div className="py-2 text-center text-xs text-muted flex items-center justify-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  Loading more...
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (catalogSearch.trim() && !customName.trim()) {
                  setCustomName(catalogSearch.trim().slice(0, 80));
                }
                setMode("custom");
              }}
              className="mt-2 text-xs font-bold text-primary hover:underline"
            >
              Can&apos;t find it? Add your own service
            </button>
          </div>

          </div>
          )}

          {mode === "catalog" && selectedService && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-primary block uppercase tracking-wider">
                  Selected Service
                </span>
                <span className="text-sm font-bold text-title">
                  {selectedService.name}
                </span>
              </div>
              <Tag className="h-4 w-4 shrink-0 text-primary" />
            </div>
          )}

          {/* Rate Type and Amount */}
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-title block mb-1.5">
                2. Rate Type
              </label>
              <RateTypePicker value={addRateType} onChange={setAddRateType} />
              <p className="mt-1.5 text-[11px] text-muted">
                Choose Weekly or Monthly for ongoing work, or Fixed for one set price.
              </p>
            </div>

            <div>
              <label className="text-xs font-bold text-title block mb-1.5">
                3. Rate Amount (GH₵)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs font-bold">
                  GH₵
                </span>
                <TextField
                  type="number"
                  min={1}
                  value={addRateAmount}
                  onChange={(e) => setAddRateAmount(Number(e.target.value) || 0)}
                  className="pl-11"
                  placeholder="75"
                />
              </div>
            </div>
          </div>

          {/* Scope & Details */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold text-title block">
                4. Scope & Details (Optional)
              </label>
              <AiPolishButton
                value={addDescription}
                onChange={setAddDescription}
                field="service description"
                context={
                  mode === "custom" ? customName.trim() : selectedService?.name || ""
                }
              />
            </div>
            <TextArea
              rows={2}
              value={addDescription}
              onChange={(e) => setAddDescription(e.target.value)}
              placeholder="e.g. Standard labor, diagnostic testing, and client inspection included. Parts quoted separately."
              className="text-xs"
            />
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
            disabled={isSaving || (mode === "catalog" && !selectedService)}
            className="font-bold text-xs px-5"
          >
            {isSaving ? "Saving..." : "Add to My Services"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
