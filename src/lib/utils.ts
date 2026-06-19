import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normaliza uma string para comparação flexível:
 * - Remove acentos, caixa, espaços extras
 * - Remove pontuação irrelevante (parênteses, ponto final)
 */
export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove acentos
    .replace(/[().!?,;:]/g, "")      // remove pontuação
    .replace(/\s+/g, " ")            // normaliza espaços
    .trim();
}

/**
 * Extrai todas as alternativas válidas de uma resposta.
 * Trata separadores: " / ", "/", " ou ", " or ", " e ", ","
 * Ex: "um / uma" → ["um", "uma"]
 * Ex: "bom dia / olá" → ["bom dia", "ola"]
 */
export function extractAlternatives(answer: string): string[] {
  const normalized = normalizeAnswer(answer);
  // Divide por separadores comuns
  const parts = normalized
    .split(/\s*\/\s*|\s+ou\s+|\s+or\s+|,\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  // Remove duplicatas
  return Array.from(new Set(parts));
}

/**
 * Verifica se a resposta do usuário é aceitável, comparando
 * com todas as alternativas válidas da resposta esperada.
 */
export function checkAnswer(userInput: string, expected: string): boolean {
  if (!userInput.trim()) return false;
  const userNorm = normalizeAnswer(userInput);
  const alternatives = extractAlternatives(expected);
  // Aceita se o input do usuário corresponde a QUALQUER alternativa
  return alternatives.some(
    (alt) => userNorm === alt || alt.startsWith(userNorm) && userNorm.length >= Math.max(3, alt.length - 3)
  );
}

/**
 * Verifica resposta de múltipla escolha (comparação exata após normalização).
 */
export function checkExactAnswer(userInput: string, expected: string): boolean {
  return normalizeAnswer(userInput) === normalizeAnswer(expected);
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function calculateSRS(
  easeFactor: number,
  repetitions: number,
  quality: number // 0-5
): { interval: number; easeFactor: number; repetitions: number } {
  let newEF = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (newEF < 1.3) newEF = 1.3;

  let interval: number;
  let newReps = repetitions;

  if (quality < 3) {
    newReps = 0;
    interval = 1;
  } else {
    newReps += 1;
    if (newReps === 1) interval = 1;
    else if (newReps === 2) interval = 3;
    else interval = Math.round((newReps - 1) * newEF);
  }

  return { interval, easeFactor: newEF, repetitions: newReps };
}

export function getNextReviewDate(intervalDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + intervalDays);
  return date.toISOString();
}

export const CITY_PHASES = {
  survival: {
    city: "Paris",
    emoji: "🗼",
    subtitle: "La Survie",
    desc: "Fundamentos essenciais para sobreviver em Paris",
    color: "#7c3aed",
    gradient: "from-violet-600 to-purple-700",
    days: "1–30",
  },
  conversation: {
    city: "Lyon",
    emoji: "🍷",
    subtitle: "La Conversation",
    desc: "Conversação natural com os lyonnais",
    color: "#e11d48",
    gradient: "from-rose-600 to-pink-700",
    days: "31–60",
  },
  professional: {
    city: "Bordeaux",
    emoji: "🍾",
    subtitle: "Le Professionnel",
    desc: "Francês profissional no coração do vinho",
    color: "#d97706",
    gradient: "from-amber-600 to-orange-700",
    days: "61–80",
  },
  fluency: {
    city: "Nice",
    emoji: "🌊",
    subtitle: "La Fluidité",
    desc: "Fluência total na Côte d'Azur",
    color: "#0891b2",
    gradient: "from-cyan-600 to-sky-700",
    days: "81–90",
  },
} as const;

export const FRENCH_LEVELS = [
  "Débutant",
  "Explorateur",
  "Touriste",
  "Conversateur",
  "Communicateur",
  "Francophone",
];

export function getPhaseLabel(phase: string): string {
  return CITY_PHASES[phase as keyof typeof CITY_PHASES]?.city ?? phase;
}
