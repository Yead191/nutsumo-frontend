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
