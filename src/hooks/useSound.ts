"use client";

import { useState, useCallback } from "react";

export type SoundType =
  | "correct"     // resposta certa → arpejo ascendente C-E-G
  | "wrong"       // resposta errada → descida suave, sem punição
  | "complete"    // lição concluída → fanfarra + acorde final
  | "achievement" // conquista → progressão épica
  | "xp"          // XP ganho → ping metálico
  | "levelup"     // subiu de nível → fanfarra especial
  | "click";      // navegação → toque sutil

let _ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!_ctx) {
    const W = window as Window & { webkitAudioContext?: new () => AudioContext };
    const Ctor = window.AudioContext ?? W.webkitAudioContext;
    if (!Ctor) return null;
    _ctx = new Ctor();
  }
  // Resume caso o navegador tenha suspendido o contexto
  if (_ctx.state === "suspended") {
    _ctx.resume();
  }
  return _ctx;
}

function note(
  ctx: AudioContext,
  freq: number,
  start: number,
  dur: number,
  vol = 0.35,
  wave: OscillatorType = "sine"
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

// Adiciona leve reverb via delay feedback
function withReverb(ctx: AudioContext, wet = 0.15) {
  const delay = ctx.createDelay(0.3);
  const feedback = ctx.createGain();
  const mix = ctx.createGain();
  delay.delayTime.value = 0.08;
  feedback.gain.value = wet;
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(ctx.destination);
  mix.connect(ctx.destination);
  mix.connect(delay);
  return mix;
}

const SOUNDS: Record<SoundType, (ctx: AudioContext) => void> = {
  // Arpejo maior C-E-G — sensação de acerto limpo
  correct: (ctx) => {
    const t = ctx.currentTime;
    note(ctx, 523.25, t, 0.22, 0.24);          // C5
    note(ctx, 659.25, t + 0.09, 0.22, 0.22);   // E5
    note(ctx, 783.99, t + 0.18, 0.30, 0.26);   // G5
  },

  // Descida suave C→Bb — "tente de novo", não punitivo
  wrong: (ctx) => {
    const t = ctx.currentTime;
    note(ctx, 440, t, 0.18, 0.16, "sine");         // A4
    note(ctx, 349.23, t + 0.18, 0.30, 0.12, "sine"); // F4 (descida suave)
  },

  // Escala completa + acorde triunfal
  complete: (ctx) => {
    const t = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.5];
    scale.forEach((f, i) => note(ctx, f, t + i * 0.07, 0.14, 0.18));
    // Acorde final C maior
    [523.25, 659.25, 783.99, 1046.5].forEach((f) =>
      note(ctx, f, t + 0.60, 0.9, 0.14, "sine")
    );
  },

  // Progressão épica crescente — para conquistas
  achievement: (ctx) => {
    const t = ctx.currentTime;
    const seq = [392.0, 493.88, 523.25, 659.25, 783.99];
    seq.forEach((f, i) => note(ctx, f, t + i * 0.11, 0.35, 0.18, "triangle"));
    // Shimmer final
    note(ctx, 1046.5, t + seq.length * 0.11, 0.6, 0.12, "sine");
  },

  // Ping duplo — leve e metálico
  xp: (ctx) => {
    const t = ctx.currentTime;
    note(ctx, 1046.5, t, 0.06, 0.16, "sine");          // C6
    note(ctx, 1318.5, t + 0.065, 0.09, 0.12, "sine");  // E6
  },

  // Level up: fanfarra curta tipo videogame retrô
  levelup: (ctx) => {
    const t = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    melody.forEach((f, i) => note(ctx, f, t + i * 0.09, 0.12, 0.2, "square"));
    note(ctx, 1318.5, t + melody.length * 0.09, 0.5, 0.18, "sine");
  },

  // Clique UI — quase imperceptível, só tátil
  click: (ctx) => {
    note(ctx, 900, ctx.currentTime, 0.04, 0.08, "sine");
  },
};

export function useSound() {
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("fl-sound-muted") === "1";
  });

  const play = useCallback(
    (type: SoundType) => {
      if (muted) return;
      const ctx = getCtx();
      if (!ctx) return;
      try {
        SOUNDS[type]?.(ctx);
      } catch {
        // ignora erros de audio (ex: tab em background)
      }
    },
    [muted]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      localStorage.setItem("fl-sound-muted", next ? "1" : "0");
      return next;
    });
  }, []);

  return { play, muted, toggleMute };
}
