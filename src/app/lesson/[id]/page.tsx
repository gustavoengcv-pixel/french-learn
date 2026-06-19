"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, ChevronRight, CheckCircle2, XCircle, Zap,
  Volume2, VolumeX, Mic, MicOff, ArrowRight, RotateCcw,
  BookOpen, Target, Clock,
} from "lucide-react";
import { lessons } from "@/data/lessons";
import { useUserStore } from "@/store/userStore";
import { useTTS, useSTT } from "@/hooks/useSpeech";
import { useSound } from "@/hooks/useSound";
import type { Vocabulary, Exercise } from "@/types";
import { cn, checkAnswer, checkExactAnswer, extractAlternatives } from "@/lib/utils";

// ── Types for the interleaved step system ────────────────────────────────────
type StepKind =
  | "warmup"
  | "vocab_card"       // See word + audio
  | "write_french"     // Hear/see PT → type FR
  | "write_pt"         // See FR → type PT
  | "listen_type"      // Hear FR → type what you heard
  | "speak"            // See FR → speak it
  | "exercise"         // Original exercise (multiple_choice, fill_blank, etc.)
  | "mission"
  | "complete";

interface Step {
  kind: StepKind;
  vocab?: Vocabulary;
  exercise?: Exercise;
}

// ── Build interleaved steps ───────────────────────────────────────────────────
function buildSteps(vocab: Vocabulary[], exercises: Exercise[]): Step[] {
  const steps: Step[] = [{ kind: "warmup" }];

  vocab.forEach((v, i) => {
    // 1. Show vocab card with audio
    steps.push({ kind: "vocab_card", vocab: v });
    // 2. Immediately ask to type Portuguese translation
    steps.push({ kind: "write_pt", vocab: v });
    // 3. Every 2 words: type French from Portuguese
    if ((i + 1) % 2 === 0) {
      steps.push({ kind: "write_french", vocab: vocab[i - 1] ?? v });
    }
    // 4. Every 3 words: pronunciation exercise
    if ((i + 1) % 3 === 0) {
      steps.push({ kind: "speak", vocab: v });
    }
  });

  // Add original exercises
  exercises.forEach((ex) => steps.push({ kind: "exercise", exercise: ex }));

  steps.push({ kind: "mission" });
  steps.push({ kind: "complete" });
  return steps;
}

// ── Progress bar ─────────────────────────────────────────────────────────────
function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.round((current / Math.max(total - 1, 1)) * 100);
  return (
    <div className="h-2 bg-white/5 rounded-full overflow-hidden flex-1">
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500"
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

// ── Audio button ─────────────────────────────────────────────────────────────
function AudioBtn({ text, size = "md" }: { text: string; size?: "sm" | "md" | "lg" }) {
  const { speak, speaking } = useTTS();
  const sz = size === "lg" ? "w-12 h-12 text-xl" : size === "sm" ? "w-7 h-7 text-sm" : "w-9 h-9 text-base";
  return (
    <button
      onClick={() => speak(text)}
      className={cn(
        sz,
        "rounded-full flex items-center justify-center transition-all",
        speaking
          ? "bg-brand-500 text-white animate-pulse"
          : "bg-white/10 hover:bg-brand-500/30 text-zinc-300 hover:text-white"
      )}
      title="Ouvir pronúncia"
    >
      <Volume2 className={size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-6 h-6" : "w-4 h-4"} />
    </button>
  );
}

// ── Score ring ────────────────────────────────────────────────────────────────
function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? "#10b981" : score >= 55 ? "#f59e0b" : "#ef4444";
  const r = 32, c = 2 * Math.PI * r;
  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width="80" height="80">
        <circle cx="40" cy="40" r={r} strokeWidth="6" stroke="rgba(255,255,255,0.08)" fill="none" />
        <motion.circle
          cx="40" cy="40" r={r} strokeWidth="6" stroke={color} fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (score / 100) * c }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <span className="text-xl font-bold" style={{ color }}>{score}</span>
    </div>
  );
}

// ── STEP: Vocab Card ──────────────────────────────────────────────────────────
function VocabCardStep({ vocab, onNext, isFirst }: { vocab: Vocabulary; onNext: () => void; isFirst?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [audioPlayed, setAudioPlayed] = useState(false);
  const { speak } = useTTS();

  const playAudio = () => {
    speak(vocab.french);
    setAudioPlayed(true);
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-md mx-auto">
      <p className="text-xs text-zinc-500 uppercase tracking-widest">Nova Palavra</p>

      {/* Tutorial hint — só na primeira palavra */}
      {isFirst && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 bg-brand-600/10 border border-brand-500/20 rounded-xl px-4 py-2 text-xs text-brand-300"
        >
          <Volume2 className="w-3.5 h-3.5" />
          Clique em 🔊 para ouvir a pronúncia, depois toque no card para ver a tradução
        </motion.div>
      )}

      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={() => { if (audioPlayed) setRevealed(true); }}
        className="w-full glass rounded-3xl p-8 text-center relative overflow-hidden cursor-pointer"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600/5 to-violet-600/5" />
        <div className="relative space-y-3">
          <div className="flex items-center justify-center gap-3">
            <span className="text-4xl font-bold">{vocab.french}</span>
            <button
              onClick={(e) => { e.stopPropagation(); playAudio(); }}
              className="w-12 h-12 rounded-full bg-brand-600 hover:bg-brand-500 transition-all flex items-center justify-center shadow-glow"
              title="Ouvir pronúncia"
            >
              <Volume2 className="w-6 h-6 text-white" />
            </button>
          </div>
          {/* Fonética com explicação na primeira vez */}
          <div className="flex items-center justify-center gap-1.5">
            <p className="text-zinc-500 font-mono text-sm">/{vocab.phonetic}/</p>
            {isFirst && (
              <span className="text-xs text-zinc-700 italic">(MAIÚSCULAS = sílaba forte)</span>
            )}
          </div>

          <AnimatePresence>
            {!revealed ? (
              <motion.button
                key="reveal"
                exit={{ opacity: 0 }}
                onClick={() => setRevealed(true)}
                className="mt-4 text-xs text-brand-400 hover:text-brand-300 underline underline-offset-2"
              >
                Ver tradução
              </motion.button>
            ) : (
              <motion.div
                key="translation"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3 pt-2"
              >
                <p className="text-2xl font-semibold text-emerald-400">{vocab.portuguese}</p>
                <div className="bg-white/5 rounded-xl p-3 text-left">
                  <p className="text-sm italic text-zinc-300">"{vocab.example}"</p>
                  <p className="text-xs text-zinc-500 mt-1">{vocab.exampleTranslation}</p>
                  <AudioBtn text={vocab.example} size="sm" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <button
        onClick={onNext}
        className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 transition-colors px-6 py-3 rounded-xl font-medium"
      >
        Praticar esta palavra
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

// ── Gera opções de múltipla escolha para exercício de escrita ────────────────
function generateChoices(correct: string, allVocab: Vocabulary[], field: "portuguese" | "french"): string[] {
  const alternatives = extractAlternatives(correct);
  const correctDisplay = alternatives[0] ?? correct;

  const distractors = allVocab
    .map((v) => (field === "portuguese" ? v.portuguese : v.french))
    .filter((v) => {
      const vAlts = extractAlternatives(v);
      return !vAlts.some((a) => alternatives.includes(a));
    });

  const shuffled = distractors.sort(() => Math.random() - 0.5).slice(0, 3);
  return [correctDisplay, ...shuffled].sort(() => Math.random() - 0.5);
}

// ── STEP: Write (PT or FR) com matching flexível + opção de selecionar ───────
function WriteStep({
  vocab, direction, allVocab, onAnswer,
}: {
  vocab: Vocabulary;
  direction: "write_pt" | "write_french";
  allVocab: Vocabulary[];
  onAnswer: (correct: boolean) => void;
}) {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [mode, setMode] = useState<"type" | "choose">("choose");
  const [choices] = useState(() => {
    const field = direction === "write_pt" ? "portuguese" : "french";
    return generateChoices(
      direction === "write_pt" ? vocab.portuguese : vocab.french,
      allVocab,
      field
    );
  });
  const { speak } = useTTS();

  const expected = direction === "write_pt" ? vocab.portuguese : vocab.french;
  const prompt = direction === "write_pt" ? vocab.french : vocab.portuguese;
  const promptLabel = direction === "write_pt" ? "Como se traduz?" : "Como se escreve em francês?";
  const placeholder = direction === "write_pt" ? "Digite em português..." : "Digite em francês...";

  // Matching flexível — aceita qualquer alternativa válida
  const correct = checkAnswer(input, expected);

  // Para múltipla escolha, compara a opção clicada com as alternativas
  const choiceIsCorrect = (choice: string) => checkAnswer(choice, expected);

  const submitText = () => {
    if (!input.trim() || submitted) return;
    setSubmitted(true);
    if (direction === "write_french") speak(vocab.french, "fr-FR", 0.75);
    setTimeout(() => onAnswer(correct), 1400);
  };

  const submitChoice = (choice: string) => {
    if (submitted) return;
    setInput(choice);
    setSubmitted(true);
    const isOk = choiceIsCorrect(choice);
    if (isOk && direction === "write_french") speak(vocab.french, "fr-FR", 0.75);
    setTimeout(() => onAnswer(isOk), 1200);
  };

  const isCorrectFinal = mode === "type" ? correct : choiceIsCorrect(input);
  const hint = expected.split(/[\s/]/)[0];

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      <p className="text-xs text-zinc-500 uppercase tracking-widest text-center">{promptLabel}</p>

      {/* Palavra a ser traduzida */}
      <div className="glass rounded-2xl p-5 text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <span className="text-2xl font-bold">{prompt}</span>
          {direction === "write_pt" && <AudioBtn text={vocab.french} size="sm" />}
        </div>
        <p className="text-zinc-500 font-mono text-xs">/{vocab.phonetic}/</p>
        {showHint && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xs text-amber-400 mt-1"
          >
            💡 Começa com: <strong>{hint}</strong>
          </motion.p>
        )}
      </div>

      {/* Toggle modo */}
      {!submitted && (
        <div className="flex rounded-xl overflow-hidden border border-white/10 text-sm">
          <button
            onClick={() => setMode("choose")}
            className={cn(
              "flex-1 py-2 transition-colors font-medium",
              mode === "choose" ? "bg-brand-600 text-white" : "bg-white/5 text-zinc-400 hover:bg-white/10"
            )}
          >
            Selecionar
          </button>
          <button
            onClick={() => setMode("type")}
            className={cn(
              "flex-1 py-2 transition-colors font-medium",
              mode === "type" ? "bg-brand-600 text-white" : "bg-white/5 text-zinc-400 hover:bg-white/10"
            )}
          >
            Digitar
          </button>
        </div>
      )}

      {/* Modo: Selecionar */}
      {mode === "choose" && !submitted && (
        <div className="grid grid-cols-2 gap-2">
          {choices.map((choice) => (
            <button
              key={choice}
              onClick={() => submitChoice(choice)}
              className="p-4 glass border border-white/10 rounded-xl text-sm font-medium hover:border-brand-500/50 hover:bg-brand-600/10 transition-all text-left"
            >
              {choice}
            </button>
          ))}
        </div>
      )}

      {/* Modo: Selecionar — após responder */}
      {mode === "choose" && submitted && (
        <div className="grid grid-cols-2 gap-2">
          {choices.map((choice) => {
            const isSel = choice === input;
            const isOk = choiceIsCorrect(choice);
            return (
              <div
                key={choice}
                className={cn(
                  "p-4 rounded-xl text-sm font-medium border flex items-center justify-between gap-2",
                  isSel && isOk ? "bg-emerald-500/20 border-emerald-500" :
                  isSel && !isOk ? "bg-red-500/20 border-red-500" :
                  isOk ? "bg-emerald-500/10 border-emerald-500/40" :
                  "opacity-30 border-white/5"
                )}
              >
                <span>{choice}</span>
                {isSel && isOk && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
                {isSel && !isOk && <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
              </div>
            );
          })}
        </div>
      )}

      {/* Modo: Digitar */}
      {mode === "type" && (
        <>
          <input
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitText()}
            disabled={submitted}
            placeholder={placeholder}
            className={cn(
              "w-full bg-white/5 border rounded-xl px-4 py-3.5 text-base outline-none transition-all",
              submitted && correct ? "border-emerald-500 bg-emerald-500/10" :
              submitted && !correct ? "border-red-500 bg-red-500/10" :
              "border-white/10 focus:border-brand-500"
            )}
          />
          {!submitted && (
            <div className="flex gap-2">
              <button
                onClick={() => setShowHint(true)}
                className="flex-1 py-3 rounded-xl border border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 transition-colors text-sm"
              >
                💡 Ver dica
              </button>
              <button
                onClick={submitText}
                disabled={!input.trim()}
                className="flex-1 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors py-3 rounded-xl font-semibold text-sm"
              >
                Confirmar
              </button>
            </div>
          )}
        </>
      )}

      {/* Feedback */}
      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "rounded-xl p-4 flex items-start gap-3",
              isCorrectFinal
                ? "bg-emerald-500/10 border border-emerald-500/30"
                : "bg-red-500/10 border border-red-500/30"
            )}
          >
            {isCorrectFinal
              ? <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              : <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            }
            <div>
              <p className={cn("font-medium text-sm", isCorrectFinal ? "text-emerald-400" : "text-red-400")}>
                {isCorrectFinal ? "Correto!" : `Resposta correta: ${expected}`}
              </p>
              {!isCorrectFinal && mode === "type" && (
                <p className="text-xs text-zinc-400 mt-0.5">Você digitou: "{input}"</p>
              )}
              <p className="text-xs text-zinc-500 mt-1 italic">"{vocab.example}"</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── STEP: Listen & Type ───────────────────────────────────────────────────────
function ListenTypeStep({ vocab, onAnswer }: { vocab: Vocabulary; onAnswer: (correct: boolean) => void }) {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [played, setPlayed] = useState(false);
  const { speak } = useTTS();

  const normalize = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const isCorrect = normalize(input) === normalize(vocab.french);

  const playAudio = () => {
    speak(vocab.french, "fr-FR", 0.7);
    setPlayed(true);
  };

  const submit = () => {
    if (!input.trim() || submitted) return;
    setSubmitted(true);
    setTimeout(() => onAnswer(isCorrect), 1400);
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-5">
      <p className="text-xs text-zinc-500 uppercase tracking-widest text-center">Ouça e escreva</p>

      <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
        <p className="text-sm text-zinc-400">Clique para ouvir a palavra em francês</p>
        <button
          onClick={playAudio}
          className="w-20 h-20 rounded-full bg-brand-600 hover:bg-brand-500 transition-all flex items-center justify-center shadow-glow"
        >
          <Volume2 className="w-8 h-8 text-white" />
        </button>
        {played && (
          <button onClick={playAudio} className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
            <RotateCcw className="w-3 h-3" /> Ouvir novamente (mais devagar)
          </button>
        )}
      </div>

      {played && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <input
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            disabled={submitted}
            placeholder="Escreva o que ouviu em francês..."
            className={cn(
              "w-full bg-white/5 border rounded-xl px-4 py-3.5 text-base outline-none transition-all",
              submitted && isCorrect ? "border-emerald-500 bg-emerald-500/10" :
              submitted ? "border-red-500 bg-red-500/10" :
              "border-white/10 focus:border-brand-500"
            )}
          />
        </motion.div>
      )}

      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "rounded-xl p-4 flex items-start gap-3",
              isCorrect ? "bg-emerald-500/10 border border-emerald-500/30" : "bg-amber-500/10 border border-amber-500/30"
            )}
          >
            {isCorrect ? <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" /> : <XCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />}
            <div>
              <p className={cn("font-medium text-sm", isCorrect ? "text-emerald-400" : "text-amber-400")}>
                {isCorrect ? "Perfeito!" : `A palavra era: ${vocab.french}`}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">{vocab.portuguese}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!submitted && played && (
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors py-3.5 rounded-xl font-semibold"
        >
          Confirmar
        </button>
      )}
    </div>
  );
}

// ── STEP: Speak (Pronunciation) ───────────────────────────────────────────────
function SpeakStep({ vocab, onNext }: { vocab: Vocabulary; onNext: (score: number) => void }) {
  const { speak } = useTTS();
  const { startListening, stopListening, listening, result, setResult } = useSTT();
  const [phase, setPhase] = useState<"idle" | "recording" | "done">("idle");

  const handleRecord = () => {
    setResult(null);
    setPhase("recording");
    startListening(vocab.french, (r) => {
      setPhase("done");
      setTimeout(() => onNext(r.score), 1800);
    });
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-5">
      <p className="text-xs text-zinc-500 uppercase tracking-widest text-center">Pronúncia</p>

      <div className="glass rounded-2xl p-6 text-center space-y-3">
        <div className="flex items-center justify-center gap-3">
          <span className="text-3xl font-bold">{vocab.french}</span>
          <AudioBtn text={vocab.french} size="md" />
        </div>
        <p className="text-zinc-500 font-mono text-sm">/{vocab.phonetic}/</p>
        <p className="text-zinc-400 text-sm">{vocab.portuguese}</p>
        <div className="bg-white/5 rounded-xl p-3 text-left">
          <p className="text-xs italic text-zinc-400">"{vocab.example}"</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <p className="text-sm text-zinc-400">
          {phase === "idle" && "Ouça o áudio e depois grave sua pronúncia"}
          {phase === "recording" && "🎙️ Gravando... fale agora!"}
          {phase === "done" && "Processando..."}
        </p>

        {phase === "idle" && (
          <button
            onClick={handleRecord}
            className="w-20 h-20 rounded-full bg-rose-600 hover:bg-rose-500 transition-all flex items-center justify-center shadow-lg"
          >
            <Mic className="w-8 h-8 text-white" />
          </button>
        )}

        {phase === "recording" && (
          <button
            onClick={() => { stopListening(); setPhase("done"); }}
            className="w-20 h-20 rounded-full bg-rose-600 animate-pulse flex items-center justify-center shadow-lg"
          >
            <MicOff className="w-8 h-8 text-white" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-2xl p-5 flex items-center gap-5"
          >
            <ScoreRing score={result.score} />
            <div>
              <p className="font-semibold text-sm mb-1">{result.feedback}</p>
              {result.transcript && (
                <p className="text-xs text-zinc-500">Você disse: "{result.transcript}"</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pular — visível e acessível */}
      {phase === "idle" && (
        <button
          onClick={() => onNext(0)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm"
        >
          <MicOff className="w-4 h-4" />
          Pular exercício de pronúncia
        </button>
      )}
    </div>
  );
}

// ── STEP: Multiple Choice / Fill Blank / Translate ───────────────────────────
function ExerciseStep({
  exercise, onAnswer,
}: {
  exercise: Exercise;
  onAnswer: (correct: boolean, points: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const { speak } = useTTS();

  // Múltipla escolha: comparação exata (as opções já estão formatadas)
  // Digitação: comparação flexível (aceita alternativas e variações)
  const isCorrect = (ans: string) =>
    exercise.type === "multiple_choice"
      ? checkExactAnswer(ans, exercise.correctAnswer)
      : checkAnswer(ans, exercise.correctAnswer);

  const hint = exercise.correctAnswer.split(/[\s/]/)[0];

  const submit = (ans: string) => {
    if (submitted) return;
    setSubmitted(true);
    const correct = isCorrect(ans);
    if (correct && exercise.type !== "multiple_choice") speak("Très bien !", "fr-FR");
    setTimeout(() => onAnswer(correct, exercise.points), 1200);
  };

  const typeLabel: Record<string, string> = {
    multiple_choice: "Escolha a resposta correta",
    fill_blank: "Complete a frase",
    translate: "Tradução",
    word_order: "Organize as palavras",
    listen: "Escuta",
    speak: "Pronúncia",
    roleplay: "Roleplay",
    match: "Associação",
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-5">
      <p className="text-xs text-zinc-500 uppercase tracking-widest text-center">
        {typeLabel[exercise.type] ?? exercise.type}
      </p>

      <div className="glass rounded-2xl p-5">
        <p className="text-lg font-semibold leading-relaxed">{exercise.question}</p>
        {exercise.questionFr && (
          <div className="flex items-center gap-2 mt-1">
            <p className="text-zinc-400 text-sm italic">{exercise.questionFr}</p>
            <AudioBtn text={exercise.questionFr} size="sm" />
          </div>
        )}
      </div>

      {exercise.type === "multiple_choice" && exercise.options && (
        <div className="space-y-2">
          {exercise.options.map((opt) => {
            const isSel = selected === opt;
            const correct = isCorrect(opt);
            return (
              <button
                key={opt}
                disabled={submitted}
                onClick={() => { setSelected(opt); submit(opt); }}
                className={cn(
                  "w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between",
                  !submitted
                    ? "glass border-white/10 hover:border-brand-500/50 hover:bg-brand-600/10"
                    : isSel && correct ? "bg-emerald-500/20 border-emerald-500"
                    : isSel && !correct ? "bg-red-500/20 border-red-500"
                    : correct ? "bg-emerald-500/10 border-emerald-500/40"
                    : "opacity-40 border-white/5"
                )}
              >
                <span>{opt}</span>
                {submitted && correct && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                {submitted && isSel && !correct && <XCircle className="w-4 h-4 text-red-400" />}
              </button>
            );
          })}
        </div>
      )}

      {["translate", "fill_blank", "word_order"].includes(exercise.type) && (
        <div className="space-y-3">
          <input
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && input.trim() && submit(input)}
            disabled={submitted}
            placeholder="Sua resposta..."
            className={cn(
              "w-full bg-white/5 border rounded-xl px-4 py-3.5 text-base outline-none transition-all",
              submitted && isCorrect(input) ? "border-emerald-500 bg-emerald-500/10" :
              submitted ? "border-red-500 bg-red-500/10" :
              "border-white/10 focus:border-brand-500"
            )}
          />
          {showHint && !submitted && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-amber-400 px-1"
            >
              💡 Começa com: <strong>{hint}</strong>
            </motion.p>
          )}
          {!submitted && (
            <div className="flex gap-2">
              <button
                onClick={() => setShowHint(true)}
                className="px-4 py-3 rounded-xl border border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 transition-colors text-sm flex-shrink-0"
              >
                💡 Dica
              </button>
              <button
                onClick={() => input.trim() && submit(input)}
                disabled={!input.trim()}
                className="flex-1 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 transition-colors py-3 rounded-xl font-semibold"
              >
                Confirmar
              </button>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "rounded-xl p-4",
              isCorrect(selected ?? input)
                ? "bg-emerald-500/10 border border-emerald-500/30"
                : "bg-red-500/10 border border-red-500/30"
            )}
          >
            <div className="flex items-center gap-2 mb-1">
              {isCorrect(selected ?? input)
                ? <><CheckCircle2 className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400 font-medium text-sm">Correto! +{exercise.points} XP</span></>
                : <><XCircle className="w-4 h-4 text-red-400" /><span className="text-red-400 font-medium text-sm">Resposta: {exercise.correctAnswer}</span></>
              }
            </div>
            {exercise.explanation && (
              <p className="text-xs text-zinc-400 mt-1">{exercise.explanation}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── STEP: Mission ─────────────────────────────────────────────────────────────
function MissionStep({ lesson, onComplete }: { lesson: { dailyMission: { scenario: string; scenarioFr?: string; context: string; instructions: string; hints: string[] } }; onComplete: () => void }) {
  const { speak } = useTTS();
  const m = lesson.dailyMission;
  return (
    <div className="w-full max-w-lg mx-auto space-y-5">
      <p className="text-xs text-zinc-500 uppercase tracking-widest text-center">Missão do Dia</p>
      <div className="glass rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="font-bold text-xl">{m.scenario}</h3>
          {m.scenarioFr && (
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-zinc-500 italic text-sm">{m.scenarioFr}</p>
              <AudioBtn text={m.scenarioFr} size="sm" />
            </div>
          )}
        </div>
        <p className="text-zinc-300 text-sm leading-relaxed">{m.context}</p>
        <div className="bg-white/5 rounded-xl p-4">
          <p className="text-sm font-medium mb-1">📋 Sua Missão:</p>
          <p className="text-sm text-zinc-300">{m.instructions}</p>
        </div>
        {m.hints.length > 0 && (
          <div>
            <p className="text-xs text-zinc-500 mb-2">💡 Dicas:</p>
            <ul className="space-y-1.5">
              {m.hints.map((h, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-zinc-400">
                  <span className="text-brand-400 mt-0.5">›</span>
                  <span>{h}</span>
                  <AudioBtn text={h} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <button
        onClick={onComplete}
        className="w-full bg-brand-600 hover:bg-brand-500 transition-colors py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2"
      >
        Missão Completa! <CheckCircle2 className="w-5 h-5" />
      </button>
    </div>
  );
}

// ── STEP: Complete ────────────────────────────────────────────────────────────
function CompleteStep({
  lesson, xpEarned, correctCount, totalCount, speakScores, onNext, onDashboard,
}: {
  lesson: { xpReward: number; vocabulary: unknown[]; dayNumber: number };
  xpEarned: number;
  correctCount: number;
  totalCount: number;
  speakScores: number[];
  onNext: () => void;
  onDashboard: () => void;
}) {
  const { speak } = useTTS();
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;
  const avgPronunciation = speakScores.length > 0
    ? Math.round(speakScores.reduce((a, b) => a + b, 0) / speakScores.length)
    : null;
  const isDay1 = lesson.dayNumber === 1;

  useEffect(() => {
    const phrase = isDay1
      ? "Félicitations ! Vous avez commencé votre voyage en français !"
      : "Félicitations ! Très bien !";
    setTimeout(() => speak(phrase, "fr-FR"), 600);
  }, [speak, isDay1]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center max-w-md mx-auto space-y-6"
    >
      {/* Celebração especial no Dia 1 */}
      {isDay1 ? (
        <>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 180, delay: 0.1 }}
            className="text-7xl"
          >🎉</motion.div>
          <div>
            <p className="text-brand-400 text-sm font-medium mb-1 uppercase tracking-widest">Sua jornada começou!</p>
            <h2 className="text-3xl font-bold">Première Leçon Complète!</h2>
            <p className="text-zinc-400 mt-1 italic text-sm">(Primeira lição completa!)</p>
            <p className="text-zinc-300 text-sm mt-3 leading-relaxed">
              Você acabou de aprender suas primeiras palavras em francês.<br/>
              Continue amanhã para manter o ritmo — 20 minutos por dia fazem toda a diferença! 💪
            </p>
          </div>
        </>
      ) : (
        <>
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
            className="text-7xl block"
          >🏆</motion.span>
          <div>
            <h2 className="text-3xl font-bold">Lição Completa!</h2>
            <p className="text-zinc-400 mt-1 italic">Félicitations !</p>
          </div>
        </>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-amber-400">+{xpEarned}</div>
          <div className="text-xs text-zinc-500 mt-1">XP Ganho</div>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-emerald-400">{accuracy}%</div>
          <div className="text-xs text-zinc-500 mt-1">Acertos</div>
        </div>
        {avgPronunciation !== null ? (
          <div className="glass rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-brand-400">{avgPronunciation}</div>
            <div className="text-xs text-zinc-500 mt-1">Pronúncia</div>
          </div>
        ) : (
          <div className="glass rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-brand-400">{lesson.vocabulary.length}</div>
            <div className="text-xs text-zinc-500 mt-1">Palavras</div>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          onClick={onDashboard}
          className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors py-3 rounded-xl font-medium"
        >
          Dashboard
        </button>
        <button
          onClick={onNext}
          className="flex-1 bg-brand-600 hover:bg-brand-500 transition-colors py-3 rounded-xl font-medium flex items-center justify-center gap-2"
        >
          Próxima <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
export default function LessonPage() {
  const router = useRouter();
  const params = useParams();
  const { completeLesson, updateStreak } = useUserStore();

  const lessonId = params.id as string;
  const lesson = lessons.find((l) => l.id === lessonId);

  const { play, muted, toggleMute } = useSound();

  const [steps, setSteps] = useState<Step[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [speakScores, setSpeakScores] = useState<number[]>([]);
  const [completed, setCompleted] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  useEffect(() => {
    if (lesson) setSteps(buildSteps(lesson.vocabulary, lesson.exercises));
  }, [lesson]);

  const advance = useCallback(() => {
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }, [steps.length]);

  const handleAnswer = useCallback((isCorrect: boolean, points = 10) => {
    setTotal((t) => t + 1);
    if (isCorrect) {
      setCorrect((c) => c + 1);
      setXpEarned((x) => x + points);
      play("correct");
    } else {
      play("wrong");
    }
    setTimeout(advance, 400);
  }, [advance, play]);

  const handleSpeakResult = useCallback((score: number) => {
    if (score > 0) setSpeakScores((s) => [...s, score]);
    setTimeout(advance, 400);
  }, [advance]);

  const handleComplete = useCallback(() => {
    if (lesson && !completed) {
      setCompleted(true);
      const wordIds = lesson.vocabulary.map((v) => v.id);
      completeLesson(lesson.id, lesson.xpReward + xpEarned, wordIds);
      updateStreak();
      play("complete");
    }
    advance();
  }, [lesson, completed, xpEarned, completeLesson, updateStreak, advance, play]);

  if (!lesson) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-zinc-400 mb-4">Lição não encontrada</p>
          <button onClick={() => router.push("/dashboard")} className="text-brand-400 underline">
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentStep = steps[stepIndex];
  const stepsLeft = Math.max(0, steps.length - stepIndex - 1);
  const minsLeft = Math.ceil(stepsLeft * 0.5);

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col relative overflow-hidden">
      {/* Aurora decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-20 w-[500px] h-[500px] rounded-full bg-brand-600/20 blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-violet-600/18 blur-[90px]" />
      </div>
      {/* Exit Confirmation Modal */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Sair da lição?</h3>
            <p className="text-zinc-400 text-sm mb-6">Seu progresso nessa sessão será perdido. Você pode recomeçar depois.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowExitModal(false)}
                className="flex-1 py-2 rounded-xl border border-white/10 text-zinc-300 hover:bg-white/5 transition-colors text-sm font-medium"
              >
                Continuar
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                className="flex-1 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-colors text-sm font-medium"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-white/5 sticky top-0 z-10 bg-[#09090b]/90 backdrop-blur-sm">
        <button
          onClick={() => setShowExitModal(true)}
          className="text-zinc-500 hover:text-white transition-colors p-1"
        >
          <X className="w-5 h-5" />
        </button>
        <ProgressBar current={stepIndex} total={steps.length} />
        <div className="flex items-center gap-2 min-w-fit">
          {minsLeft > 0 && (
            <span className="text-zinc-500 text-xs hidden sm:block">~{minsLeft}min</span>
          )}
          <button
            onClick={toggleMute}
            className="text-zinc-500 hover:text-white transition-colors p-1"
            title={muted ? "Ativar sons" : "Silenciar"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-1 text-amber-400 text-sm font-bold min-w-[48px] justify-end">
            <Zap className="w-4 h-4" />
            {xpEarned}
          </div>
        </div>
      </div>

      {/* Lesson header (warmup only) */}
      {currentStep?.kind !== "warmup" && currentStep?.kind !== "complete" && (
        <div className="px-4 sm:px-6 py-2 border-b border-white/5">
          <p className="text-xs text-zinc-600 text-center">
            Dia {lesson.dayNumber} • {lesson.titlePt}
            <span className="italic ml-1">({lesson.title})</span>
          </p>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={stepIndex}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-xl"
          >
            {currentStep?.kind === "warmup" && (
              <div className="text-center max-w-lg mx-auto space-y-5">
                <span className="text-6xl">☀️</span>
                <div>
                  <h2 className="text-3xl font-bold mb-1">{lesson.titlePt}</h2>
                  <p className="text-zinc-400 italic">{lesson.title}</p>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed">{lesson.description}</p>
                <div className="flex items-center justify-center gap-6 text-sm text-zinc-500">
                  <span className="flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-brand-400" />{lesson.vocabulary.length} palavras</span>
                  <span className="flex items-center gap-1.5"><Target className="w-4 h-4 text-violet-400" />{lesson.exercises.length} exercícios</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-zinc-500" />{lesson.duration} min</span>
                </div>
                <button
                  onClick={advance}
                  className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500 transition-colors px-8 py-3.5 rounded-xl font-semibold"
                >
                  Começar <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {currentStep?.kind === "vocab_card" && currentStep.vocab && (
              <VocabCardStep
                vocab={currentStep.vocab}
                onNext={advance}
                isFirst={stepIndex === 1}
              />
            )}

            {(currentStep?.kind === "write_pt" || currentStep?.kind === "write_french") && currentStep.vocab && (
              <WriteStep
                vocab={currentStep.vocab}
                direction={currentStep.kind}
                allVocab={lesson.vocabulary}
                onAnswer={handleAnswer}
              />
            )}

            {currentStep?.kind === "listen_type" && currentStep.vocab && (
              <ListenTypeStep vocab={currentStep.vocab} onAnswer={handleAnswer} />
            )}

            {currentStep?.kind === "speak" && currentStep.vocab && (
              <SpeakStep vocab={currentStep.vocab} onNext={handleSpeakResult} />
            )}

            {currentStep?.kind === "exercise" && currentStep.exercise && (
              <ExerciseStep exercise={currentStep.exercise} onAnswer={handleAnswer} />
            )}

            {currentStep?.kind === "mission" && (
              <MissionStep lesson={lesson} onComplete={handleComplete} />
            )}

            {currentStep?.kind === "complete" && (
              <CompleteStep
                lesson={lesson}
                xpEarned={lesson.xpReward + xpEarned}
                correctCount={correct}
                totalCount={total}
                speakScores={speakScores}
                onNext={() => {
                  const next = lessons.find((l) => l.dayNumber === lesson.dayNumber + 1);
                  router.push(next ? `/lesson/${next.id}` : "/dashboard");
                }}
                onDashboard={() => router.push("/dashboard")}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Step counter */}
      {currentStep?.kind !== "warmup" && currentStep?.kind !== "complete" && (
        <div className="py-3 text-center">
          <p className="text-xs text-zinc-700">
            {stepIndex} / {steps.length - 1}
          </p>
        </div>
      )}
    </div>
  );
}
