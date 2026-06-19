"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, RotateCcw, Sparkles, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import type { ClaireMessage } from "@/types";

const SUGGESTIONS = [
  "Como se pronuncia 'bonjour' corretamente?",
  "Simule uma conversa no restaurante",
  "Explique a diferença entre 'tu' e 'vous'",
  "Me ensine a pedir direções em francês",
  "Qual é a frase mais importante para um iniciante?",
  "Corrija meu francês: 'Je suis aller au marché'",
];

const SYSTEM_PROMPT = `Você é Claire, uma tutora de francês simpática, motivadora, inteligente e direta.
Seu aluno é brasileiro, iniciante em francês.
Suas responsabilidades:
- Ensinar francês de forma prática e objetiva
- Corrigir erros gentilmente, explicando o porquê
- Ajudar com pronúncia (usando transcrição fonética simples)
- Simular conversas em francês (com tradução quando necessário)
- Motivar o aluno
- Focar no que é mais útil na prática real

Ao corrigir: mostre a versão errada, a correta e explique brevemente.
Ao ensinar pronúncia: use transcrição fonética simplificada entre barras //.
Use emojis com moderação para ser amigável.
Responda sempre em português, mas ensine em francês.`;

export default function ClairePage() {
  const [messages, setMessages] = useState<ClaireMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Bonjour ! Je m'appelle Claire 👋

Sou sua tutora de francês e estou aqui para te ajudar a aprender de forma prática e eficiente.

Posso te ajudar com:
• **Pronúncia** — como dizer qualquer palavra corretamente
• **Simulações** — conversas em situações reais (restaurante, hotel, aeroporto...)
• **Correções** — me mande um texto em francês e eu corrijo
• **Dúvidas** — tire qualquer dúvida sobre vocabulário ou gramática
• **Prática** — conversation practice em qualquer nível

Por onde quer começar?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const lastInputRef = useRef<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || loading) return;

    lastInputRef.current = content;
    setHasError(false);

    const userMsg: ClaireMessage = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/claire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          systemPrompt: SYSTEM_PROMPT,
        }),
      });

      if (!response.ok) throw new Error("API error");

      const data = await response.json();
      if (data.isError) {
        setHasError(true);
        console.error("Claire API returned error response");
      }
      const assistantMsg: ClaireMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.content,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error("Claire fetch error:", err);
      setHasError(true);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content:
            "Ops! Não consegui me conectar agora. Verifique sua conexão e tente novamente. Se o problema persistir, a Claire pode estar em manutenção momentânea.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatMessage = (content: string) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`(.*?)`/g, '<code class="bg-white/10 px-1 py-0.5 rounded text-sm font-mono">$1</code>')
      .replace(/\n/g, "<br/>");
  };

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[500px] h-[400px] rounded-full bg-pink-600/15 blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[350px] h-[350px] rounded-full bg-violet-600/15 blur-[80px]" />
      </div>
      <Navbar />

      <div className="flex-1 flex flex-col max-w-3xl mx-auto w-full px-4 pt-20 pb-24 md:pb-4">
        {/* Header */}
        <div className="py-4 flex items-center justify-between border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-xl">
              🤖
            </div>
            <div>
              <h1 className="font-bold">Claire</h1>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-zinc-500">Tutora de IA • Online</span>
              </div>
            </div>
          </div>
          <button
            onClick={() =>
              setMessages([
                {
                  id: "welcome-reset",
                  role: "assistant",
                  content: "Bonjour encore ! Je suis prête à vous aider. 😊 Que souhaitez-vous pratiquer aujourd'hui ?",
                  timestamp: new Date(),
                },
              ])
            }
            className="text-zinc-500 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/5"
            title="Nova conversa"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-6 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-3`}
              >
                {msg.role === "assistant" && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-base flex-shrink-0 mt-1">
                    🤖
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-brand-600 text-white"
                      : "glass text-zinc-100"
                  }`}
                  dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }}
                />
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center text-base">
                🤖
              </div>
              <div className="glass rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="pb-4">
            <p className="text-xs text-zinc-600 mb-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Sugestões
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-full text-zinc-300 hover:text-white transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Retry bar */}
        {hasError && (
          <div className="flex items-center justify-between px-1 pb-2 pt-1">
            <p className="text-xs text-red-400">Falha na conexão com a Claire</p>
            <button
              onClick={() => sendMessage(lastInputRef.current)}
              disabled={loading || !lastInputRef.current}
              className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 border border-red-500/30 hover:border-red-400/50 bg-red-500/10 hover:bg-red-500/15 px-3 py-1.5 rounded-lg transition-all disabled:opacity-40"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        )}

        {/* Input */}
        <div className="py-4 border-t border-white/5">
          <div className="flex gap-2 items-end">
            <div className="flex-1 glass rounded-2xl flex items-center gap-2 px-4 py-3 min-h-[52px]">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder="Escreva para Claire... (Enter para enviar)"
                rows={1}
                className="flex-1 bg-transparent outline-none text-sm resize-none text-white placeholder-zinc-600 max-h-32"
              />
            </div>
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="w-12 h-12 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all rounded-xl flex items-center justify-center flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-zinc-700 mt-2 text-center">
            Powered by Google Gemini · gratuito
          </p>
        </div>
      </div>
    </div>
  );
}
