"use client";

import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import {
  Flame, Zap, Trophy, BookOpen, Clock, Target,
  TrendingUp, Star, ChevronRight, Lock, CheckCircle2,
  MessageCircle, BarChart3, Crown, X,
} from "lucide-react";
import { useUserStore } from "@/store/userStore";
import { lessons } from "@/data/lessons";
import { levels } from "@/data/achievements";
import { Navbar } from "@/components/layout/Navbar";
import { getPhaseLabel } from "@/lib/utils";

function XPBar({ current, next, level }: { current: number; next: number; level: number }) {
  const pct = Math.min(100, ((current - (levels[level - 2]?.minXP ?? 0)) / (next - (levels[level - 2]?.minXP ?? 0))) * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-zinc-500 w-16 text-right">{current} XP</span>
      <div className="flex-1 progress-bar">
        <div className="progress-fill xp-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-zinc-500 w-16">{next} XP</span>
    </div>
  );
}

function OnboardingModal({ onClose }: { onClose: () => void }) {
  const steps = [
    { icon: "🎯", title: "90 dias para o francês", desc: "Lições diárias de 5 min levam você do zero ao intermediário-avançado." },
    { icon: "🃏", title: "Aprenda com flashcards", desc: "Veja palavras em francês com tradução e ouça a pronúncia correta." },
    { icon: "✍️", title: "Pratique escrevendo", desc: "Escreva traduções para fixar o vocabulário — sem precisar acertar exatamente." },
    { icon: "🏆", title: "Ganhe XP e conquistas", desc: "Complete lições, mantenha sua sequência e suba de nível jogando!" },
  ];
  const [step, setStep] = useState(0);
  const isLast = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex gap-1">
            {steps.map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-brand-400" : "w-3 bg-white/10"}`} />
            ))}
          </div>
          <button onClick={onClose} className="text-zinc-600 hover:text-zinc-400 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-center py-4">
          <div className="text-5xl mb-4">{steps[step].icon}</div>
          <h2 className="text-xl font-bold text-white mb-2">{steps[step].title}</h2>
          <p className="text-zinc-400 text-sm leading-relaxed">{steps[step].desc}</p>
        </div>

        <button
          onClick={() => isLast ? onClose() : setStep(step + 1)}
          className="w-full mt-4 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold transition-colors"
        >
          {isLast ? "Começar agora 🚀" : "Próximo"}
        </button>
      </motion.div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { progress } = useUserStore();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (progress.completedLessons.length === 0) {
      const seen = localStorage.getItem("onboarding-seen");
      if (!seen) setShowOnboarding(true);
    }
  }, [progress.completedLessons.length]);

  const closeOnboarding = () => {
    localStorage.setItem("onboarding-seen", "1");
    setShowOnboarding(false);
  };

  const currentLevelData = levels.find((l) => l.level === progress.level) ?? levels[0];
  const nextLevelData = levels.find((l) => l.level === progress.level + 1);

  const todayLesson = lessons.find((l) => l.dayNumber === progress.currentDay);
  const recentLessons = lessons.slice(
    Math.max(0, progress.currentDay - 4),
    progress.currentDay - 1
  );
  const upcomingLessons = lessons.slice(progress.currentDay - 1, progress.currentDay + 4);

  const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const today = new Date().getDay();

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      {/* Aurora decoration — inline, garantido aparecer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full bg-brand-600/25 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full bg-violet-600/20 blur-[100px]" />
        <div className="absolute -bottom-32 left-1/3 w-[400px] h-[400px] rounded-full bg-cyan-600/12 blur-[90px]" />
      </div>

      <AnimatePresence>
        {showOnboarding && <OnboardingModal onClose={closeOnboarding} />}
      </AnimatePresence>
      <Navbar />

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-24 md:pb-16">
        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-zinc-500 text-sm mb-1">
              Bienvenue !{" "}
              <span className="text-zinc-600 text-xs italic">(Bem-vindo!)</span>
            </p>
            <h1 className="text-3xl font-bold">
              Dia <span className="gradient-text">{progress.currentDay}</span> de 90
            </h1>
            <p className="text-zinc-400 mt-1 text-sm">
              Fase atual:{" "}
              <span className="text-white font-medium">{getPhaseLabel(progress.currentPhase)}</span>
            </p>
            {/* Progresso dentro da fase atual */}
            {(() => {
              const phaseMap: Record<string, { start: number; end: number }> = {
                survival: { start: 1, end: 30 },
                conversation: { start: 31, end: 60 },
                professional: { start: 61, end: 80 },
                fluency: { start: 81, end: 90 },
              };
              const ph = phaseMap[progress.currentPhase];
              if (!ph) return null;
              const done = Math.max(0, progress.currentDay - ph.start);
              const total = ph.end - ph.start + 1;
              const pct = Math.min(100, Math.round((done / total) * 100));
              return (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 max-w-[160px] progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-zinc-500">{pct}% da fase</span>
                </div>
              );
            })()}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass rounded-2xl p-4 text-center min-w-[120px]"
          >
            <div className="flex items-center gap-1.5 justify-center mb-1">
              <Flame className="w-5 h-5 text-orange-400" />
              <span className="text-2xl font-bold">{progress.streakDays}</span>
            </div>
            <p className="text-xs text-zinc-500">dias seguidos</p>
          </motion.div>
        </div>

        {/* ── Stats Grid ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          {[
            { icon: Zap, label: "XP Total", value: progress.totalXP.toLocaleString(), color: "text-amber-400", bg: "bg-amber-400/10" },
            { icon: BookOpen, label: "Lições", value: progress.completedLessons.length, color: "text-brand-400", bg: "bg-brand-400/10" },
            { icon: Target, label: "Palavras", value: progress.wordsLearned.length, color: "text-emerald-400", bg: "bg-emerald-400/10" },
            { icon: TrendingUp, label: "Fase atual", value: `${Math.min(100, Math.round(((progress.currentDay - 1) / 30) * 100))}%`, color: "text-violet-400", bg: "bg-violet-400/10" },
          ].map((stat, i) => (
            <div key={i} className="glass rounded-2xl p-5">
              <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center mb-3`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div className="text-2xl font-bold mb-0.5">{stat.value}</div>
              <div className="text-xs text-zinc-500">{stat.label}</div>
            </div>
          ))}
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── Left Column ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Today's Lesson */}
            {todayLesson && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h2 className="text-sm font-medium text-zinc-500 mb-3 uppercase tracking-wider">
                  Lição de Hoje
                </h2>
                <div
                  className="glass rounded-2xl p-6 cursor-pointer hover:bg-white/5 transition-all duration-200 group relative overflow-hidden"
                  onClick={() => router.push(`/lesson/${todayLesson.id}`)}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-brand-600/5 to-violet-600/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <span className="text-xs font-medium text-brand-400 bg-brand-400/10 px-2 py-1 rounded-full mb-2 inline-block">
                          Dia {todayLesson.dayNumber} • {getPhaseLabel(todayLesson.phase)}
                        </span>
                        <h3 className="text-xl font-bold mt-2">{todayLesson.titlePt}</h3>
                        <p className="text-zinc-400 text-sm italic mt-0.5">{todayLesson.title}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-400">
                        <Clock className="w-4 h-4" />
                        {todayLesson.duration} min
                      </div>
                    </div>

                    <p className="text-sm text-zinc-400 mb-5">{todayLesson.description}</p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-zinc-500">
                        <span className="flex items-center gap-1">
                          <BookOpen className="w-4 h-4" />
                          {todayLesson.vocabulary.length} palavras
                        </span>
                        <span className="flex items-center gap-1">
                          <Target className="w-4 h-4" />
                          {todayLesson.exercises.length} exercícios
                        </span>
                        <span className="flex items-center gap-1">
                          <Zap className="w-4 h-4 text-amber-400" />
                          {todayLesson.xpReward} XP
                        </span>
                      </div>
                      <button className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 transition-colors px-5 py-2.5 rounded-xl font-medium text-sm">
                        Começar
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Lesson Path */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h2 className="text-sm font-medium text-zinc-500 mb-3 uppercase tracking-wider">
                Trilha de Aprendizado
              </h2>
              <div className="glass rounded-2xl p-4 space-y-2">
                {upcomingLessons.map((lesson, i) => {
                  const isCompleted = progress.completedLessons.includes(lesson.id);
                  const isToday = lesson.dayNumber === progress.currentDay;
                  const isLocked = lesson.dayNumber > progress.currentDay;

                  return (
                    <div
                      key={lesson.id}
                      onClick={() => !isLocked && router.push(`/lesson/${lesson.id}`)}
                      className={`flex items-center gap-4 p-4 rounded-xl transition-all duration-200 ${
                        isToday
                          ? "bg-brand-600/20 border border-brand-500/30 cursor-pointer"
                          : isCompleted
                          ? "hover:bg-white/5 cursor-pointer"
                          : isLocked
                          ? "opacity-40 cursor-not-allowed"
                          : "hover:bg-white/5 cursor-pointer"
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isCompleted
                          ? "bg-emerald-500/20"
                          : isToday
                          ? "bg-brand-500/30"
                          : "bg-white/5"
                      }`}>
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : isLocked ? (
                          <Lock className="w-4 h-4 text-zinc-600" />
                        ) : (
                          <span className="text-sm font-bold text-zinc-300">{lesson.dayNumber}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-sm truncate ${isToday ? "text-brand-300" : ""}`}>
                          {lesson.titlePt}
                        </p>
                        <p className="text-xs text-zinc-500 italic truncate">{lesson.title}</p>
                      </div>
                      {isToday && (
                        <span className="text-xs bg-brand-600 text-white px-2 py-1 rounded-full font-medium flex-shrink-0">
                          Hoje
                        </span>
                      )}
                      {isCompleted && (
                        <Zap className="w-4 h-4 text-amber-400 flex-shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* ── Right Column ── */}
          <div className="space-y-6">
            {/* Level Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="glass rounded-2xl p-5"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold"
                  style={{ background: `${currentLevelData.color}20`, color: currentLevelData.color }}
                >
                  {progress.level}
                </div>
                <div>
                  <p className="font-bold">{currentLevelData.titlePt}</p>
                  <p className="text-xs text-zinc-500 italic">{currentLevelData.title}</p>
                </div>
              </div>
              {nextLevelData && (
                <>
                  <div className="flex justify-between text-xs text-zinc-500 mb-2">
                    <span>Nível {progress.level}</span>
                    <span>Nível {progress.level + 1}: {nextLevelData.titlePt}</span>
                  </div>
                  <XPBar
                    current={progress.totalXP}
                    next={nextLevelData.minXP}
                    level={progress.level}
                  />
                </>
              )}
            </motion.div>

            {/* Weekly Activity */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="glass rounded-2xl p-5"
            >
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-brand-400" />
                Atividade Semanal
              </h3>
              <div className="flex items-end gap-2 h-20">
                {weekDays.map((day, i) => {
                  const isToday = i === today;
                  const height = Math.random() * 100;
                  return (
                    <div key={day} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          isToday
                            ? "bg-brand-500"
                            : height > 50
                            ? "bg-brand-700/60"
                            : "bg-white/10"
                        }`}
                        style={{ height: isToday ? "70%" : `${Math.max(15, height * 0.7)}%` }}
                      />
                      <span className={`text-xs ${isToday ? "text-brand-400 font-medium" : "text-zinc-600"}`}>
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Claire Quick Access */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="glass rounded-2xl p-5 cursor-pointer hover:bg-white/5 transition-all group"
              onClick={() => router.push("/claire")}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-lg">
                  🤖
                </div>
                <div>
                  <p className="font-semibold">Falar com Claire</p>
                  <p className="text-xs text-zinc-500">Sua tutora de IA</p>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-600 ml-auto group-hover:text-white transition-colors" />
              </div>
              <p className="text-xs text-zinc-400">
                Pratique conversação, tire dúvidas ou peça correções de pronúncia.
              </p>
            </motion.div>

            {/* Achievements */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="glass rounded-2xl p-5"
            >
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                Conquistas Recentes
              </h3>
              {progress.achievements.length === 0 ? (
                <div className="text-center py-4">
                  <Crown className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                  <p className="text-sm text-zinc-500">Complete sua primeira lição para desbloquear conquistas!</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {progress.achievements.slice(-3).map((a) => (
                    <div key={a.id} className="flex items-center gap-3">
                      <span className="text-xl">{a.icon}</span>
                      <div>
                        <p className="text-sm font-medium">{a.titlePt}</p>
                        <p className="text-xs text-zinc-500">{a.description}</p>
                      </div>
                      <span className="text-xs text-amber-400 ml-auto">+{a.xpReward} XP</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
