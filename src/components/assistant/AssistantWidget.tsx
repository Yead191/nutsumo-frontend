"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Mic,
  MicOff,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Square,
  Volume2,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { useSpeechOutput } from "@/hooks/useSpeechOutput";
import { encodeJobDraft, type AssistantJobDraft } from "@/lib/job-draft";
import {
  askAssistantAction,
  type AssistantAction,
  type AssistantTurn,
} from "@/helpers/next-fetch/apiActions/assistantActions";

type UiMessage = AssistantTurn & { actions?: AssistantAction[]; error?: boolean };

const STORAGE_KEY = "nutsumo:assistant:v1";
/** Turns sent to the API (the backend caps a conversation at 30). */
const MAX_TURNS_SENT = 20;

const QUICK_PROMPTS = [
  "Help me post a job",
  "How does escrow work?",
  "I have a problem with a booking",
  "I need a refund",
];

/** Pages where the floating button would cover the page's own composer. */
const HIDDEN_ON = [/^\/account\/messages/, /^\/pro\/messages/];

/**
 * Form pages where the launcher would sit on top of the form's own buttons
 * (Continue, Publish, Login…), so it is hidden there on every screen size.
 */
const LAUNCHER_HIDDEN_ON = [
  /^\/account\/post-job/,
  /^\/login/,
  /^\/register/,
  /^\/pro-register/,
  /^\/signup/,
  /^\/forgot-password/,
  /^\/reset-password/,
  /^\/verify/,
  /^\/payment/,
];

/** True while the user is typing in a field outside the assistant (on phones the keyboard is up). */
function useTypingInPage() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      !el.closest("[data-assistant-panel]") &&
      (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return typing;
}

/** Full-screen overlays from the page (dialogs, modals) other than the assistant itself. */
const OVERLAY_SELECTOR = '[role="dialog"], [aria-modal="true"], .fixed.inset-0';

/** True while the page shows a modal: the launcher would cover the modal's buttons. */
function useOverlayOpen() {
  const [overlay, setOverlay] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const found = Array.from(document.querySelectorAll(OVERLAY_SELECTOR)).some(
          (el) =>
            !el.closest("[data-assistant-panel]") &&
            !el.closest("[data-assistant-launcher]") &&
            // Closed modals can stay in the DOM hidden; only count ones on screen.
            el.getClientRects().length > 0 &&
            getComputedStyle(el).visibility !== "hidden",
        );
        setOverlay(found);
      });
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  return overlay;
}

/* -------------------------------------------------------------- markdown */

/** Tiny, safe renderer for the assistant's replies: **bold**, [links](/path), lists. */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[1]) {
      parts.push(<strong key={`${keyPrefix}-b${i++}`}>{match[1]}</strong>);
    } else {
      const href = match[3];
      const internal = href.startsWith("/") && !href.startsWith("//");
      if (internal || /^https:\/\//.test(href)) {
        parts.push(
          internal ? (
            <Link key={`${keyPrefix}-l${i++}`} href={href} className="font-semibold text-primary underline underline-offset-2">
              {match[2]}
            </Link>
          ) : (
            <a key={`${keyPrefix}-l${i++}`} href={href} target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
              {match[2]}
            </a>
          ),
        );
      } else {
        parts.push(match[2]);
      }
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function Markdown({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, b) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
        if (isList) {
          const ordered = /^\s*\d/.test(lines[0]);
          const List = ordered ? "ol" : "ul";
          return (
            <List key={b} className={cn("my-1.5 space-y-1 pl-5", ordered ? "list-decimal" : "list-disc")}>
              {lines.map((l, li) => (
                <li key={li}>{renderInline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""), `${b}-${li}`)}</li>
              ))}
            </List>
          );
        }
        return (
          <p key={b} className="my-1.5 first:mt-0 last:mb-0">
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 ? <br /> : null}
                {renderInline(l, `${b}-${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------- storage */

function loadSaved(): UiMessage[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as UiMessage[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(messages: UiMessage[]) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    // Private mode or storage full: the chat still works, it just won't survive a reload.
  }
}

/** Plain-text turns for the API: drop failed replies, keep the tail, start on a user turn. */
function toTurns(messages: UiMessage[]): AssistantTurn[] {
  const turns = messages.filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
  let tail = turns.slice(-MAX_TURNS_SENT);
  while (tail.length && tail[0].role !== "user") tail = tail.slice(1);
  return tail;
}

/** Appends dictated text to whatever was already typed. */
function joinText(base: string, addition: string) {
  return [base, addition].filter(Boolean).join(" ");
}

/* ------------------------------------------------------------ component */

export function AssistantWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** Text already typed when the mic was tapped; the transcript is appended to it. */
  const voiceBaseRef = useRef("");

  const speech = useSpeechOutput();
  const voice = useSpeechInput({
    onStart: () => {
      speech.stop();
      speech.prime();
      voiceBaseRef.current = draft.trim();
    },
    onInterim: (text) => setDraft(joinText(voiceBaseRef.current, text)),
    onFinal: (text) => void send(joinText(voiceBaseRef.current, text), { viaVoice: true }),
  });

  // Hide stale voice errors after a few seconds.
  const { error: voiceError, clearError: clearVoiceError } = voice;
  useEffect(() => {
    if (!voiceError) return;
    const timer = setTimeout(clearVoiceError, 6000);
    return () => clearTimeout(timer);
  }, [voiceError, clearVoiceError]);

  const typingInPage = useTypingInPage();
  const overlayOpen = useOverlayOpen();

  if (HIDDEN_ON.some((pattern) => pattern.test(pathname || ""))) return null;
  const launcherHidden = LAUNCHER_HIDDEN_ON.some((pattern) => pattern.test(pathname || ""));

  const scrollToBottom = () =>
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });

  const openPanel = () => {
    if (!loaded) {
      setMessages(loadSaved());
      setLoaded(true);
    }
    setOpen(true);
    scrollToBottom();
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const closePanel = () => {
    voice.stop();
    speech.stop();
    setOpen(false);
  };

  const update = (next: UiMessage[]) => {
    setMessages(next);
    save(next);
  };

  const send = async (text: string, { viaVoice = false }: { viaVoice?: boolean } = {}) => {
    const content = text.trim();
    if (!content || busy) return;
    if (voice.listening) voice.stop();
    const withUser: UiMessage[] = [...messages.filter((m) => !m.error), { role: "user", content }];
    update(withUser);
    setDraft("");
    setBusy(true);
    scrollToBottom();

    const res = await askAssistantAction(toTurns(withUser));
    setBusy(false);

    const reply: UiMessage =
      res.success && res.data
        ? { role: "assistant", content: res.data.reply, actions: res.data.actions }
        : {
            role: "assistant",
            content: res.message || "Something went wrong. Please try again in a moment.",
            error: true,
          };
    update([...withUser, reply]);
    scrollToBottom();
    // Spoken question -> spoken answer.
    if (viaVoice && !reply.error) speech.speak(withUser.length, reply.content);
  };

  const retry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    const withoutLast = messages.slice(0, messages.lastIndexOf(lastUser));
    setMessages(withoutLast);
    void (async () => {
      // Re-send from the state before the failed turn.
      const base = withoutLast.filter((m) => !m.error);
      const withUser: UiMessage[] = [...base, { role: "user", content: lastUser.content }];
      update(withUser);
      setBusy(true);
      const res = await askAssistantAction(toTurns(withUser));
      setBusy(false);
      const reply: UiMessage =
        res.success && res.data
          ? { role: "assistant", content: res.data.reply, actions: res.data.actions }
          : { role: "assistant", content: res.message || "Still not working. Please try again later.", error: true };
      update([...withUser, reply]);
      scrollToBottom();
    })();
  };

  const reset = () => {
    speech.stop();
    update([]);
  };

  return (
    <>
      {/* Panel */}
      {open ? (
        <section
          data-assistant-panel
          role="dialog"
          aria-label="Nutsumo Assistant"
          className="fixed inset-x-3 bottom-3 top-20 z-[60] flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_-12px_rgba(15,23,42,0.35)] animate-[fadeUp_.25s_ease_both] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[min(640px,calc(100vh-8rem))] sm:w-[400px]"
        >
          {/* Header */}
          <header className="flex items-center gap-3 bg-linear-to-br from-[#2A0A12] to-[#4A0D1E] px-5 py-4 text-white">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary">
              <Sparkles className="h-5 w-5 text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-semibold text-white!">Nutsumo Assistant</p>
              <p className="flex items-center gap-1.5 text-xs text-white/70">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                AI help, 24/7 · support on request
              </p>
            </div>
            {messages.length ? (
              <button
                type="button"
                onClick={reset}
                aria-label="Start a new conversation"
                title="New conversation"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={closePanel}
              aria-label="Close assistant"
              className="grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-5">
            <AssistantBubble>
              <p className="font-semibold">Hi! 👋 I&apos;m Nutsumo&apos;s assistant.</p>
              <p className="mt-1">
                I can answer questions, help you post a job, check on a booking, and get our support team involved
                for refunds or disputes.
              </p>
            </AssistantBubble>

            {messages.length === 0 ? (
              <div className="flex flex-wrap gap-2 pl-10">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void send(prompt)}
                    className="rounded-full border border-primary/30 bg-white px-3.5 py-1.5 text-[13px] font-medium text-primary transition-colors hover:bg-primary hover:text-white cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}

            {messages.length === 0 && voice.supported ? (
              <p className="flex items-start gap-2 pl-10 text-[13px] leading-relaxed text-slate-500">
                <Mic className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>
                  Tap the mic and just say what you need &mdash; e.g. &lsquo;I need a plumber in East Legon
                  tomorrow&rsquo;
                </span>
              </p>
            ) : null}

            {messages.map((message, index) =>
              message.role === "user" ? (
                <div key={index} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[14px] leading-relaxed text-white">
                    {message.content}
                  </p>
                </div>
              ) : (
                <div key={index} className="space-y-2">
                  <AssistantBubble tone={message.error ? "error" : "default"}>
                    <Markdown text={message.content} />
                    {message.error ? (
                      <button
                        type="button"
                        onClick={retry}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-rose-700 underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Try again
                      </button>
                    ) : null}
                  </AssistantBubble>
                  {speech.supported && !message.error ? (
                    <div className="ml-10">
                      <button
                        type="button"
                        onClick={() => speech.toggle(index, message.content)}
                        aria-label={speech.speakingId === index ? "Stop reading this reply" : "Read this reply aloud"}
                        aria-pressed={speech.speakingId === index}
                        className={cn(
                          "-mt-1 inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors cursor-pointer",
                          speech.speakingId === index
                            ? "bg-primary/10 text-primary"
                            : "text-slate-500 hover:bg-slate-100 hover:text-title",
                        )}
                      >
                        {speech.speakingId === index ? (
                          <>
                            <Square className="h-3 w-3 fill-current" aria-hidden />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" aria-hidden />
                            Listen
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                  {message.actions?.map((action, a) =>
                    action.type === "job_draft" ? (
                      <JobDraftCard key={a} draft={action.draft} />
                    ) : (
                      <div
                        key={a}
                        className="ml-10 flex items-start gap-2 rounded-2xl bg-emerald-50 p-3 text-[13px] text-emerald-900 ring-1 ring-emerald-200"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <p>
                          Support ticket <strong>{action.reference}</strong> created. We&apos;ll reply to{" "}
                          <strong>{action.email}</strong>.
                        </p>
                      </div>
                    ),
                  )}
                </div>
              ),
            )}

            {busy ? (
              <AssistantBubble>
                <span className="inline-flex items-center gap-1 py-1" aria-label="Assistant is typing">
                  {[0, 150, 300].map((delay) => (
                    <span key={delay} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${delay}ms` }} />
                  ))}
                </span>
              </AssistantBubble>
            ) : null}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
            className="border-t border-slate-200 bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(draft);
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder={voice.listening ? "Listening…" : "Ask anything, or describe the job you need…"}
                aria-label="Message the assistant"
                className="max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[14px] text-title placeholder:text-slate-400 field-sizing-content focus:border-primary/50 focus:bg-white focus:outline-none"
              />
              {/* Wrapper carries the tooltip: disabled buttons don't get hover events in every browser. */}
              <span
                className="flex shrink-0"
                title={
                  !voice.supported
                    ? "Voice input isn't supported in this browser"
                    : voice.listening
                      ? "Tap to stop"
                      : "Speak your message"
                }
              >
                <button
                  type="button"
                  onClick={voice.toggle}
                  disabled={!voice.supported || (busy && !voice.listening)}
                  aria-label={
                    !voice.supported
                      ? "Voice input isn't supported in this browser"
                      : voice.listening
                        ? "Stop listening"
                        : "Speak your message"
                  }
                  aria-pressed={voice.listening}
                  className={cn(
                    "relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                    voice.listening
                      ? "bg-red-500 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-primary/40 hover:text-primary",
                  )}
                >
                  {voice.listening ? (
                    <span className="absolute inset-0 animate-ping rounded-2xl bg-red-500/40" aria-hidden />
                  ) : null}
                  {voice.supported ? (
                    <Mic className={cn("relative h-5 w-5", voice.listening && "animate-pulse")} />
                  ) : (
                    <MicOff className="h-5 w-5" />
                  )}
                </button>
              </span>
              <button
                type="submit"
                aria-label="Send"
                disabled={busy || !draft.trim()}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-white transition-colors hover:bg-primary-hover disabled:opacity-40 cursor-pointer"
              >
                <SendHorizontal className="h-5 w-5" />
              </button>
            </div>
            {voice.listening ? (
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] font-medium text-red-600" aria-live="polite">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden />
                Listening… tap the mic to stop
              </p>
            ) : voice.error ? (
              <p role="alert" className="mt-2 text-center text-[12px] font-medium text-rose-700">
                {voice.error}
              </p>
            ) : (
              <p className="mt-2 text-center text-[11px] text-slate-400">
                AI can make mistakes. Money decisions are always confirmed by you or our team.
              </p>
            )}
          </form>
        </section>
      ) : null}

      {/* Launcher */}
      <button
        type="button"
        onClick={() => (open ? closePanel() : openPanel())}
        aria-label={open ? "Close assistant" : "Open Nutsumo Assistant"}
        aria-expanded={open}
        data-assistant-launcher
        className={cn(
          // Phones: a compact round icon button so it doesn't cover page content or buttons.
          "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-60 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-[0_12px_30px_-8px_rgba(254,55,93,0.7)] transition-[transform,opacity] hover:scale-105 cursor-pointer",
          "sm:bottom-6 sm:right-6 sm:h-14 sm:w-auto sm:gap-2 sm:pl-4 sm:pr-5",
          (open || typingInPage) && "max-sm:hidden",
          !open && (launcherHidden || overlayOpen) && "hidden",
        )}
      >
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
        <span className="hidden text-sm font-semibold sm:inline">{open ? "Close" : "Ask Nutsumo"}</span>
      </button>
    </>
  );
}

function AssistantBubble({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "error" }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="h-4 w-4" />
      </span>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl rounded-tl-md px-4 py-2.5 text-[14px] leading-relaxed",
          tone === "error" ? "bg-rose-50 text-rose-900 ring-1 ring-rose-200" : "bg-white text-title ring-1 ring-slate-200",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function JobDraftCard({ draft }: { draft: AssistantJobDraft }) {
  const href = `/account/post-job?draft=${encodeJobDraft(draft)}`;
  return (
    <div className="ml-10 overflow-hidden rounded-2xl bg-white ring-1 ring-primary/30">
      <div className="flex items-center gap-2 bg-primary/5 px-4 py-2 text-xs font-semibold text-primary">
        <Briefcase className="h-3.5 w-3.5" />
        Job draft · not posted yet
      </div>
      <div className="space-y-2 p-4">
        <p className="font-display text-[15px] font-semibold leading-snug text-title">{draft.title}</p>
        {draft.categoryName ? (
          <p className="text-xs font-medium text-primary">
            {draft.categoryName}
            {draft.serviceName ? ` · ${draft.serviceName}` : ""}
          </p>
        ) : null}
        <p className="line-clamp-3 text-[13px] leading-relaxed text-copy">{draft.description}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-copy">
          {draft.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {draft.location}
            </span>
          ) : null}
          {draft.preferredDate ? (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
              {new Date(`${draft.preferredDate}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
            </span>
          ) : null}
          {draft.budget ? (
            <span className="inline-flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5 text-slate-400" />
              GH₵{draft.budget.toLocaleString()}
            </span>
          ) : null}
        </div>
        <Link
          href={href}
          className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Review &amp; post
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
