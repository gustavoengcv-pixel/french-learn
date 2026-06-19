"use client";

import { useState, useEffect, useCallback, useMemo, useTransition } from "react";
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
import { cn, checkAnswer, checkExactAnswer, extractAlternatives, CITY_PHASES } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────────
type StepKind =
  | "warmup" | "vocab_card" | "write_french" | "write_pt"
  | "listen_type" | "speak" | "exercise" | "mission" | "complete";

interface Step { kind: StepKind; vocab?: Vocabulary; exercise?: Exercise; }

interface FeedbackState {
  correct: boolean;
  claireLine: string;
  correctAnswer?: string;
}

// ── Claire messages ────────────────────────────────────────────────────────────
const CLAIRE_CORRECT = [
  "Très bien ! Continuez comme ça !",
  "Parfait ! Vous apprenez vite !",
  "Excellent ! Je suis fière de vous !",
  "Bravo ! Vous maîtrisez ça !",
  "C'est magnifique ! Encore !",
  "Formidable ! Vous progressez !",
];
const CLAIRE_WRONG = [
  "Pas de problème — on apprend ensemble !",
  "Presque ! Vous allez y arriver !",
  "Ne vous découragez pas, c'est normal !",
  "Chaque erreur est une leçon. On continue !",
];
const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

// ── Build interleaved steps ────────────────────────────────────────────────────
function buildSteps(vocab: Vocabulary[], exercises: Exercise[]): Step[] {
  const steps: Step[] = [{ kind: "warmup" }];
  vocab.forEach((v, i) => {
    steps.push({ kind: "vocab_card", vocab: v });
    steps.push({ kind: "write_pt", vocab: v });
    if ((i + 1) % 2 === 0) steps.push({ kind: "write_french", vocab: vocab[i - 1] ?? v });
    if ((i + 1) % 3 === 0) steps.push({ kind: "speak", vocab: v });
  });
  exercises.forEach((ex) => steps.push({ kind: "exercise", exercise: ex }));
  steps.push({ kind: "mission" });
  steps.push({ kind: "complete" });
  return steps;
}

const LETTERS = ["A", "B", "C", "D"];

// ── Confetti ───────────────────────────────────────────────────────────────────
function Confetti() {
  const pieces = useMemo(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: `${(i * 3.4 + 2) % 96}%`,
      color: ["#7c3aed","#06b6d4","#f59e0b","#22c55e","#e11d48","#a855f7","#f97316","#0891b2"][i % 8],
      delay: (i * 0.05) % 0.85,
      dur: 1.7 + (i % 6) * 0.22,
      rot: (i * 49) % 540,
      size: 7 + (i % 4) * 3,
      round: i % 3 === 0,
    })), []
  );
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
      {pieces.map(p => (
        <motion.div key={p.id}
          initial={{ y: -20, opacity: 1, rotate: 0 }}
          animate={{ y: "110vh", opacity: [1, 1, 0], rotate: p.rot }}
          transition={{ duration: p.dur, delay: p.delay, ease: "easeIn" }}
          className="absolute top-0"
          style={{ left: p.left, width: p.size, height: p.size, background: p.color, borderRadius: p.round ? "50%" : 2 }}
        />
      ))}
    </div>
  );
}

// ── Progress Bar ───────────────────────────────────────────────────────────────
function ProgressBar({ current, total, color }: { current: number; total: number; color: string }) {
  const pct = Math.round((current / Math.max(total - 1, 1)) * 100);
  return (
    <div className="h-3 rounded-full overflow-hidden flex-1" style={{ background: "rgba(255,255,255,0.08)" }}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: `linear-gradient(90deg, ${color}, #a855f7, #06b6d4)` }}
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

// ── Audio Button ───────────────────────────────────────────────────────────────
function AudioBtn({ text, lang = "fr-FR", size = "md" }: { text: string; lang?: string; size?: "sm" | "md" | "lg" }) {
  const { speak, speaking } = useTTS();
  const sz = size === "lg" ? "w-12 h-12" : size === "sm" ? "w-7 h-7" : "w-9 h-9";
  const isz = size === "lg" ? "w-6 h-6" : size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  return (
    <button onClick={() => speak(text, lang)}
      className={cn(sz, "rounded-full flex items-center justify-center transition-all flex-shrink-0",
        speaking ? "bg-quest-600 text-white scale-105" : "bg-white/10 hover:bg-quest-600/30 text-zinc-300 hover:text-white"
      )}>
      <Volume2 className={isz} />
    </button>
  );
}

// ── Score Ring ─────────────────────────────────────────────────────────────────
function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? "#22c55e" : score >= 55 ? "#f59e0b" : "#ef4444";
  const r = 32, c = 2 * Math.PI * r;
  return (
    <div className="relative w-20 h-20 flex items-center justify-center flex-shrink-0">
      <svg className="absolute inset-0 -rotate-90" width="80" height="80">
        <circle cx="40" cy="40" r={r} strokeWidth="6" stroke="rgba(255,255,255,0.06)" fill="none" />
        <motion.circle cx="40" cy="40" r={r} strokeWidth="6" stroke={color} fill="none"
          strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (score / 100) * c }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <span className="text-xl font-bold" style={{ color }}>{score}</span>
    </div>
  );
}

// ── Feedback Bar (Duolingo-style) ──────────────────────────────────────────────
function FeedbackBar({ feedback, onContinue }: { feedback: FeedbackState | null; onContinue: () => void }) {
  return (
    <AnimatePresence>
      {feedback && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
          className={cn(
            "fixed bottom-0 left-0 right-0 z-40 px-4 pt-4 pb-20 md:pb-5 border-t",
            feedback.correct
              ? "border-emerald-500/20"
              : "border-red-500/20"
          )}
          style={{
            background: feedback.correct
              ? "rgba(5,46,22,0.97)"
              : "rgba(69,10,10,0.97)",
            backdropFilter: "blur(24px)",
          }}
        >
          <div className="max-w-2xl mx-auto flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-lg flex-shrink-0">
              🤖
            </div>
            <div className="flex-1 min-w-0">
              <p className={cn("font-bold text-sm", feedback.correct ? "text-emerald-400" : "text-red-400")}>
                {feedback.correct ? "Correto!" : `Resposta: ${feedback.correctAnswer ?? ""}`}
              </p>
              <p className="text-xs text-zinc-300 italic truncate">{feedback.claireLine}</p>
            </div>
            <button onClick={onContinue}
              className={cn(
                "flex-shrink-0 flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-white text-sm transition-all hover:brightness-110 active:scale-95",
                feedback.correct ? "bg-emerald-500 hover:bg-emerald-400" : "bg-red-500 hover:bg-red-400"
              )}>
              Continuar
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── STEP: Vocab Card ───────────────────────────────────────────────────────────
function VocabCardStep({ vocab, onNext, isFirst, cityColor }: {
  vocab: Vocabulary; onNext: () => void; isFirst?: boolean; cityColor: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const { speak } = useTTS();

  useEffect(() => {
    const t = setTimeout(() => speak(vocab.french, "fr-FR"), 500);
    return () => clearTimeout(t);
  }, [vocab.french, speak]);

  return (
    <div className="w-full space-y-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">Nova Palavra</p>

      {isFirst && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs text-quest-300 mx-auto max-w-sm text-center"
          style={{ background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.2)" }}>
          <Volume2 className="w-3.5 h-3.5 flex-shrink-0" />
          Clique em 🔊 para ouvir, depois toque no card para ver a tradução
        </motion.div>
      )}

      <motion.div
        initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative rounded-3xl overflow-hidden cursor-pointer select-none"
        style={{
          background: `linear-gradient(135deg, ${cityColor}20 0%, rgba(10,14,28,0.97) 60%)`,
          border: `1px solid ${cityColor}28`,
        }}
        onClick={() => setRevealed(true)}
      >
        {/* Top glow line */}
        <div className="absolute top-0 left-0 right-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${cityColor}60, transparent)` }} />

        <div className="p-8 md:p-10 text-center space-y-4">
          <div className="flex items-center justify-center gap-4">
            <span className="text-5xl md:text-6xl font-bold text-white tracking-tight">{vocab.french}</span>
            <button
              onClick={(e) => { e.stopPropagation(); speak(vocab.french, "fr-FR"); }}
              className="w-12 h-12 rounded-full text-white flex items-center justify-center transition-all hover:scale-105 flex-shrink-0"
              style={{ background: `linear-gradient(135deg, ${cityColor}, ${cityColor}bb)` }}>
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

          <p className="text-zinc-500 font-mono text-base">/{vocab.phonetic}/</p>

          <AnimatePresence>
            {!revealed ? (
              <motion.div key="tap" exit={{ opacity: 0 }}>
                <span className="text-xs text-zinc-600 hover:text-zinc-400 cursor-pointer underline underline-offset-2">
                  Toque para ver a tradução
                </span>
              </motion.div>
            ) : (
              <motion.div key="rev" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 pt-1">
                <p className="text-3xl font-semibold text-emerald-400">{vocab.portuguese}</p>
                <div className="rounded-2xl p-4 text-left" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-start gap-2">
                    <p className="text-sm italic text-zinc-300 flex-1">"{vocab.example}"</p>
                    <AudioBtn text={vocab.example} size="sm" />
                  </div>
                  <p className="text-xs text-zinc-600 mt-1">{vocab.exampleTranslation}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <button onClick={onNext}
        className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all hover:brightness-110 active:scale-[0.98] flex items-center justify-center gap-2"
        style={{ background: `linear-gradient(135deg, ${cityColor}, ${cityColor}cc)` }}>
        Praticar esta palavra
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}

// ── Generate choices ───────────────────────────────────────────────────────────
function generateChoices(correct: string, allVocab: Vocabulary[], field: "portuguese" | "french"): string[] {
  const alternatives = extractAlternatives(correct);
  const correctDisplay = alternatives[0] ?? correct;
  const distractors = allVocab
    .map((v) => (field === "portuguese" ? v.portuguese : v.french))
    .filter((v) => !extractAlternatives(v).some((a) => alternatives.includes(a)));
  const shuffled = distractors.sort(() => Math.random() - 0.5).slice(0, 3);
  return [correctDisplay, ...shuffled].sort(() => Math.random() - 0.5);
}

// ── STEP: Write PT or FR ───────────────────────────────────────────────────────
function WriteStep({
  vocab, direction, allVocab, onAnswer,
}: {
  vocab: Vocabulary;
  direction: "write_pt" | "write_french";
  allVocab: Vocabulary[];
  onAnswer: (correct: boolean, points?: number, explanation?: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [shake, setShake] = useState(false);
  const { speak } = useTTS();

  const choices = useMemo(() => {
    const field = direction === "write_pt" ? "portuguese" : "french";
    return generateChoices(
      direction === "write_pt" ? vocab.portuguese : vocab.french,
      allVocab, field
    );
  }, [direction, vocab, allVocab]);

  const expected = direction === "write_pt" ? vocab.portuguese : vocab.french;
  const prompt = direction === "write_pt" ? vocab.french : vocab.portuguese;
  const label = direction === "write_pt" ? "Como se traduz?" : "Como se escreve em francês?";
  const choiceIsCorrect = (c: string) => checkAnswer(c, expected);

  const submitChoice = (choice: string) => {
    if (submitted) return;
    setSelected(choice);
    setSubmitted(true);
    const isOk = choiceIsCorrect(choice);
    if (isOk && direction === "write_french") speak(vocab.french, "fr-FR", 0.75);
    if (!isOk) { setShake(true); setTimeout(() => setShake(false), 500); }
    onAnswer(isOk, 10, expected);
  };

  return (
    <div className="w-full space-y-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">{label}</p>

      {/* Prompt */}
      <div className="rounded-2xl p-5 text-center"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center justify-center gap-3 mb-1">
          <span className="text-3xl md:text-4xl font-bold text-white">{prompt}</span>
          {direction === "write_pt" && <AudioBtn text={vocab.french} />}
        </div>
        <p className="text-zinc-600 font-mono text-sm">/{vocab.phonetic}/</p>
      </div>

      {/* Choices */}
      <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-3", shake && "animate-shake")}>
        {choices.map((choice, idx) => {
          const isSel = selected === choice;
          const isOk = submitted && choiceIsCorrect(choice);
          return (
            <button key={choice} disabled={submitted}
              onClick={() => submitChoice(choice)}
              className={cn(
                "relative flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left min-h-[60px]",
                !submitted
                  ? "border-white/10 bg-white/[0.03] hover:border-quest-500/50 hover:bg-quest-600/[0.08] hover:scale-[1.01] active:scale-[0.99]"
                  : isSel && isOk
                  ? "border-emerald-500 bg-emerald-500/15"
                  : isSel && !isOk
                  ? "border-red-500 bg-red-500/15"
                  : isOk
                  ? "border-emerald-500/40 bg-emerald-500/[0.08]"
                  : "border-white/5 opacity-30"
              )}>
              <div className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0",
                !submitted ? "bg-white/[0.08] text-zinc-400"
                : isSel && isOk ? "bg-emerald-500 text-white"
                : isSel && !isOk ? "bg-red-500 text-white"
                : isOk ? "bg-emerald-500/20 text-emerald-400"
                : "bg-white/5 text-zinc-600"
              )}>
                {submitted && isSel && isOk ? <CheckCircle2 className="w-4 h-4" /> :
                 submitted && isSel && !isOk ? <XCircle className="w-4 h-4" /> :
                 LETTERS[idx] ?? idx + 1}
              </div>
              <span className={cn("font-medium text-sm leading-snug",
                submitted && !isSel && !isOk ? "text-zinc-600" : "text-white"
              )}>
                {choice}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── STEP: Listen & Type ────────────────────────────────────────────────────────
function ListenTypeStep({ vocab, onAnswer }: {
  vocab: Vocabulary;
  onAnswer: (c: boolean, p?: number, exp?: string) => void;
}) {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [played, setPlayed] = useState(false);
  const [shake, setShake] = useState(false);
  const { speak } = useTTS();

  const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const isCorrect = normalize(input) === normalize(vocab.french);

  const submit = () => {
    if (!input.trim() || submitted) return;
    setSubmitted(true);
    if (!isCorrect) { setShake(true); setTimeout(() => setShake(false), 500); }
    onAnswer(isCorrect, 10, vocab.french);
  };

  return (
    <div className="w-full space-y-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">Ouça e escreva</p>

      <div className="rounded-3xl p-8 flex flex-col items-center gap-5 text-center"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <p className="text-sm text-zinc-400">Clique para ouvir a palavra em francês</p>
        <button onClick={() => { speak(vocab.french, "fr-FR", 0.7); setPlayed(true); }}
          className="w-20 h-20 rounded-full text-white flex items-center justify-center transition-all hover:scale-105"
          style={{ background: "linear-gradient(135deg, #7c3aed, #9333ea)", boxShadow: "0 0 32px rgba(124,58,237,0.4)" }}>
          <Volume2 className="w-8 h-8" />
        </button>
        {played && (
          <button onClick={() => speak(vocab.french, "fr-FR", 0.55)} className="text-xs text-quest-400 hover:text-quest-300 flex items-center gap-1">
            <RotateCcw className="w-3 h-3" /> Ouvir mais devagar
          </button>
        )}
      </div>

      {played && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={shake ? "animate-shake" : ""}>
          <input
            autoFocus type="text" value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            disabled={submitted}
            placeholder="Escreva o que ouviu em francês..."
            className={cn(
              "w-full rounded-2xl px-5 py-4 text-lg outline-none transition-all font-medium placeholder:text-zinc-600",
              submitted && isCorrect ? "border-2 border-emerald-500 bg-emerald-500/10 text-white"
              : submitted ? "border-2 border-red-500 bg-red-500/10 text-white"
              : "border-2 border-white/10 bg-white/[0.05] text-white focus:border-quest-500"
            )}
          />
        </motion.div>
      )}

      {played && !submitted && (
        <button onClick={submit} disabled={!input.trim()}
          className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "linear-gradient(135deg, #7c3aed, #9333ea)" }}>
          Confirmar
        </button>
      )}
    </div>
  );
}

// ── STEP: Speak ────────────────────────────────────────────────────────────────
function SpeakStep({ vocab, onNext }: { vocab: Vocabulary; onNext: (score: number) => void }) {
  const { speak } = useTTS();
  const { startListening, stopListening, result, setResult } = useSTT();
  const [phase, setPhase] = useState<"idle" | "recording" | "done">("idle");

  const handleRecord = () => {
    setResult(null);
    setPhase("recording");
    startListening(vocab.french, (r) => {
      setPhase("done");
      setTimeout(() => onNext(r.score), 2200);
    });
  };

  return (
    <div className="w-full space-y-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">Pronúncia</p>

      <div className="rounded-3xl p-6 text-center space-y-4"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center justify-center gap-3">
          <span className="text-4xl font-bold">{vocab.french}</span>
          <AudioBtn text={vocab.french} size="md" />
        </div>
        <p className="text-zinc-500 font-mono">/{vocab.phonetic}/</p>
        <p className="text-zinc-400 text-sm">{vocab.portuguese}</p>
        <div className="rounded-xl p-3 text-left" style={{ background: "rgba(255,255,255,0.04)" }}>
          <p className="text-xs italic text-zinc-400">"{vocab.example}"</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        {phase !== "done" && (
          <p className="text-sm text-zinc-400">
            {phase === "idle" ? "Ouça e depois grave sua pronúncia" : "🎙️ Gravando — fale agora!"}
          </p>
        )}
        {phase === "idle" && (
          <button onClick={handleRecord}
            className="w-20 h-20 rounded-full text-white flex items-center justify-center transition-all hover:scale-105 shadow-lg"
            style={{ background: "linear-gradient(135deg, #e11d48, #f97316)" }}>
            <Mic className="w-8 h-8" />
          </button>
        )}
        {phase === "recording" && (
          <button onClick={() => { stopListening(); setPhase("done"); }}
            className="w-20 h-20 rounded-full bg-rose-600 animate-pulse flex items-center justify-center shadow-lg">
            <MicOff className="w-8 h-8 text-white" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-5 flex items-center gap-5"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <ScoreRing score={result.score} />
            <div>
              <p className="font-semibold text-sm mb-1">{result.feedback}</p>
              {result.transcript && <p className="text-xs text-zinc-500">Você disse: "{result.transcript}"</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "idle" && (
        <button onClick={() => onNext(0)}
          className="w-full py-3.5 rounded-2xl border border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm flex items-center justify-center gap-2">
          <MicOff className="w-4 h-4" /> Pular exercício de pronúncia
        </button>
      )}
    </div>
  );
}

// ── STEP: Exercise ─────────────────────────────────────────────────────────────
function ExerciseStep({ exercise, onAnswer }: {
  exercise: Exercise;
  onAnswer: (correct: boolean, points: number, explanation?: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [shake, setShake] = useState(false);
  const { speak } = useTTS();

  const isCorrect = (ans: string) =>
    exercise.type === "multiple_choice"
      ? checkExactAnswer(ans, exercise.correctAnswer)
      : checkAnswer(ans, exercise.correctAnswer);

  const hint = exercise.correctAnswer.split(/[\s/]/)[0];

  const submit = (ans: string) => {
    if (submitted) return;
    setSubmitted(true);
    const correct = isCorrect(ans);
    if (!correct) { setShake(true); setTimeout(() => setShake(false), 500); }
    if (correct && exercise.type !== "multiple_choice") speak("Très bien !", "fr-FR");
    onAnswer(correct, exercise.points, exercise.correctAnswer);
  };

  const typeLabel: Record<string, string> = {
    multiple_choice: "Escolha a resposta correta",
    fill_blank: "Complete a frase",
    translate: "Tradução",
    word_order: "Organize as palavras",
  };

  return (
    <div className="w-full space-y-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">
        {typeLabel[exercise.type] ?? exercise.type}
      </p>

      {/* Question */}
      <div className="rounded-2xl p-6"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <p className="text-2xl md:text-3xl font-bold leading-snug text-white">{exercise.question}</p>
        {exercise.questionFr && (
          <div className="flex items-center gap-2 mt-2">
            <p className="text-zinc-400 italic">{exercise.questionFr}</p>
            <AudioBtn text={exercise.questionFr} size="sm" />
          </div>
        )}
      </div>

      {/* Multiple choice */}
      {exercise.type === "multiple_choice" && exercise.options && (
        <div className={cn("space-y-3", shake && "animate-shake")}>
          {exercise.options.map((opt, idx) => {
            const isSel = selected === opt;
            const correct = submitted && isCorrect(opt);
            return (
              <button key={opt} disabled={submitted}
                onClick={() => { setSelected(opt); submit(opt); }}
                className={cn(
                  "w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left",
                  !submitted
                    ? "border-white/10 bg-white/[0.03] hover:border-quest-500/50 hover:bg-quest-600/[0.08] hover:scale-[1.005]"
                    : isSel && correct ? "border-emerald-500 bg-emerald-500/15"
                    : isSel && !correct ? "border-red-500 bg-red-500/15"
                    : correct ? "border-emerald-500/35 bg-emerald-500/[0.08]"
                    : "border-white/5 opacity-30"
                )}>
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0",
                  !submitted ? "bg-white/[0.08] text-zinc-400"
                  : isSel && correct ? "bg-emerald-500 text-white"
                  : isSel && !correct ? "bg-red-500 text-white"
                  : correct ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-white/5 text-zinc-600"
                )}>
                  {submitted && isSel && correct ? <CheckCircle2 className="w-4 h-4" /> :
                   submitted && isSel && !correct ? <XCircle className="w-4 h-4" /> :
                   LETTERS[idx] ?? idx + 1}
                </div>
                <span className={cn("font-medium",
                  submitted && !isSel && !correct ? "text-zinc-600" : "text-white"
                )}>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Text input */}
      {["translate", "fill_blank", "word_order"].includes(exercise.type) && (
        <div className={cn("space-y-3", shake && "animate-shake")}>
          <input
            autoFocus type="text" value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && input.trim() && submit(input)}
            disabled={submitted}
            placeholder="Sua resposta..."
            className={cn(
              "w-full rounded-2xl px-5 py-4 text-lg outline-none transition-all font-medium placeholder:text-zinc-600",
              submitted && isCorrect(input) ? "border-2 border-emerald-500 bg-emerald-500/10 text-white"
              : submitted ? "border-2 border-red-500 bg-red-500/10 text-white"
              : "border-2 border-white/10 bg-white/[0.05] text-white focus:border-quest-500"
            )}
          />
          {showHint && !submitted && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-amber-400 px-1">
              💡 Começa com: <strong>{hint}</strong>
            </motion.p>
          )}
          {!submitted && (
            <div className="flex gap-3">
              <button onClick={() => setShowHint(true)}
                className="px-5 py-4 rounded-2xl border-2 border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 transition-colors text-sm flex-shrink-0">
                💡 Dica
              </button>
              <button onClick={() => input.trim() && submit(input)} disabled={!input.trim()}
                className="flex-1 rounded-2xl font-bold text-white text-base transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: "linear-gradient(135deg, #7c3aed, #9333ea)" }}>
                Confirmar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── STEP: Mission ──────────────────────────────────────────────────────────────
function MissionStep({ lesson, onComplete, cityColor }: {
  lesson: { dailyMission: { scenario: string; scenarioFr?: string; context: string; instructions: string; hints: string[] } };
  onComplete: () => void;
  cityColor: string;
}) {
  const m = lesson.dailyMission;
  return (
    <div className="w-full space-y-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">Missão do Dia</p>

      <div className="rounded-3xl p-6 space-y-4"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div>
          <h3 className="text-2xl font-bold">{m.scenario}</h3>
          {m.scenarioFr && (
            <div className="flex items-center gap-2 mt-1">
              <p className="text-zinc-500 italic text-sm">{m.scenarioFr}</p>
              <AudioBtn text={m.scenarioFr} size="sm" />
            </div>
          )}
        </div>
        <p className="text-zinc-300 text-sm leading-relaxed">{m.context}</p>
        <div className="rounded-2xl p-4" style={{ background: `${cityColor}12`, border: `1px solid ${cityColor}25` }}>
          <p className="text-sm font-bold mb-1" style={{ color: cityColor }}>📋 Sua Missão:</p>
          <p className="text-sm text-zinc-200">{m.instructions}</p>
        </div>
        {m.hints.length > 0 && (
          <div>
            <p className="text-xs text-zinc-500 mb-2">💡 Dicas:</p>
            <ul className="space-y-2">
              {m.hints.map((h, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-zinc-400">
                  <span style={{ color: cityColor }} className="mt-0.5 flex-shrink-0">›</span>
                  <span className="flex-1">{h}</span>
                  <AudioBtn text={h} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button onClick={onComplete}
        className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all hover:brightness-110 flex items-center justify-center gap-2"
        style={{ background: `linear-gradient(135deg, ${cityColor}, ${cityColor}cc)` }}>
        Missão Completa! <CheckCircle2 className="w-5 h-5" />
      </button>
    </div>
  );
}

// ── STEP: Complete ─────────────────────────────────────────────────────────────
function CompleteStep({ lesson, xpEarned, correctCount, totalCount, speakScores, onNext, onDashboard, cityColor }: {
  lesson: { xpReward: number; vocabulary: unknown[]; dayNumber: number };
  xpEarned: number; correctCount: number; totalCount: number; speakScores: number[];
  onNext: () => void; onDashboard: () => void; cityColor: string;
}) {
  const { speak } = useTTS();
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;
  const avgPronunciation = speakScores.length > 0
    ? Math.round(speakScores.reduce((a, b) => a + b, 0) / speakScores.length) : null;
  const isDay1 = lesson.dayNumber === 1;

  useEffect(() => {
    const phrase = isDay1
      ? "Félicitations ! Vous avez commencé votre voyage en français !"
      : "Félicitations ! Très bien !";
    setTimeout(() => speak(phrase, "fr-FR"), 600);
  }, [speak, isDay1]);

  return (
    <>
      <Confetti />
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
        className="text-center w-full space-y-6 max-w-md mx-auto">

        <motion.div
          initial={{ scale: 0, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
          className="text-7xl"
        >
          {accuracy >= 80 ? "🏆" : accuracy >= 55 ? "⭐" : "🎯"}
        </motion.div>

        {isDay1 ? (
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: cityColor }}>
              Sua jornada começou!
            </p>
            <h2 className="text-3xl font-bold">Première Leçon!</h2>
            <p className="text-zinc-400 text-sm italic mt-1">Primeira lição completa!</p>
            <p className="text-zinc-300 text-sm mt-3 leading-relaxed">
              Suas primeiras palavras em francês foram aprendidas.<br />
              Continue amanhã — 5 minutos por dia fazem toda a diferença! 💪
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-3xl font-bold">Lição Completa!</h2>
            <p className="text-zinc-400 italic text-sm mt-1">Félicitations !</p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: `+${xpEarned}`, label: "XP Ganho", color: "#f59e0b" },
            { value: `${accuracy}%`, label: "Acertos", color: "#22c55e" },
            {
              value: avgPronunciation !== null ? `${avgPronunciation}` : `${(lesson.vocabulary as unknown[]).length}`,
              label: avgPronunciation !== null ? "Pronúncia" : "Palavras",
              color: cityColor,
            },
          ].map(({ value, label, color }) => (
            <motion.div key={label}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-2xl p-4 text-center"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div className="text-2xl font-bold" style={{ color }}>{value}</div>
              <div className="text-xs text-zinc-500 mt-1">{label}</div>
            </motion.div>
          ))}
        </div>

        {/* Claire message */}
        <div className="flex items-center gap-3 rounded-2xl p-4 text-left"
          style={{ background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.2)" }}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-lg flex-shrink-0">
            🤖
          </div>
          <div>
            <p className="text-xs font-bold text-quest-400 mb-0.5">Claire</p>
            <p className="text-sm text-zinc-300 italic">
              {accuracy >= 80
                ? "Parfait ! Vous êtes incroyable ! Continuez comme ça !"
                : accuracy >= 55
                ? "Bien fait ! Un peu plus de pratique et vous serez parfait !"
                : "Chaque effort compte ! Essayez encore demain, vous allez progresser !"}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onDashboard}
            className="flex-1 py-3.5 rounded-2xl font-semibold border-2 border-white/10 text-zinc-300 hover:bg-white/5 transition-colors">
            Dashboard
          </button>
          <button onClick={onNext}
            className="flex-1 py-3.5 rounded-2xl font-bold text-white transition-all hover:brightness-110 flex items-center justify-center gap-2"
            style={{ background: `linear-gradient(135deg, ${cityColor}, ${cityColor}cc)` }}>
            Próxima <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </>
  );
}

// ── MAIN PAGE ──────────────────────────────────────────────────────────────────
export default function LessonPage() {
  const router = useRouter();
  const params = useParams();
  const { completeLesson, updateStreak } = useUserStore();

  const lessonId = params.id as string;
  const lesson = lessons.find((l) => l.id === lessonId);
  const cityData = lesson
    ? CITY_PHASES[lesson.phase as keyof typeof CITY_PHASES] ?? CITY_PHASES.survival
    : CITY_PHASES.survival;

  const { play, muted, toggleMute } = useSound();
  const [, startTransition] = useTransition();

  const [steps, setSteps] = useState<Step[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [speakScores, setSpeakScores] = useState<number[]>([]);
  const [completed, setCompleted] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  useEffect(() => {
    if (lesson) setSteps(buildSteps(lesson.vocabulary, lesson.exercises));
  }, [lesson]);

  const advance = useCallback(() => {
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    setFeedback(null);
  }, [steps.length]);

  const handleAnswer = useCallback((isCorrect: boolean, points = 10, explanation?: string) => {
    setTotal((t) => t + 1);
    if (isCorrect) {
      setCorrect((c) => c + 1);
      setXpEarned((x) => x + points);
      play("correct");
      setFeedback({ correct: true, claireLine: pick(CLAIRE_CORRECT) });
    } else {
      play("wrong");
      setFeedback({ correct: false, claireLine: pick(CLAIRE_WRONG), correctAnswer: explanation });
    }
  }, [play]);

  const handleSpeakResult = useCallback((score: number) => {
    if (score > 0) setSpeakScores((s) => [...s, score]);
    setTimeout(advance, 2400);
  }, [advance]);

  const handleComplete = useCallback(() => {
    advance(); // visual first — immediate
    if (lesson && !completed) {
      setCompleted(true);
      play("complete");
      // defer localStorage write out of click critical path
      queueMicrotask(() => {
        completeLesson(lesson.id, lesson.xpReward + xpEarned, lesson.vocabulary.map((v) => v.id));
        updateStreak();
      });
    }
  }, [lesson, completed, xpEarned, completeLesson, updateStreak, advance, play]);

  if (!lesson) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white" style={{ background: "#070B14" }}>
        <div className="text-center">
          <p className="text-zinc-400 mb-4">Lição não encontrada</p>
          <button onClick={() => router.push("/dashboard")} className="text-quest-400 underline">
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
      {/* Aurora */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full blur-[120px]"
          style={{ background: `${cityData.color}15` }} />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-cyan-600/8 blur-[100px]" />
      </div>

      {/* Exit Modal */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="glass-premium rounded-3xl p-7 w-full max-w-sm border border-white/10">
            <h3 className="text-xl font-bold text-white mb-2">Sair da lição?</h3>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
              Seu progresso desta sessão será perdido. Você pode recomeçar depois.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowExitModal(false)}
                className="flex-1 py-3 rounded-xl border border-white/10 text-zinc-300 hover:bg-white/5 transition-colors text-sm font-medium">
                Continuar
              </button>
              <button onClick={() => router.push("/dashboard")}
                className="flex-1 py-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-colors text-sm font-medium">
                Sair
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ── TOP BAR ── */}
      <div
        className="sticky top-0 z-30 flex items-center gap-4 px-4 sm:px-6 h-14 border-b border-white/5"
        style={{ background: "rgba(7,11,20,0.93)", backdropFilter: "blur(24px)" }}
      >
        <button onClick={() => setShowExitModal(true)}
          className="text-zinc-500 hover:text-white transition-colors w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/5 flex-shrink-0">
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 flex flex-col gap-1">
          <ProgressBar current={stepIndex} total={steps.length} color={cityData.color} />
          {steps.length > 0 && currentStep?.kind !== "warmup" && currentStep?.kind !== "complete" && (
            <div className="flex justify-between text-[10px] text-zinc-700 px-0.5">
              <span>Etapa {stepIndex} de {steps.length - 2}</span>
              {minsLeft > 0 && <span>~{minsLeft}min</span>}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {(currentStep?.kind === "warmup" || currentStep?.kind === "complete") && minsLeft > 0 && (
            <span className="text-xs text-zinc-700 hidden sm:block">~{minsLeft}m</span>
          )}
          <button onClick={toggleMute}
            className="text-zinc-500 hover:text-white transition-colors w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/5">
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-1 font-bold text-sm min-w-[52px] justify-end" style={{ color: "#f59e0b" }}>
            <Zap className="w-4 h-4" />
            {xpEarned}
          </div>
        </div>
      </div>

      {/* Lesson subtitle */}
      {currentStep?.kind !== "warmup" && currentStep?.kind !== "complete" && (
        <div className="px-4 py-1.5 text-center border-b border-white/5"
          style={{ background: "rgba(7,11,20,0.6)" }}>
          <span className="text-xs text-zinc-700">
            Dia {lesson.dayNumber} · {lesson.titlePt}
            <span className="italic ml-1 text-zinc-800">({lesson.title})</span>
          </span>
        </div>
      )}

      {/* ── CONTENT ── */}
      <div className={cn(
        "flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 overflow-y-auto",
        feedback ? "pb-40 md:pb-32" : "pb-8"
      )}>
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={stepIndex}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {/* WARMUP */}
              {currentStep?.kind === "warmup" && (
                <div className="text-center space-y-6">
                  <div className="text-7xl md:text-8xl animate-float inline-block">{cityData.emoji}</div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold mb-3"
                      style={{ background: `${cityData.color}20`, color: cityData.color, border: `1px solid ${cityData.color}30` }}>
                      {cityData.city} · {cityData.subtitle}
                    </div>
                    <h2 className="text-3xl font-bold mb-1">{lesson.titlePt}</h2>
                    <p className="text-zinc-400 italic text-base">{lesson.title}</p>
                  </div>
                  <p className="text-zinc-400 text-sm leading-relaxed max-w-sm mx-auto">{lesson.description}</p>
                  <div className="flex items-center justify-center gap-6 text-sm text-zinc-500">
                    <span className="flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-quest-400" />{lesson.vocabulary.length} palavras</span>
                    <span className="flex items-center gap-1.5"><Target className="w-4 h-4 text-cyan-500" />{lesson.exercises.length} exercícios</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-zinc-600" />{lesson.duration} min</span>
                  </div>
                  <button onClick={advance}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white text-base transition-all hover:brightness-110 hover:scale-105 active:scale-[0.98]"
                    style={{ background: `linear-gradient(135deg, ${cityData.color}, ${cityData.color}cc)` }}>
                    Commencer ! <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              )}

              {currentStep?.kind === "vocab_card" && currentStep.vocab && (
                <VocabCardStep vocab={currentStep.vocab} onNext={advance}
                  isFirst={stepIndex === 1} cityColor={cityData.color} />
              )}

              {(currentStep?.kind === "write_pt" || currentStep?.kind === "write_french") && currentStep.vocab && (
                <WriteStep vocab={currentStep.vocab} direction={currentStep.kind}
                  allVocab={lesson.vocabulary} onAnswer={handleAnswer} />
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
                <MissionStep lesson={lesson} onComplete={handleComplete} cityColor={cityData.color} />
              )}

              {currentStep?.kind === "complete" && (
                <CompleteStep
                  lesson={lesson} xpEarned={lesson.xpReward + xpEarned}
                  correctCount={correct} totalCount={total} speakScores={speakScores}
                  cityColor={cityData.color}
                  onNext={() => {
                    const next = lessons.find((l) => l.dayNumber === lesson.dayNumber + 1);
                    startTransition(() => router.push(next ? `/lesson/${next.id}` : "/dashboard"));
                  }}
                  onDashboard={() => startTransition(() => router.push("/dashboard"))}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── FEEDBACK BAR ── */}
      <FeedbackBar feedback={feedback} onContinue={advance} />
    </div>
  );
}
