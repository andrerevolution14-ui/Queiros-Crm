"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, User, Loader2, ShieldCheck, AlertCircle, Eye, EyeOff } from "lucide-react";
import { CentenarioLogo } from "@/components/brand/centenario-logo";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error || "Utilizador ou palavra-passe incorretos.");
        setLoading(false);
        return;
      }

      const nextPath = searchParams.get("next");
      const target = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      router.replace(target);
      router.refresh();
    } catch {
      setError("Falha de ligação ao servidor. Tente novamente.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-[#071828] to-teal-950 text-white">
      <div className="w-full max-w-md rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.6)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-1">
            <CentenarioLogo size="md" showSubtitle={false} />
          </div>
          <h1 className="text-xl font-black tracking-tight text-white">Acesso Reservado</h1>
          <p className="text-xs text-cyan-100/80 font-medium">
            Introduza as suas credenciais para aceder ao CRM. A sessão fica guardada neste computador.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="crm-username" className="text-xs font-bold uppercase tracking-wider text-cyan-200/90">
              Utilizador
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-cyan-200/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="crm-username"
                type="text"
                autoComplete="username"
                autoFocus
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="andre"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-950/60 border border-white/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="crm-password" className="text-xs font-bold uppercase tracking-wider text-cyan-200/90">
              Palavra-passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-cyan-200/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="crm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-950/60 border border-white/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-500/20 border border-rose-400/40 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !username.trim() || !password}
            className="w-full h-11 rounded-xl font-bold text-sm bg-gradient-to-b from-cyan-300 via-cyan-400 to-teal-500 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_6px_20px_rgba(0,220,255,0.35)] hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {loading ? "A validar acesso…" : "Entrar no CRM"}
          </button>
        </form>

        <div className="pt-2 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-cyan-100/70">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Sessão persistente protegida via Neon PostgreSQL</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <LoginForm />
    </Suspense>
  );
}

