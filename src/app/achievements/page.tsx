"use client";

import { motion } from "framer-motion";
import { Trophy, Lock } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { useUserStore } from "@/store/userStore";
import { achievements, levels } from "@/data/achievements";

export default function AchievementsPage() {
  const { progress } = useUserStore();
  const unlockedIds = new Set(progress.achievements.map((a) => a.id));

  const currentLevel = levels.find((l) => l.level === progress.level) ?? levels[0];
  const nextLevel = levels.find((l) => l.level === progress.level + 1);

  return (
    <div className="min-h-screen bg-transparent text-white">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-24 pb-24 md:pb-16">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="text-3xl font-bold mb-2">
            Conquistas <span className="gradient-text">& Níveis</span>
          </h1>
          <p className="text-zinc-400">
            {unlockedIds.size} de {achievements.length} conquistas desbloqueadas
          </p>
        </motion.div>

        {/* Level Progress */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-6 mb-8"
        >
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Sua Jornada de Níveis
          </h2>
          <div className="flex overflow-x-auto gap-3 pb-2">
            {levels.map((lv) => {
              const isCurrent = lv.level === progress.level;
              const isPast = lv.level < progress.level;
              return (
                <div
                  key={lv.level}
                  className={`flex-shrink-0 rounded-xl p-3 text-center w-28 border transition-all ${
                    isCurrent
                      ? "border-2 bg-white/5"
                      : isPast
                      ? "border-white/5 bg-white/3 opacity-70"
                      : "border-white/5 opacity-40"
                  }`}
                  style={{ borderColor: isCurrent ? lv.color : undefined }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mx-auto mb-2"
                    style={{
                      background: isPast || isCurrent ? `${lv.color}20` : "rgba(255,255,255,0.05)",
                      color: isPast || isCurrent ? lv.color : "#666",
                    }}
                  >
                    {lv.level}
                  </div>
                  <p className="text-xs font-medium truncate">{lv.titlePt}</p>
                  <p className="text-xs text-zinc-600 italic truncate">{lv.title}</p>
                  <p className="text-xs text-zinc-600 mt-1">{lv.minXP} XP</p>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Achievements Grid */}
        <div>
          <h2 className="font-semibold mb-4 text-zinc-400 uppercase text-sm tracking-wider">
            Todas as Conquistas
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((ach, i) => {
              const unlocked = unlockedIds.has(ach.id);
              return (
                <motion.div
                  key={ach.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`glass rounded-2xl p-5 transition-all ${
                    unlocked ? "card-hover" : "opacity-50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`text-3xl flex-shrink-0 ${
                        unlocked ? "" : "grayscale opacity-40"
                      }`}
                    >
                      {unlocked ? ach.icon : <Lock className="w-7 h-7 text-zinc-700 mt-1" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{ach.titlePt}</p>
                      <p className="text-xs text-zinc-500 italic">{ach.title}</p>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{ach.description}</p>
                      <span className="text-xs text-amber-400 font-medium mt-1 block">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
