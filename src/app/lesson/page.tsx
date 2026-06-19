"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Lock, Clock, Zap, ChevronRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { useUserStore } from "@/store/userStore";
import { lessons } from "@/data/lessons";
import { getPhaseLabel } from "@/lib/utils";

const phaseColors: Record<string, string> = {
  survival: "from-emerald-500 to-teal-500",
  conversation: "from-blue-500 to-indigo-500",
  professional: "from-violet-500 to-purple-500",
  fluency: "from-amber-500 to-orange-500",
};

export default function LessonsPage() {
  const router = useRouter();
  const { progress } = useUserStore();

  const phases = ["survival", "conversation", "professional", "fluency"] as const;

  return (
    <div className="min-h-screen bg-transparent text-white">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-24 pb-24 md:pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Trilha de <span className="gradient-text">Aprendizado</span>
          </h1>
          <p className="text-zinc-400">
            {progress.completedLessons.length} de 90 lições concluídas •{" "}
            {Math.round((progress.completedLessons.length / 90) * 100)}% completo
          </p>
          <div className="progress-bar mt-3 max-w-sm">
            <div
              className="progress-fill"
              style={{ width: `${(progress.completedLessons.length / 90) * 100}%` }}
            />
          </div>
        </motion.div>

        {phases.map((phase, pi) => {
          const phaseLessons = lessons.filter((l) => l.phase === phase);
          const completedInPhase = phaseLessons.filter((l) =>
            progress.completedLessons.includes(l.id)
          ).length;

          return (
            <motion.div
              key={phase}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: pi * 0.1 }}
              className="mb-8"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${phaseColors[phase]} flex items-center justify-center text-white font-bold text-sm`}>
                  {pi + 1}
                </div>
                <div>
                  <h2 className="font-bold text-lg">
                    Fase {pi + 1}: {getPhaseLabel(phase)}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    {completedInPhase} / {phaseLessons.length} lições • Dias{" "}
                    {phaseLessons[0]?.dayNumber}–{phaseLessons[phaseLessons.length - 1]?.dayNumber}
                  </p>
                </div>
              </div>

              <div className="grid gap-2">
                {phaseLessons.map((lesson) => {
                  const isCompleted = progress.completedLessons.includes(lesson.id);
                  const isToday = lesson.dayNumber === progress.currentDay;
                  const isLocked = lesson.dayNumber > progress.currentDay;

                  return (
                    <div
                      key={lesson.id}
                      onClick={() => !isLocked && router.push(`/lesson/${lesson.id}`)}
                      className={`flex items-center gap-4 glass rounded-xl p-4 transition-all duration-200 ${
                        isLocked
                          ? "opacity-40 cursor-not-allowed"
                          : "cursor-pointer hover:bg-white/5"
                      } ${isToday ? "border border-brand-500/40 bg-brand-600/10" : ""}`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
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
                          <span className="text-xs font-bold text-zinc-400">{lesson.dayNumber}</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{lesson.titlePt}</p>
                          {isToday && (
                            <span className="text-xs bg-brand-600 text-white px-2 py-0.5 rounded-full flex-shrink-0">
                              Hoje
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 italic truncate">{lesson.title}</p>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-zinc-500 flex-shrink-0">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {lesson.duration}m
                        </span>
                        <span className="flex items-center gap-1 text-amber-400">
                          <Zap className="w-3 h-3" />
                          {lesson.xpReward}
                        </span>
                        {!isLocked && <ChevronRight className="w-4 h-4" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          );
        })}
      </main>
    </div>
  );
}
