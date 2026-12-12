"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};
const getSynth = () =>
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

/** Markdown/links -> plain speakable text. */
export function toSpeakableText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\bhttps?:\/\/\S+/gi, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*([-*•]|\d+[.)])\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/GH₵\s?/g, "cedis ")
    .replace(/[>#*_~|]/g, " ")
    .replace(/\n{2,}/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Short chunks: Chrome silently stops utterances that run longer than ~15s. */
function chunk(text: string, max = 220): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + sentence).length > max && current) {
      chunks.push(current.trim());
      current = "";
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const byLang = (lang: string) => voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang));
  const preferred = [...byLang("en-gb"), ...byLang("en-us")];
  return (
    preferred.find((v) => v.localService) ??
    preferred[0] ??
    byLang("en").find((v) => v.localService) ??
    byLang("en")[0]
  );
}

export function useSpeechOutput() {
  const supported = useSyncExternalStore(noopSubscribe, () => getSynth() !== null, () => false);
  const [speakingId, setSpeakingId] = useState<string | number | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  /** Bumped on every speak/stop so callbacks from cancelled utterances are ignored. */
  const sessionRef = useRef(0);

  useEffect(() => {
    const synth = getSynth();
    if (!synth) return;
    const sessions = sessionRef;
    const load = () => {
      voicesRef.current = synth.getVoices();
    };
    load();
    synth.addEventListener?.("voiceschanged", load);
    return () => {
      synth.removeEventListener?.("voiceschanged", load);
      sessions.current++;
      synth.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    sessionRef.current++;
    getSynth()?.cancel();
    setSpeakingId(null);
  }, []);

  /**
   * Reads `markdown` aloud. `onEnd` runs once when reading finishes or fails, or
   * straight away when nothing can be spoken; it does not run if the reading is
   * stopped or replaced by another one.
   */
  const speak = useCallback((id: string | number, markdown: string, onEnd?: () => void) => {
    const synth = getSynth();
    if (!synth) {
      onEnd?.();
      return;
    }
    const text = toSpeakableText(markdown);
    synth.cancel();
    const session = ++sessionRef.current;
    if (!text) {
      setSpeakingId(null);
      onEnd?.();
      return;
    }

    let ended = false;
    const finish = () => {
      if (ended || sessionRef.current !== session) return;
      ended = true;
      setSpeakingId(null);
      onEnd?.();
    };

    if (!voicesRef.current.length) voicesRef.current = synth.getVoices();
    const voice = pickVoice(voicesRef.current);
    const parts = chunk(text);

    parts.forEach((part, i) => {
      const utterance = new SpeechSynthesisUtterance(part);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? "en-GB";
      utterance.rate = 1;
      const isLast = i === parts.length - 1;
      utterance.onend = () => {
        if (isLast) finish();
      };
      utterance.onerror = finish;
      synth.speak(utterance);
    });
    setSpeakingId(id);
  }, []);

  const toggle = useCallback(
    (id: string | number, markdown: string) => {
      if (speakingId === id) stop();
      else speak(id, markdown);
    },
    [speakingId, speak, stop],
  );

  /**
   * iOS Safari only lets speech start from a user gesture. Call this inside a tap
   * (e.g. the mic button) so a reply that arrives later can still be read aloud.
   */
  const prime = useCallback(() => {
    const synth = getSynth();
    if (!synth || synth.speaking) return;
    const silent = new SpeechSynthesisUtterance(" ");
    silent.volume = 0;
    synth.speak(silent);
  }, []);

  return { supported, speakingId, speak, stop, toggle, prime };
}
