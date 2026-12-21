"use server";

import { nextFetch, type FetchResponse } from "../core/NextFetch";
import type { AssistantJobDraft } from "@/lib/job-draft";

export interface AssistantTurn {
  role: "user" | "assistant";
  content: string;
}

export type AssistantAction =
  | { type: "job_draft"; draft: AssistantJobDraft }
  | { type: "ticket"; reference: string; email: string };

/**
 * POST /assistant/chat: send the conversation (plain text turns, last one from
 * the user). The signed-in user's token is attached automatically, which lets
 * the assistant look up their bookings; guests can still ask questions.
 */
export async function askAssistantAction(
  messages: AssistantTurn[],
): Promise<FetchResponse<{ reply: string; actions: AssistantAction[] }>> {
  return nextFetch("/assistant/chat", {
    method: "POST",
    body: { messages },
  });
}

export type AssistantWriteKind = "job" | "search" | "polish" | "skills";

export interface AssistantWriteJobResult {
  title: string;
  description: string;
  workName: string;
  /** "" when no category fits. */
  categoryId: string;
  alternativeCategoryIds: string[];
}

export interface AssistantWriteSearchResult {
  categoryIds: string[];
  workName: string;
  suggestions: string[];
}

export interface AssistantWritePolishResult {
  text: string;
}

export interface AssistantWriteSkillsResult {
  skills: string[];
  tools: string[];
}

export interface AssistantWriteInput {
  kind: AssistantWriteKind;
  /** 2..4000 characters. */
  text: string;
  field?: string;
  context?: string;
}

/**
 * POST /assistant/write: "Write with AI" wherever people type. Works for
 * guests too; the signed-in user's token is attached automatically.
 * Errors come back as { success: false, message } (503 when AI is not
 * configured, 429 when it is busy).
 */
export type AssistantWriteResult<K extends AssistantWriteKind> = K extends "job"
  ? AssistantWriteJobResult
  : K extends "search"
    ? AssistantWriteSearchResult
    : K extends "skills"
      ? AssistantWriteSkillsResult
      : AssistantWritePolishResult;

export async function assistantWriteAction<K extends AssistantWriteKind>(
  input: AssistantWriteInput & { kind: K },
): Promise<FetchResponse<AssistantWriteResult<K>>> {
  const text = (input.text ?? "").trim().slice(0, 4000);
  const body: AssistantWriteInput = { kind: input.kind, text };
  if (input.field?.trim()) body.field = input.field.trim().slice(0, 60);
  if (input.context?.trim()) body.context = input.context.trim().slice(0, 4000);
  return nextFetch("/assistant/write", { method: "POST", body });
}
