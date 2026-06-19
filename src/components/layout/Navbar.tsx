"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Sun, Moon, Flame, Zap, LayoutDashboard,
  BookOpen, MessageCircle, Trophy, Menu, X,
} from "lucide-react";
import { useUserStore } from "@/store/userStore";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/lesson", label: "Lições", icon: BookOpen },
  { href: "/claire", label: "Claire", icon: MessageCircle },
  { href: "/achievements", label: "Conquistas", icon: Trophy },
];

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { progress } = useUserStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [, startTransition] = useTransition();

  const navigate = (href: string) => {
    setMobileOpen(false);
    startTransition(() => {
      router.push(href);
    });
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo — French Journey identity */}
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #7c3aed, #9333ea)" }}
            >
              🗼
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-bold text-sm tracking-tight text-white">French Journey</span>
              <span className="text-[10px] text-zinc-600 font-medium tracking-wide">Paris → Nice</span>
            </div>
          </button>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <button
                  key={item.href}
                  onClick={() => navigate(item.href)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                    active
                      ? "text-quest-300"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                  style={active ? { background: "rgba(124,58,237,0.15)" } : {}}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1.5"
              style={{ background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.2)" }}>
              <Flame className="w-4 h-4 text-orange-400" />
              <span className="text-sm font-bold text-orange-300">{progress.streakDays}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1.5"
              style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)" }}>
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-bold text-amber-300">{progress.totalXP}</span>
            </div>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)" }}
            >
              {progress.level}
            </div>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-center"
            >
              {theme === "dark"
                ? <Sun className="w-4 h-4 text-zinc-400" />
                : <Moon className="w-4 h-4 text-zinc-400" />}
            </button>
            {/* Hamburger */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-4 h-4 text-zinc-400" /> : <Menu className="w-4 h-4 text-zinc-400" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/5 px-4 pb-4 pt-2 space-y-1">
            {navItems.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <button
                  key={item.href}
                  onClick={() => navigate(item.href)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                    active ? "text-quest-300" : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                  style={active ? { background: "rgba(124,58,237,0.15)" } : {}}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </button>
              );
            })}
            <div className="flex items-center gap-3 px-4 pt-2 border-t border-white/5 mt-2">
              <div className="flex items-center gap-1.5 text-sm">
                <Flame className="w-4 h-4 text-orange-400" />
                <span className="font-bold text-orange-300">{progress.streakDays} dias</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <Zap className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-amber-300">{progress.totalXP} XP</span>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Bottom nav mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-white/5 px-2 py-2 flex justify-around">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <button
              key={item.href}
              onClick={() => navigate(item.href)}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all flex-1",
                active ? "text-quest-400" : "text-zinc-600 hover:text-zinc-400"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
