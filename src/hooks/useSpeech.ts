"use client";

import { useCallback, useRef, useState } from "react";

// ── Web Speech API type declarations ──────────────────────────────────────────
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

// ── Text-to-Speech ────────────────────────────────────────────────────────────
export function useTTS() {
  const [speaking, setSpeaking] = useState(false);

  const speak = useCallback((text: string, lang = "fr-FR", rate = 0.85) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = lang;
    utt.rate = rate;
    utt.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const frVoice =
      voices.find((v) => v.lang.startsWith("fr") && !v.name.includes("Google")) ??
      voices.find((v) => v.lang.startsWith("fr"));
    if (frVoice) utt.voice = frVoice;

    utt.onstart = () => setSpeaking(true);
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  return { speak, stop, speaking };
}

// ── Speech Recognition ────────────────────────────────────────────────────────
export interface STTResult {
  transcript: string;
  score: number;    // 0–100
  feedback: string;
}

function scorePronunciation(spoken: string, expected: string): STTResult {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z\s]/g, "")
      .trim();

  const spokenN = norm(spoken);
  const expectedN = norm(expected);

  if (spokenN === expectedN) {
    return { transcript: spoken, score: 100, feedback: "Perfeito! Pronúncia excelente! 🎯" };
  }

  const spokenWords = spokenN.split(/\s+/);
  const expectedWords = expectedN.split(/\s+/);
  const matches = spokenWords.filter((w) => expectedWords.includes(w)).length;
  const wordScore = Math.round((matches / Math.max(expectedWords.length, 1)) * 100);

  const longer = expectedN.length > spokenN.length ? expectedN : spokenN;
  const shorter = expectedN.length > spokenN.length ? spokenN : expectedN;
  let matchChars = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matchChars++;
  }
  const charScore = Math.round((matchChars / Math.max(longer.length, 1)) * 100);
  const score = Math.round(wordScore * 0.6 + charScore * 0.4);

  let feedback = "";
  if (score >= 85) feedback = "Muito bom! Quase perfeito. 👏";
  else if (score >= 65) feedback = "Bom esforço! Preste atenção nas nasais. 💪";
  else if (score >= 40) feedback = "Continue praticando! Ouça o áudio e repita. 🔊";
  else feedback = "Tente novamente — ouça o áudio primeiro. 👂";

  return { transcript: spoken, score, feedback };
}

export function useSTT() {
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<STTResult | null>(null);
  const recogRef = useRef<SpeechRecognitionInstance | null>(null);

  const startListening = useCallback(
    (expectedText: string, onResult: (r: STTResult) => void) => {
      if (typeof window === "undefined") return;

      const SpeechRecognitionCtor =
        window.SpeechRecognition ?? window.webkitSpeechRecognition;

      if (!SpeechRecognitionCtor) {
        const r: STTResult = {
          transcript: "",
          score: 0,
          feedback: "Reconhecimento de voz não suportado. Use o Chrome.",
        };
        setResult(r);
        onResult(r);
        return;
      }

      const recog = new SpeechRecognitionCtor();
      recog.lang = "fr-FR";
      recog.interimResults = false;
      recog.maxAlternatives = 3;
      recogRef.current = recog;

      recog.onstart = () => setListening(true);

      recog.onresult = (e: SpeechRecognitionEvent) => {
        const transcript = e.results[0][0].transcript;
        const r = scorePronunciation(transcript, expectedText);
        setResult(r);
        onResult(r);
      };

      recog.onerror = () => {
        setListening(false);
        const r: STTResult = {
          transcript: "",
          score: 0,
          feedback: "Não foi possível capturar áudio. Verifique o microfone.",
        };
        setResult(r);
        onResult(r);
      };

      recog.onend = () => setListening(false);
      recog.start();
    },
    []
  );

  const stopListening = useCallback(() => {
    recogRef.current?.stop();
    setListening(false);
  }, []);

  return { startListening, stopListening, listening, result, setResult };
}
