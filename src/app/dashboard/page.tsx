"use client";

import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useMemo } from "react";
import {
  Flame, Zap, Trophy, BookOpen, Clock, Target,
  ChevronRight, Lock, CheckCircle2,
  BarChart3, Crown, X, MapPin, Star,
} from "lucide-react";
import { useUserStore } from "@/store/userStore";
import { lessons } from "@/data/lessons";
import { levels } from "@/data/achievements";
import { Navbar } from "@/components/layout/Navbar";
import { CITY_PHASES, FRENCH_LEVELS } from "@/lib/utils";

function XPBar({ current, next, level }: { current: number; next: number; level: number }) {
  const prevMin = levels[level - 2]?.minXP ?? 0;
  const pct = Math.min(100, ((current - prevMin) / (next - prevMin)) * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-zinc-500 w-12 text-right">{current}</span>
      <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: "linear-gradient(90deg, #a855f7, #06b6d4)" }}
        />
      </div>
      <span className="text-xs text-zinc-500 w-14">{next} XP</span>
    </div>
  );
}

function OnboardingModal({ onClose }: { onClose: () => void }) {
  const steps = [
    { icon: "🗺️", title: "Voyage en France", desc: "Uma jornada de 90 dias pelas cidades da França, do zero ao avançado." },
    { icon: "🗼", title: "Paris → Nice", desc: "Desbloqueie 4 cidades: Paris, Lyon, Bordeaux e Nice. Cada uma tem seu desafio cultural." },
    { icon: "🥐", title: "XP & Conquistas", desc: "Complete lições, mantenha sua sequência diária e suba de nível em francês!" },
    { icon: "🤖", title: "Claire, sua tutora", desc: "Converse com a IA para praticar pronúncia, corrija seu francês e tire dúvidas." },
  ];
  const [step, setStep] = useState(0);
  const isLast = step === steps.length - 1;
  const s = steps[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="glass-premium rounded-3xl p-8 w-full max-w-sm border border-quest-700/30"
      >
        <div className="flex justify-between items-start mb-6">
          <div className="flex gap-1.5">
            {steps.map((_, i) => (
              <div
                key={i}
                className="h-1 rounded-full transition-all duration-300"
                style={{
                  width: i === step ? "24px" : "8px",
                  background: i <= step ? "#a855f7" : "rgba(255,255,255,0.1)",
                }}
              />
            ))}
          </div>
          <button onClick={onClose} className="text-zinc-600 hover:text-zinc-400 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-center py-4">
          <div className="text-6xl mb-6 inline-block animate-float">{s.icon}</div>
          <h2 className="text-2xl font-bold text-white mb-3">{s.title}</h2>
          <p className="text-zinc-400 leading-relaxed">{s.desc}</p>
        </div>

        <button
          onClick={() => (isLast ? onClose() : setStep(step + 1))}
          className="w-full mt-6 py-3.5 rounded-2xl font-semibold text-white transition-all hover:brightness-110 active:scale-98"
          style={{ background: "linear-gradient(135deg, #7c3aed, #9333ea)" }}
        >
          {isLast ? "Commencer l'aventure ! 🚀" : "Suivant →"}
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
  const frenchTitle = FRENCH_LEVELS[Math.min(progress.level - 1, FRENCH_LEVELS.length - 1)] ?? "Débutant";
  const todayLesson = lessons.find((l) => l.dayNumber === progress.currentDay);
  const upcomingLessons = lessons.slice(progress.currentDay - 1, progress.currentDay + 4);
  const cityData = CITY_PHASES[progress.currentPhase as keyof typeof CITY_PHASES] ?? CITY_PHASES.survival;

  const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const today = new Date().getDay();
  const phases = ["survival", "conversation", "professional", "fluency"] as const;

  // Derive which weekdays had study activity from streak + lastStudyDate
  const studyDaysThisWeek = useMemo(() => {
    const set = new Set<number>();
    if (!progress.lastStudyDate || progress.streakDays === 0) return set;
    const lastDate = new Date(progress.lastStudyDate);
    const todayDate = new Date();
    const weekStart = new Date(todayDate);
    weekStart.setDate(todayDate.getDate() - todayDate.getDay());
    weekStart.setHours(0, 0, 0, 0);
    for (let i = 0; i < Math.min(progress.streakDays, 7); i++) {
      const d = new Date(lastDate);
      d.setDate(lastDate.getDate() - i);
      if (d >= weekStart) set.add(d.getDay());
    }
    return set;
  }, [progress.lastStudyDate, progress.streakDays]);

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      {/* Background aurora */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-40 w-[650px] h-[650px] rounded-full bg-quest-700/18 blur-[140px]" />
        <div className="absolute top-1/2 -right-48 w-[500px] h-[500px] rounded-full bg-cyan-600/10 blur-[120px]" />
        <div className="absolute -bottom-20 left-1/3 w-[400px] h-[400px] rounded-full bg-indigo-600/8 blur-[100px]" />
      </div>

      <AnimatePresence>{showOnboarding && <OnboardingModal onClose={closeOnboarding} />}</AnimatePresence>
      <Navbar />

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-28 md:pb-16">

        {/* ── HERO SECTION ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative rounded-3xl overflow-hidden mb-8"
          style={{
            background: `linear-gradient(135deg, ${cityData.color}35 0%, rgba(15,23,42,0.98) 45%, rgba(6,182,212,0.1) 100%), #0F172A`,
            border: `1px solid ${cityData.color}20`,
          }}
        >
          {/* Top border glow */}
          <div
            className="absolute top-0 left-0 right-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent, ${cityData.color}70, transparent)` }}
          />

          {/* Floating city emoji */}
          <div className="absolute top-4 right-6 md:right-12 select-none pointer-events-none animate-float"
            style={{ fontSize: "clamp(64px, 10vw, 110px)", lineHeight: 1, opacity: 0.28 }}>
            {cityData.emoji}
          </div>

          <div className="relative p-6 md:p-10">
            {/* Badges */}
            <div className="flex items-center gap-2 flex-wrap mb-5">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={{ background: `${cityData.color}22`, color: cityData.color, border: `1px solid ${cityData.color}35` }}
              >
                <MapPin className="w-3 h-3" />
                {cityData.city} · {cityData.subtitle}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-white/5 text-zinc-300 border border-white/8">
                <Star className="w-3 h-3 text-amber-400" />
                {frenchTitle}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-white/5 text-zinc-400 border border-white/8">
                Dia {progress.currentDay} de 90
              </div>
            </div>

            {/* Greeting */}
            <h1 className="text-4xl md:text-5xl font-bold mb-2">
              <span className="gradient-text-quest">Bonjour !</span>
            </h1>
            <p className="text-zinc-400 text-sm md:text-base mb-6 max-w-lg">
              {cityData.desc}
            </p>

            {/* Stats pills */}
            <div className="flex flex-wrap gap-2 mb-7">
              {[
                { icon: Flame, value: progress.streakDays, label: "dias", color: "text-orange-400", numColor: "#fb923c" },
                { icon: Zap, value: progress.totalXP.toLocaleString(), label: "XP", color: "text-amber-400", numColor: "#fbbf24" },
                { icon: BookOpen, value: progress.completedLessons.length, label: "lições", color: "text-emerald-400", numColor: "#34d399" },
                { icon: Target, value: progress.wordsLearned.length, label: "palavras", color: "text-cyan-400", numColor: "#22d3ee" },
              ].map(({ icon: Icon, value, label, color, numColor }) => (
                <div key={label} className="flex items-center gap-2 bg-white/5 border border-white/8 rounded-xl px-4 py-2.5">
                  <Icon className={`w-4 h-4 ${color}`} />
                  <span className="text-lg font-black leading-none" style={{ color: numColor }}>
                    {String(value)}
                  </span>
                  <span className="text-zinc-500 text-xs font-medium">{label}</span>
                </div>
              ))}
            </div>

            {/* Today's Mission */}
            {todayLesson ? (
              <div
                className="cursor-pointer group rounded-2xl p-5 transition-all duration-200 hover:brightness-110"
                style={{
                  background: "rgba(10,15,30,0.85)",
                  border: `1px solid ${cityData.color}25`,
                }}
                onClick={() => router.push(`/lesson/${todayLesson.id}`)}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: cityData.color }}>
                      Missão de Hoje
                    </div>
                    <h3 className="text-xl font-bold text-white mb-0.5">{todayLesson.titlePt}</h3>
                    <p className="text-zinc-500 text-sm italic mb-3">{todayLesson.title}</p>
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        {todayLesson.vocabulary.length} palavras
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {todayLesson.duration} min
                      </span>
                      <span className="flex items-center gap-1 text-amber-400">
                        <Zap className="w-3 h-3" />
                        +{todayLesson.xpReward} XP
                      </span>
                    </div>
                  </div>
                  <button
                    className="flex-shrink-0 flex items-center gap-2 font-bold text-white px-5 py-3 rounded-xl transition-all group-hover:gap-3 text-sm"
                    style={{ background: `linear-gradient(135deg, ${cityData.color}, ${cityData.color}bb)` }}
                  >
                    Jogar
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="rounded-2xl p-5 text-center"
                style={{ background: "rgba(10,15,30,0.6)", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                <p className="font-semibold text-white">Toutes les leçons terminées !</p>
                <p className="text-zinc-400 text-sm mt-1">Você completou o programa. Incrível!</p>
              </div>
            )}
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── Left Column ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Voyage en France — city map compact */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Voyage en France</h2>
                <button
                  onClick={() => router.push("/lesson")}
                  className="text-xs text-zinc-500 hover:text-white transition-colors flex items-center gap-1"
                >
                  Ver trilha completa <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {phases.map((phase) => {
                  const cd = CITY_PHASES[phase];
                  const phaseLessons = lessons.filter((l) => l.phase === phase);
                  const completedInPhase = phaseLessons.filter((l) =>
                    progress.completedLessons.includes(l.id)
                  ).length;
                  const firstDay = phaseLessons[0]?.dayNumber ?? 1;
                  const isUnlocked = progress.currentDay >= firstDay;
                  const isActive = progress.currentPhase === phase;
                  const pct = phaseLessons.length > 0 ? Math.round((completedInPhase / phaseLessons.length) * 100) : 0;

                  return (
                    <div
                      key={phase}
                      onClick={() => isUnlocked && router.push("/lesson")}
                      className={`rounded-2xl p-4 transition-all duration-200 ${isUnlocked ? "cursor-pointer hover:brightness-110" : "opacity-40 cursor-not-allowed"}`}
                      style={{
                        background: isActive ? `${cd.color}18` : "rgba(255,255,255,0.03)",
                        border: isActive ? `1px solid ${cd.color}35` : "1px solid rgba(255,255,255,0.06)",
                        boxShadow: isActive ? `0 0 24px ${cd.color}15` : "none",
                      }}
                    >
                      <div className="text-2xl mb-2.5">
                        {isUnlocked ? cd.emoji : "🔒"}
                      </div>
                      <div className="font-bold text-sm text-white mb-0.5">{cd.city}</div>
                      <div className="text-xs text-zinc-500 mb-3">{cd.subtitle}</div>
                      <div className="h-1 rounded-full bg-white/6 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${cd.color}, ${cd.color}80)` }}
                        />
                      </div>
                      <div className="text-xs text-zinc-600 mt-1.5">
                        {isUnlocked ? `${completedInPhase}/${phaseLessons.length}` : `Dia ${firstDay}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Upcoming Lessons */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">
                Próximas Lições
              </h2>
              <div className="rounded-2xl overflow-hidden divide-y divide-white/5" style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
                {upcomingLessons.map((lesson) => {
                  const isCompleted = progress.completedLessons.includes(lesson.id);
                  const isToday = lesson.dayNumber === progress.currentDay;
                  const isLocked = lesson.dayNumber > progress.currentDay;

                  return (
                    <div
                      key={lesson.id}
                      onClick={() => !isLocked && router.push(`/lesson/${lesson.id}`)}
                      className={`flex items-center gap-4 px-5 py-4 transition-all duration-200 ${
                        isLocked ? "opacity-35 cursor-not-allowed" : "cursor-pointer hover:bg-white/3"
                      }`}
                      style={
                        isToday
                          ? { borderLeft: `2px solid ${cityData.color}`, background: "rgba(255,255,255,0.02)" }
                          : {}
                      }
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold"
                        style={
                          isCompleted
                            ? { background: `${cityData.color}20`, color: cityData.color }
                            : isToday
                            ? { background: `${cityData.color}28`, color: cityData.color }
                            : { background: "rgba(255,255,255,0.05)", color: "#52525b" }
                        }
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : isLocked ? (
                          <Lock className="w-3.5 h-3.5" style={{ color: "#3f3f46" }} />
                        ) : (
                          lesson.dayNumber
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-zinc-100 truncate">{lesson.titlePt}</p>
                        <p className="text-xs text-zinc-500 italic truncate">{lesson.title}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isToday && (
                          <span
                            className="font-semibold px-2 py-0.5 rounded-full text-xs"
                            style={{ background: `${cityData.color}25`, color: cityData.color }}
                          >
                            Hoje
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-xs text-amber-400">
                          <Zap className="w-3 h-3" />
                          {lesson.xpReward}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* ── Right Column ── */}
          <div className="space-y-4">

            {/* Level Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="glass rounded-2xl p-5"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold flex-shrink-0"
                  style={{ background: `${currentLevelData.color}20`, color: currentLevelData.color }}
                >
                  {progress.level}
                </div>
                <div>
                  <p className="font-bold text-white">{frenchTitle}</p>
                  <p className="text-xs text-zinc-500">{currentLevelData.titlePt}</p>
                </div>
              </div>
              {nextLevelData && (
                <>
                  <div className="flex justify-between text-xs text-zinc-600 mb-2">
                    <span>Nível {progress.level}</span>
                    <span>Nível {progress.level + 1}: {FRENCH_LEVELS[progress.level] ?? ""}</span>
                  </div>
                  <XPBar current={progress.totalXP} next={nextLevelData.minXP} level={progress.level} />
                </>
              )}
            </motion.div>

            {/* Weekly Activity */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.22 }}
              className="glass rounded-2xl p-5"
            >
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-sm">
                <BarChart3 className="w-4 h-4 text-quest-400" />
                Atividade Semanal
              </h3>
              <div className="flex items-end gap-2 h-16">
                {weekDays.map((day, i) => {
                  const isToday = i === today;
                  const isFuture = i > today;
                  const studied = studyDaysThisWeek.has(i);
                  const heightPct = studied ? 85 : isToday ? 22 : isFuture ? 8 : 10;
                  const tooltipText = studied
                    ? `${day}: Estudou! 🎯`
                    : isToday
                    ? `${day}: Hoje`
                    : isFuture
                    ? `${day}: Ainda não`
                    : `${day}: Não estudou`;
                  return (
                    <div key={day} className="flex-1 flex flex-col items-center gap-1.5" title={tooltipText}>
                      <div
                        className="w-full rounded-t transition-all duration-500"
                        style={{
                          height: `${heightPct}%`,
                          background: studied
                            ? `linear-gradient(to top, ${cityData.color}, ${cityData.color}90)`
                            : isToday
                            ? `linear-gradient(to top, ${cityData.color}55, ${cityData.color}25)`
                            : isFuture
                            ? "rgba(255,255,255,0.03)"
                            : "rgba(255,255,255,0.07)",
                          border: isToday && !studied ? `1px dashed ${cityData.color}40` : "none",
                          borderRadius: "3px 3px 0 0",
                        }}
                      />
                      <span
                        className="text-xs"
                        style={
                          studied
                            ? { color: cityData.color, fontWeight: 700 }
                            : isToday
                            ? { color: cityData.color, fontWeight: 500, opacity: 0.7 }
                            : { color: "#52525b" }
                        }
                      >
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>
              {studyDaysThisWeek.size === 0 && (
                <p className="text-xs text-zinc-700 text-center mt-2">Complete uma lição para registrar atividade</p>
              )}
            </motion.div>

            {/* Claire Quick Access */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.28 }}
              className="rounded-2xl p-5 cursor-pointer transition-all group"
              style={{ background: "rgba(236,72,153,0.08)", border: "1px solid rgba(236,72,153,0.18)" }}
              onClick={() => router.push("/claire")}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-lg flex-shrink-0">
                  🤖
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm">Falar com Claire</p>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs text-zinc-500">Tutora de IA · Online</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-pink-400 transition-colors flex-shrink-0" />
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Pratique conversação ou tire dúvidas com a IA.
              </p>
            </motion.div>

            {/* Achievements */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.34 }}
              className="glass rounded-2xl p-5"
            >
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-sm">
                <Trophy className="w-4 h-4 text-amber-400" />
                Conquistas Recentes
              </h3>
              {progress.achievements.length === 0 ? (
                <div className="text-center py-3">
                  <Crown className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                  <p className="text-xs text-zinc-500">Complete uma lição para desbloquear!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {progress.achievements.slice(-3).map((a) => (
                    <div key={a.id} className="flex items-center gap-3">
                      <span className="text-xl flex-shrink-0">{a.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{a.titlePt}</p>
                        <p className="text-xs text-zinc-500 truncate">{a.description}</p>
                      </div>
                      <span className="text-xs text-amber-400 flex-shrink-0">+{a.xpReward}</span>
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
