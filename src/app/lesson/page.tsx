"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Lock, Clock, Zap, ChevronRight, MapPin } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { useUserStore } from "@/store/userStore";
import { lessons } from "@/data/lessons";
import { CITY_PHASES } from "@/lib/utils";

export default function LessonsPage() {
  const router = useRouter();
  const { progress } = useUserStore();

  const phases = ["survival", "conversation", "professional", "fluency"] as const;

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      {/* Aurora */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-quest-700/18 blur-[130px]" />
        <div className="absolute top-1/2 -right-32 w-[400px] h-[400px] rounded-full bg-cyan-600/10 blur-[110px]" />
      </div>

      <Navbar />

      <main className="relative max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-28 md:pb-16">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="flex items-center gap-2 text-quest-400 text-xs font-bold uppercase tracking-widest mb-3">
            <MapPin className="w-3.5 h-3.5" />
            Voyage en France
          </div>
          <h1 className="text-3xl font-bold mb-2">
            Trilha de <span className="gradient-text-quest">Aprendizado</span>
          </h1>
          <p className="text-zinc-400 text-sm mb-4">
            {progress.completedLessons.length} de 90 lições concluídas ·{" "}
            {Math.round((progress.completedLessons.length / 90) * 100)}% completo
          </p>
          <div className="h-1.5 rounded-full max-w-sm overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${(progress.completedLessons.length / 90) * 100}%`,
                background: "linear-gradient(90deg, #7c3aed, #06b6d4)",
              }}
            />
          </div>
        </motion.div>

        {/* City Trail */}
        <div>
          {phases.map((phase, pi) => {
            const cd = CITY_PHASES[phase];
            const phaseLessons = lessons.filter((l) => l.phase === phase);
            const completedInPhase = phaseLessons.filter((l) =>
              progress.completedLessons.includes(l.id)
            ).length;
            const firstDay = phaseLessons[0]?.dayNumber ?? 1;
            const isUnlocked = progress.currentDay >= firstDay;
            const isActive = progress.currentPhase === phase;
            const isCompleted = completedInPhase === phaseLessons.length && phaseLessons.length > 0;
            const pct = phaseLessons.length > 0 ? Math.round((completedInPhase / phaseLessons.length) * 100) : 0;

            return (
              <motion.div
                key={phase}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: pi * 0.1 }}
                className="mb-4"
              >
                {/* City Card */}
                <div
                  className={`relative rounded-3xl overflow-hidden transition-all duration-300 ${!isUnlocked ? "opacity-50" : ""}`}
                  style={{
                    background: isUnlocked
                      ? `linear-gradient(135deg, ${cd.color}16 0%, rgba(10,14,28,0.97) 55%)`
                      : "rgba(10,14,28,0.7)",
                    border: isActive
                      ? `1px solid ${cd.color}50`
                      : isUnlocked
                      ? `1px solid ${cd.color}22`
                      : "1px solid rgba(255,255,255,0.05)",
                    boxShadow: isActive ? `0 0 48px ${cd.color}18` : "none",
                  }}
                >
                  {/* Top accent line for active city */}
                  {isActive && (
                    <div
                      className="absolute top-0 left-0 right-0 h-px"
                      style={{ background: `linear-gradient(90deg, transparent, ${cd.color}80, transparent)` }}
                    />
                  )}

                  {/* City Header */}
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      {/* City icon */}
                      <div
                        className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0 relative"
                        style={{ background: `${cd.color}18`, border: `1px solid ${cd.color}25` }}
                      >
                        {!isUnlocked ? (
                          <Lock className="w-6 h-6" style={{ color: "#3f3f46" }} />
                        ) : (
                          cd.emoji
                        )}
                        {isCompleted && (
                          <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h2 className="text-xl font-bold text-white">{cd.city}</h2>
                          {isActive && (
                            <span
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                              style={{ background: `${cd.color}25`, color: cd.color }}
                            >
                              Em Progresso
                            </span>
                          )}
                          {!isUnlocked && (
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/5 text-zinc-500">
                              Bloqueada · Dia {firstDay}
                            </span>
                          )}
                          {isCompleted && (
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                              Concluída ✓
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-zinc-500 italic mb-0.5">{cd.subtitle}</p>
                        <p className="text-xs text-zinc-700 mb-1">
                          ~{Math.round(phaseLessons.reduce((s, l) => s + l.duration, 0) / 60)} h · {phaseLessons.length} lições
                        </p>
                        <p className="text-xs text-zinc-600 mb-3">{cd.desc}</p>

                        {isUnlocked && (
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${cd.color}, ${cd.color}80)` }}
                              />
                            </div>
                            <span className="text-xs text-zinc-500 flex-shrink-0">
                              {completedInPhase}/{phaseLessons.length}
                            </span>
                            <span className="text-xs font-semibold flex-shrink-0" style={{ color: cd.color }}>
                              {pct}%
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="text-xs text-zinc-700 flex-shrink-0 pt-1 text-right">
                        Dias<br />{cd.days}
                      </div>
                    </div>
                  </div>

                  {/* Lessons list */}
                  {isUnlocked && (
                    <div className="border-t divide-y" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                      {phaseLessons.map((lesson) => {
                        const isDone = progress.completedLessons.includes(lesson.id);
                        const isToday = lesson.dayNumber === progress.currentDay;
                        const isLocked = lesson.dayNumber > progress.currentDay;

                        return (
                          <div
                            key={lesson.id}
                            onClick={() => !isLocked && router.push(`/lesson/${lesson.id}`)}
                            className={`flex items-center gap-4 px-6 py-3.5 transition-all duration-150 ${
                              isLocked ? "opacity-30 cursor-not-allowed" : "cursor-pointer hover:bg-white/3"
                            }`}
                            style={
                              isToday
                                ? { borderLeft: `2px solid ${cd.color}`, background: "rgba(255,255,255,0.02)" }
                                : {}
                            }
                          >
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold"
                              style={
                                isDone
                                  ? { background: `${cd.color}20`, color: cd.color }
                                  : isToday
                                  ? { background: `${cd.color}28`, color: cd.color }
                                  : { background: "rgba(255,255,255,0.05)", color: "#52525b" }
                              }
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : isLocked ? (
                                <Lock className="w-3 h-3" style={{ color: "#3f3f46" }} />
                              ) : (
                                lesson.dayNumber
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-zinc-100 truncate">{lesson.titlePt}</p>
                              <p className="text-xs text-zinc-500 italic truncate">{lesson.title}</p>
                            </div>

                            <div className="flex items-center gap-3 text-xs flex-shrink-0">
                              {isToday && (
                                <span
                                  className="font-bold px-2 py-0.5 rounded-full"
                                  style={{ background: `${cd.color}25`, color: cd.color }}
                                >
                                  Hoje
                                </span>
                              )}
                              <span className="text-zinc-600 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {lesson.duration}m
                              </span>
                              <span className="flex items-center gap-1 text-amber-400">
                                <Zap className="w-3 h-3" />
                                {lesson.xpReward}
                              </span>
                              {!isLocked && (
                                <ChevronRight className="w-3.5 h-3.5 text-zinc-700" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Connector between cities */}
                {pi < phases.length - 1 && (
                  <div className="flex justify-center my-5" style={{ opacity: isUnlocked ? 0.5 : 0.15 }}>
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className="w-px h-5"
                        style={{ background: `linear-gradient(to bottom, ${cd.color}60, transparent)` }}
                      />
                      <ChevronRight className="w-4 h-4 text-zinc-600 rotate-90" />
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
