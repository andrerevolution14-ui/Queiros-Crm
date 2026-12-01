"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, User, Loader2, ShieldCheck, AlertCircle, Eye, EyeOff } from "lucide-react";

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
    <div className="aero-bg min-h-screen w-full flex items-center justify-center p-4 text-slate-900 dark:text-white">
      <span aria-hidden className="glass-bubble w-40 h-40 top-[12%] left-[10%]" />
      <span aria-hidden className="glass-bubble w-24 h-24 bottom-[14%] right-[12%] [animation-delay:-7s]" />
      <div className="glass-modal relative z-10 w-full max-w-md rounded-[32px] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="glass-chip px-5 py-3 rounded-full mb-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/centenario-pe-dark.png" alt="Centenario" className="brand-logo h-8 w-auto dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/centenario-pe-light.png" alt="" aria-hidden className="brand-logo h-8 w-auto hidden dark:block" />
          </div>
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">Acesso Reservado</h1>
          <p className="text-xs text-slate-500 dark:text-sky-100/80 font-medium">
            Introduza as suas credenciais para aceder ao CRM. A sessão fica guardada neste computador.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="crm-username" className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-200">
              Utilizador
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="crm-username"
                type="text"
                autoComplete="username"
                autoFocus
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="andre"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl glass-input dark:bg-slate-950/50 border text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="crm-password" className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-200">
              Palavra-passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="crm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-10 rounded-xl glass-input dark:bg-slate-950/50 border text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50/80 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !username.trim() || !password}
            className="glass-btn-primary w-full h-12 rounded-full font-bold text-sm text-white disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {loading ? "A validar acesso…" : "Entrar no CRM"}
          </button>
        </form>

        <div className="pt-2 border-t border-white/60 dark:border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-sky-100/70">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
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

