// ─── Core Domain Types ─────────────────────────────────────────────────────

export type Phase = "survival" | "conversation" | "professional" | "fluency";
export type ExerciseType =
  | "multiple_choice"
  | "fill_blank"
  | "translate"
  | "listen"
  | "speak"
  | "word_order"
  | "roleplay"
  | "match";

export interface Vocabulary {
  id: string;
  french: string;
  portuguese: string;
  phonetic: string;
  audioUrl?: string;
  imageUrl?: string;
  example: string;
  exampleTranslation: string;
  tags: string[];
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  questionFr?: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  audioUrl?: string;
  points: number;
}

export interface Lesson {
  id: string;
  dayNumber: number;
  phase: Phase;
  title: string;
  titlePt: string;
  description: string;
  duration: number; // minutes
  vocabulary: Vocabulary[];
  exercises: Exercise[];
  dailyMission: DailyMission;
  xpReward: number;
}

export interface DailyMission {
  scenario: string;
  scenarioFr?: string;
  instructions: string;
  context: string;
  hints: string[];
}

// ─── User Progress ──────────────────────────────────────────────────────────

export interface UserProgress {
  userId: string;
  currentDay: number;
  currentPhase: Phase;
  totalXP: number;
  level: number;
  streakDays: number;
  lastStudyDate: string | null;
  completedLessons: string[];
  wordsLearned: string[];
  totalStudyMinutes: number;
  retentionRate: number;
  fluencyScore: number;
  achievements: Achievement[];
  reviewQueue: ReviewItem[];
}

export interface ReviewItem {
  vocabularyId: string;
  nextReviewDate: string;
  interval: number; // days
  easeFactor: number;
  repetitions: number;
}

// ─── Gamification ──────────────────────────────────────────────────────────

export interface Achievement {
  id: string;
  title: string;
  titlePt: string;
  description: string;
  icon: string;
  xpReward: number;
  unlockedAt?: string;
  condition: AchievementCondition;
}

export interface AchievementCondition {
  type: "streak" | "lessons" | "words" | "xp" | "perfect_score" | "phase";
  value: number;
  phase?: Phase;
}

export interface Level {
  level: number;
  title: string;
  titlePt: string;
  minXP: number;
  maxXP: number;
  color: string;
}

// ─── Claire AI Tutor ────────────────────────────────────────────────────────

export interface ClaireMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  corrections?: Correction[];
}

export interface Correction {
  original: string;
  corrected: string;
  explanation: string;
}

// ─── Dashboard Stats ────────────────────────────────────────────────────────

export interface DashboardStats {
  streakDays: number;
  totalMinutes: number;
  fluencyScore: number;
  currentLevel: number;
  completedLessons: number;
  wordsLearned: number;
  retentionRate: number;
  weeklyProgress: WeeklyProgress[];
}

export interface WeeklyProgress {
  day: string;
  minutes: number;
  xp: number;
  completed: boolean;
}
