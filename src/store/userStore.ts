import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserProgress, Achievement, ReviewItem, Phase } from "@/types";

interface UserStore {
  progress: UserProgress;
  updateProgress: (updates: Partial<UserProgress>) => void;
  completeLesson: (lessonId: string, xp: number, wordsLearned: string[]) => void;
  addAchievement: (achievement: Achievement) => void;
  updateStreak: () => void;
  addReviewItem: (item: ReviewItem) => void;
  updateReviewItem: (vocabularyId: string, updates: Partial<ReviewItem>) => void;
  getDueReviews: () => ReviewItem[];
  reset: () => void;
}

const initialProgress: UserProgress = {
  userId: "local-user",
  currentDay: 1,
  currentPhase: "survival",
  totalXP: 0,
  level: 1,
  streakDays: 0,
  lastStudyDate: null,
  completedLessons: [],
  wordsLearned: [],
  totalStudyMinutes: 0,
  retentionRate: 0,
  fluencyScore: 0,
  achievements: [],
  reviewQueue: [],
};

function calculateLevel(xp: number): number {
  if (xp < 200) return 1;
  if (xp < 500) return 2;
  if (xp < 1000) return 3;
  if (xp < 2000) return 4;
  if (xp < 3500) return 5;
  if (xp < 5500) return 6;
  if (xp < 8000) return 7;
  if (xp < 11000) return 8;
  if (xp < 15000) return 9;
  return 10;
}

function calculatePhase(day: number): Phase {
  if (day <= 30) return "survival";
  if (day <= 60) return "conversation";
  if (day <= 80) return "professional";
  return "fluency";
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      progress: initialProgress,

      updateProgress: (updates) =>
        set((state) => ({
          progress: { ...state.progress, ...updates },
        })),

      completeLesson: (lessonId, xp, wordsLearned) =>
        set((state) => {
          const newXP = state.progress.totalXP + xp;
          const newWordsSet = new Set(state.progress.wordsLearned.concat(wordsLearned));
          const newWords = Array.from(newWordsSet);
          const newLessonsSet = new Set(state.progress.completedLessons.concat([lessonId]));
          const newLessons = Array.from(newLessonsSet);
          const newDay = newLessons.length + 1;
          return {
            progress: {
              ...state.progress,
              totalXP: newXP,
              level: calculateLevel(newXP),
              wordsLearned: newWords,
              completedLessons: newLessons,
              currentDay: newDay,
              currentPhase: calculatePhase(newDay),
              lastStudyDate: new Date().toISOString(),
              fluencyScore: Math.min(100, Math.floor((newLessons.length / 90) * 100)),
            },
          };
        }),

      addAchievement: (achievement) =>
        set((state) => ({
          progress: {
            ...state.progress,
            achievements: [
              ...state.progress.achievements,
              { ...achievement, unlockedAt: new Date().toISOString() },
            ],
            totalXP: state.progress.totalXP + achievement.xpReward,
          },
        })),

      updateStreak: () =>
        set((state) => {
          const today = new Date().toDateString();
          const lastDate = state.progress.lastStudyDate
            ? new Date(state.progress.lastStudyDate).toDateString()
            : null;
          const yesterday = new Date(Date.now() - 86400000).toDateString();
          const newStreak =
            lastDate === today
              ? state.progress.streakDays
              : lastDate === yesterday
              ? state.progress.streakDays + 1
              : 1;
          return {
            progress: { ...state.progress, streakDays: newStreak },
          };
        }),

      addReviewItem: (item) =>
        set((state) => ({
          progress: {
            ...state.progress,
            reviewQueue: [...state.progress.reviewQueue, item],
          },
        })),

      updateReviewItem: (vocabularyId, updates) =>
        set((state) => ({
          progress: {
            ...state.progress,
            reviewQueue: state.progress.reviewQueue.map((item) =>
              item.vocabularyId === vocabularyId ? { ...item, ...updates } : item
            ),
          },
        })),

      getDueReviews: () => {
        const { reviewQueue } = get().progress;
        const today = new Date().toISOString();
        return reviewQueue.filter((item) => item.nextReviewDate <= today);
      },

      reset: () => set({ progress: initialProgress }),
    }),
    { name: "french-learn-progress" }
  )
);
