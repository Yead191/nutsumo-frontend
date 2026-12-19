"use client";

import { useCallback, useState, type ButtonHTMLAttributes } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import {
  assistantWriteAction,
  type AssistantWriteInput,
  type AssistantWriteKind,
  type AssistantWriteResult,
} from "@/helpers/next-fetch/apiActions/assistantActions";

/** Friendly message for a failed /assistant/write call. */
function aiErrorMessage(statusCode?: number, message?: string) {
  if (statusCode === 503) return "AI help isn't available right now. Please write it yourself or try again later.";
  if (statusCode === 429) return message || "AI is busy right now. Please try again in a moment.";
  return message && message !== "Request failed" ? message : "Couldn't get AI help. Please try again.";
}

/**
 * Calls POST /assistant/write and handles loading + toast errors.
 * `run` resolves to the data, or null when it failed (a toast is already shown).
 */
export function useAiWrite() {
  const [loading, setLoading] = useState<AssistantWriteKind | null>(null);

  const run = useCallback(
    async <K extends AssistantWriteKind>(
      input: AssistantWriteInput & { kind: K },
    ): Promise<AssistantWriteResult<K> | null> => {
      const text = (input.text ?? "").trim();
      if (text.length < 2) {
        toast.error("Type a few words first, then ask AI.");
        return null;
      }
      setLoading(input.kind);
      try {
        const res = await assistantWriteAction({ ...input, text });
        if (!res.success || !res.data) {
          toast.error(aiErrorMessage(res.statusCode, res.message));
          return null;
        }
        return res.data as AssistantWriteResult<K>;
      } catch {
        toast.error("Couldn't get AI help. Please try again.");
        return null;
      } finally {
        setLoading(null);
      }
    },
    [],
  );

  return { run, loading, busy: loading !== null };
}

type AiPillProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label?: string;
  loading?: boolean;
  size?: "sm" | "md";
};

/** Small "✨ AI" pill button, styled like the Nutsumo Assistant launcher. */
export function AiPillButton({
  label = "Write with AI",
  loading = false,
  size = "sm",
  className,
  disabled,
  type = "button",
  ...rest
}: AiPillProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 font-semibold text-primary transition hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
        size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm",
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className={cn("animate-spin", size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
      ) : (
        <Sparkles className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      )}
      {loading ? "Working…" : label}
    </button>
  );
}

/**
 * "Improve with AI" for any free-text field: polishes `value` and hands the
 * result back through `onChange`.
 */
export function AiPolishButton({
  value,
  onChange,
  field,
  context,
  label = "Improve with AI",
  className,
  size = "sm",
}: {
  value: string;
  onChange: (text: string) => void;
  field: string;
  context?: string;
  label?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const { run, busy } = useAiWrite();
  const tooShort = (value ?? "").trim().length < 2;

  const onClick = async () => {
    const data = await run({ kind: "polish", text: value, field, context });
    const text = data?.text?.trim();
    if (text) {
      onChange(text);
      toast.success("Improved with AI. Check it and edit anything you like.");
    }
  };

  return (
    <AiPillButton
      label={label}
      loading={busy}
      disabled={tooShort}
      title={tooShort ? "Type a few words first" : undefined}
      onClick={onClick}
      className={className}
      size={size}
    />
  );
}
