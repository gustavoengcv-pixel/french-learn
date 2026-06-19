"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen, Zap, Brain, Trophy, MessageCircle, Mic,
  CheckCircle, ArrowRight, Star, Globe, ChevronDown
} from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Método 80/20",
    desc: "Aprenda primeiro o que gera 80% dos resultados. Sem teoria desnecessária.",
    color: "from-violet-500 to-purple-600",
  },
  {
    icon: Zap,
    title: "Spaced Repetition",
    desc: "Sistema inteligente que revisa no momento certo para máxima retenção.",
    color: "from-amber-500 to-orange-600",
  },
  {
    icon: MessageCircle,
    title: "Claire — IA Tutora",
    desc: "Sua tutora virtual corrige erros, simula conversas e adapta a dificuldade.",
    color: "from-blue-500 to-cyan-600",
  },
  {
    icon: Mic,
    title: "Pronúncia Perfeita",
    desc: "Speech-to-Text avalia sua pronúncia e aponta os sons a corrigir.",
    color: "from-emerald-500 to-teal-600",
  },
  {
    icon: Trophy,
    title: "Gamificação Premium",
    desc: "XP, níveis, conquistas e sequências. Aprender virou um jogo sério.",
    color: "from-rose-500 to-pink-600",
  },
  {
    icon: Globe,
    title: "Francês para Negócios",
    desc: "Trilha exclusiva: reuniões, negociações, supply chain e comércio exterior.",
    color: "from-indigo-500 to-brand-600",
  },
];

const stats = [
  { value: "90", label: "Dias de Conteúdo", suffix: "" },
  { value: "500", label: "Palavras Essenciais", suffix: "+" },
  { value: "4", label: "Fases de Aprendizado", suffix: "" },
  { value: "20", label: "Min/Dia", suffix: "" },
];

const phases = [
  {
    num: "01",
    name: "Sobrevivência",
    nameFr: "Survie",
    days: "Dias 1–30",
    color: "from-emerald-500 to-teal-500",
    topics: ["Cumprimentos", "Aeroporto", "Hotel", "Restaurante", "Compras", "Emergências"],
  },
  {
    num: "02",
    name: "Conversação",
    nameFr: "Conversation",
    days: "Dias 31–60",
    color: "from-blue-500 to-indigo-500",
    topics: ["Opiniões", "Família", "Hobbies", "Rotina", "Gostos", "Viagens"],
  },
  {
    num: "03",
    name: "Profissional",
    nameFr: "Professionnel",
    days: "Dias 61–80",
    color: "from-violet-500 to-purple-500",
    topics: ["Reuniões", "E-mails", "Negociações", "Apresentações", "Networking", "Logística"],
  },
  {
    num: "04",
    name: "Fluência",
    nameFr: "Fluidité",
    days: "Dias 81–90",
    color: "from-amber-500 to-orange-500",
    topics: ["Roleplay", "Casos Reais", "Conversas Completas", "Fluência Prática"],
  },
];

export default function HomePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-transparent text-white overflow-x-hidden">
      {/* ── Nav ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center text-sm font-bold">
              F
            </div>
            <span className="font-semibold text-lg tracking-tight">FrenchLearn</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard")}
              className="text-sm text-zinc-400 hover:text-white transition-colors px-4 py-2"
            >
              Entrar
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="text-sm font-medium bg-brand-600 hover:bg-brand-500 transition-colors px-4 py-2 rounded-lg"
            >
              Começar Grátis
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-24 px-6">
        {/* Background gradient orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl" />
          <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-violet-600/15 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-1/2 w-[600px] h-64 bg-brand-900/30 rounded-full blur-3xl -translate-x-1/2" />
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium bg-brand-950 border border-brand-800 text-brand-300 px-3 py-1.5 rounded-full mb-8">
              <Star className="w-3 h-3 fill-current" />
              Do Zero ao Intermediário-Avançado em 90 Dias
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
          >
            Aprenda Francês de
            <br />
            <span className="gradient-text">Forma Inteligente</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Metodologia 80/20 + IA conversacional + Spaced Repetition.
            20 minutos por dia. Resultados reais desde a primeira semana.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <button
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500 transition-all duration-200 px-8 py-4 rounded-xl font-semibold text-lg shadow-glow hover:shadow-glow-lg"
            >
              Começar Agora — Grátis
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
              className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-200 px-8 py-4 rounded-xl font-semibold text-lg"
            >
              Ver Metodologia
              <ChevronDown className="w-5 h-5" />
            </button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto"
          >
            {stats.map((s, i) => (
              <div key={i} className="glass rounded-2xl p-5 text-center">
                <div className="text-3xl font-bold gradient-text mb-1">
                  {s.value}{s.suffix}
                </div>
                <div className="text-xs text-zinc-500">{s.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Por que o <span className="gradient-text">FrenchLearn</span> funciona
            </h2>
            <p className="text-zinc-400 text-lg max-w-xl mx-auto">
              Cada funcionalidade foi desenhada para maximizar seu aprendizado e minimizar o tempo necessário.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass rounded-2xl p-6 card-hover group"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} p-2.5 mb-4 shadow-lg`}>
                  <f.icon className="w-full h-full text-white" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Phases ── */}
      <section className="py-24 px-6 bg-gradient-to-b from-transparent to-brand-950/20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              4 Fases até a <span className="gradient-text">Fluência</span>
            </h2>
            <p className="text-zinc-400 text-lg">
              Uma jornada estruturada de 90 dias que leva você do zero à comunicação real.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {phases.map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="glass rounded-2xl p-6"
              >
                <div className="flex items-start gap-4 mb-4">
                  <span className={`text-4xl font-black gradient-text opacity-40`}>{p.num}</span>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-xl">{p.name}</h3>
                      <span className="text-xs text-zinc-500 italic">({p.nameFr})</span>
                    </div>
                    <span className="text-xs bg-white/5 border border-white/10 px-2 py-0.5 rounded-full text-zinc-400">
                      {p.days}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.topics.map((t) => (
                    <span key={t} className="flex items-center gap-1 text-xs bg-white/5 px-2.5 py-1 rounded-full text-zinc-300">
                      <CheckCircle className="w-3 h-3 text-emerald-400" />
                      {t}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Daily Structure ── */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4">
            Cada Dia tem uma <span className="gradient-text">Estrutura Perfeita</span>
          </h2>
          <p className="text-zinc-400 text-lg mb-16">
            20 a 30 minutos estruturados para máximo aprendizado.
          </p>

          <div className="space-y-3 text-left max-w-2xl mx-auto">
            {[
              { time: "2 min", label: "Aquecimento", desc: "Revisão rápida do dia anterior", icon: "☀️" },
              { time: "8 min", label: "Novo Conteúdo", desc: "Vocabulário, expressões e frases essenciais", icon: "📚" },
              { time: "10 min", label: "Exercícios", desc: "Múltipla escolha, tradução, roleplay e mais", icon: "✏️" },
              { time: "5 min", label: "Missão do Dia", desc: "Situação real para praticar", icon: "🎯" },
              { time: "+2 min", label: "Revisão Inteligente", desc: "Spaced repetition automático", icon: "🧠" },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-center gap-4 glass rounded-xl p-4"
              >
                <span className="text-2xl">{step.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold">{step.label}</span>
                    <span className="text-xs text-zinc-500">{step.desc}</span>
                  </div>
                </div>
                <span className="text-xs font-mono bg-brand-950 border border-brand-800 text-brand-300 px-2 py-1 rounded-lg whitespace-nowrap">
                  {step.time}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="glass rounded-3xl p-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-brand-600/10 to-violet-600/10 pointer-events-none" />
            <div className="relative">
              <span className="text-5xl mb-6 block">🇫🇷</span>
              <h2 className="text-4xl font-bold mb-4">
                Sua Jornada Começa <span className="gradient-text">Hoje</span>
              </h2>
              <p className="text-zinc-400 text-lg mb-8">
                Mais de 500 palavras essenciais, 90 dias de conteúdo e uma IA tutora esperando por você.
              </p>
              <button
                onClick={() => router.push("/dashboard")}
                className="inline-flex items-center gap-3 bg-brand-600 hover:bg-brand-500 transition-all duration-200 px-10 py-4 rounded-xl font-bold text-xl shadow-glow hover:shadow-glow-lg"
              >
                Começar Agora — Grátis
                <ArrowRight className="w-6 h-6" />
              </button>
              <p className="text-xs text-zinc-600 mt-4">
                Sem cartão de crédito. Sem compromisso.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-8 px-6 border-t border-white/5 text-center text-zinc-600 text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-5 h-5 rounded bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white">
            F
          </div>
          <span className="text-zinc-400 font-medium">FrenchLearn</span>
        </div>
        <p>© 2025 FrenchLearn. Feito com ❤️ para brasileiros que querem falar francês.</p>
      </footer>
    </div>
  );
}
