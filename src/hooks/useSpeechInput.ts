"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/* ------------------------------------------------------------------ types */
/* Minimal Web Speech API typings: the TS DOM lib doesn't ship SpeechRecognition everywhere. */

interface SpeechAlternative {
  readonly transcript: string;
}

interface SpeechResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechAlternative;
}

interface SpeechResultList {
  readonly length: number;
  readonly [index: number]: SpeechResult;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechResultList;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((event: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noopSubscribe = () => () => {};

/* ------------------------------------------------------------------- hook */

const PRIMARY_LANG = "en-GH";
const FALLBACK_LANG = "en-US";

const ERROR_TEXT: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser settings to talk to the assistant.",
  "service-not-allowed": "Microphone access is blocked. Allow it in your browser settings to talk to the assistant.",
  "no-speech": "I didn't catch that. Tap the mic and try again.",
  network: "Voice input needs an internet connection. Check your connection and try again.",
  "audio-capture": "No microphone was found on this device.",
};

export type SpeechInputOptions = {
  /** Live (interim + final-so-far) transcript while the user is speaking. */
  onInterim?: (text: string) => void;
  /** The finished utterance. */
  onFinal: (text: string) => void;
  /** Called right before listening starts (from the user's tap). */
  onStart?: () => void;
};

export function useSpeechInput(options: SpeechInputOptions) {
  // Server snapshot is `false`, so SSR and hydration render "unsupported"; the client
  // re-checks after hydration (same effect as detecting in useEffect, without a mismatch).
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => getRecognitionCtor() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const begin = useCallback(function run(lang: string) {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalText = "";
    let delivered = false;
    let retrying = false;

    recognition.onstart = () => setListening(true);

    recognition.onresult = (event) => {
      let interim = "";
      finalText = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += transcript;
        else interim += transcript;
      }
      optionsRef.current.onInterim?.((finalText + interim).trim());
      if (finalText.trim() && !interim && !delivered) {
        delivered = true;
        optionsRef.current.onFinal(finalText.trim());
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "language-not-supported" && lang !== FALLBACK_LANG) {
        retrying = true;
        return;
      }
      if (event.error === "aborted") return;
      setError(ERROR_TEXT[event.error] ?? "Voice input stopped unexpectedly. Please try again.");
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      if (retrying) {
        run(FALLBACK_LANG);
        return;
      }
      // Some browsers end without marking the last chunk final: send what we heard.
      if (!delivered && finalText.trim()) {
        delivered = true;
        optionsRef.current.onFinal(finalText.trim());
      }
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      if (lang !== FALLBACK_LANG) {
        run(FALLBACK_LANG);
      } else {
        setListening(false);
        setError("Couldn't start voice input. Please try again.");
      }
    }
  }, []);

  const start = useCallback(() => {
    if (!getRecognitionCtor() || recognitionRef.current) return;
    setError(null);
    optionsRef.current.onStart?.();
    setListening(true);
    begin(PRIMARY_LANG);
  }, [begin]);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) recognition.stop();
    else setListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (recognitionRef.current) stop();
    else start();
  }, [start, stop]);

  const clearError = useCallback(() => setError(null), []);

  // Never leave the mic open after unmount.
  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.abort();
      }
    },
    [],
  );

  return { supported, listening, error, start, stop, toggle, clearError };
}
