import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Loader2, AlertCircle, Plus, ChevronLeft, Sparkles, Shield, Zap, Bot } from "lucide-react";

interface Account {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  isActive: boolean;
}

function getAvatarUrl(userId: string, avatar: string | null): string {
  if (!avatar) return `https://cdn.discordapp.com/embed/avatars/${parseInt(userId) % 5}.png`;
  return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=128`;
}

interface PublicStats { commandCount: number; guildCount: number }

export default function Login() {
  const [, setLocation] = useLocation();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    if (err) {
      const msgs: Record<string, string> = {
        no_code: "لم يتم الحصول على رمز التفويض من Discord",
        invalid_state: "رمز الحالة غير صالح، يرجى المحاولة مجدداً",
        token_exchange_failed: "فشل تبادل رمز الوصول مع Discord",
        fetch_user_failed: "فشل في جلب معلومات المستخدم",
        internal: "حدث خطأ داخلي، يرجى المحاولة مجدداً",
      };
      setError(msgs[err] ?? `خطأ: ${err}`);
    }
    fetch("/api/auth/accounts", { credentials: "include" })
      .then(r => r.json())
      .then(data => { setAccounts(data.accounts ?? []); setLoading(false); })
      .catch(() => setLoading(false));

    fetch("/api/public/stats")
      .then(r => r.json())
      .then((s: PublicStats) => setPublicStats(s))
      .catch(() => {});
  }, []);

  const getCsrf = () =>
    document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/)?.[1] ?? "";

  const handleSwitch = async (userId: string) => {
    setSwitching(userId);
    try {
      const res = await fetch("/api/auth/switch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrf(),
        },
        credentials: "include",
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        window.location.href = "/subscriptions";
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? data.message ?? "فشل التبديل — حاول مرة أخرى");
      }
    } catch {
      setError("حدث خطأ في الشبكة");
    } finally {
      setSwitching(null);
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex items-center justify-center bg-background">

      {/* ── Animated background orbs ── */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="orb orb-violet animate-orb-float"
          style={{ width: 600, height: 600, top: "-15%", right: "-10%", animationDuration: "12s" }}
        />
        <div
          className="orb orb-cyan animate-orb-float"
          style={{ width: 450, height: 450, bottom: "-10%", left: "-8%", animationDuration: "9s", animationDelay: "-4s" }}
        />
        <div
          className="orb orb-pink animate-orb-float"
          style={{ width: 300, height: 300, top: "55%", right: "40%", animationDuration: "14s", animationDelay: "-7s" }}
        />
      </div>

      {/* ── Grid overlay ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.025]"
        style={{
          backgroundImage: `linear-gradient(rgba(139,92,246,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.5) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      {/* ── Feature badges (desktop) ── */}
      <div className="absolute top-8 left-8 hidden lg:flex flex-col gap-3 animate-slide-in-left delay-300">
        {[
          { icon: <Shield className="w-4 h-4 text-emerald-400" />, label: "Advanced Protection" },
          { icon: <Zap className="w-4 h-4 text-amber-400" />, label: "Instant Commands" },
          { icon: <Bot className="w-4 h-4 text-violet-400" />, label: "Customizable Bot" },
        ].map((f, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] backdrop-blur-xl"
            style={{ animationDelay: `${300 + i * 100}ms` }}
          >
            {f.icon}
            <span className="text-xs text-white/60 font-medium">{f.label}</span>
          </div>
        ))}
      </div>

      {/* ── Main card ── */}
      <div className="relative z-10 w-full max-w-sm px-4">

        {/* Logo */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="relative inline-flex flex-col items-center">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-violet-800 flex items-center justify-center shadow-[0_0_50px_rgba(139,92,246,0.55),0_20px_40px_rgba(0,0,0,0.5)]">
                <Sparkles className="w-10 h-10 text-white" />
              </div>
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-600 opacity-15 blur-xl animate-glow-pulse" />
              {/* Orbiting dot */}
              <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 border-2 border-background shadow-[0_0_10px_rgba(6,182,212,0.7)] animate-spin-slow" style={{ transformOrigin: "20px 20px" }} />
            </div>
            <h1 className="mt-5 text-3xl font-black gradient-text tracking-tight">Discord Ops</h1>
            <p className="mt-1.5 text-sm text-white/40 font-medium">لوحة تحكم البوتات الاحترافية</p>
          </div>
        </div>

        {/* Error alert */}
        {error && (
          <div className="mb-4 flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/25 rounded-xl animate-fade-in-up">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span className="text-sm text-red-300">{error}</span>
          </div>
        )}

        {/* Card */}
        <div className="animate-fade-in-up delay-100">
          <div className="relative bg-white/[0.03] backdrop-blur-2xl border border-white/[0.07] rounded-2xl overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.6)]">

            {/* Top gradient line */}
            <div className="h-px bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />

            <div className="p-6 space-y-4">

              {/* Loading state */}
              {loading && (
                <div className="flex justify-center py-8">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-violet-400 animate-spin" />
                    </div>
                    <p className="text-xs text-white/30">Verifying your accounts...</p>
                  </div>
                </div>
              )}

              {/* Existing accounts */}
              {!loading && accounts.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-white/25 uppercase tracking-[0.18em] mb-3">Saved Accounts</p>
                  <div className="space-y-2">
                    {accounts.map((account, i) => (
                      <button
                        key={account.userId}
                        onClick={() => handleSwitch(account.userId)}
                        disabled={switching === account.userId}
                        className="group w-full flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.035] hover:bg-violet-500/10 border border-white/[0.06] hover:border-violet-500/25 transition-all duration-200 disabled:opacity-50 animate-fade-in-up"
                        style={{ animationDelay: `${i * 60}ms` }}
                      >
                        <div className="relative flex-shrink-0">
                          <img
                            src={getAvatarUrl(account.userId, account.avatar)}
                            alt={account.username}
                            className="w-10 h-10 rounded-full ring-2 ring-white/10 group-hover:ring-violet-400/40 transition-all"
                          />
                          <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background ${account.isActive ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" : "bg-white/20"}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-white/90 truncate">
                            {account.username}
                            {account.discriminator !== "0" && (
                              <span className="text-white/30 font-normal">#{account.discriminator}</span>
                            )}
                          </p>
                          <p className="text-[11px] text-white/35 mt-0.5">
                            {account.isActive ? "Active account" : "Click to sign in"}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          {switching === account.userId ? (
                            <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                          ) : (
                            <ChevronLeft className="w-4 h-4 text-white/20 group-hover:text-violet-400 transition-colors" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/[0.05]">
                    <button
                      onClick={() => { window.location.href = "/api/auth/add-account"; }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.05] hover:border-white/[0.1] text-white/40 hover:text-white/70 text-xs font-medium transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Another Account
                    </button>
                  </div>
                </div>
              )}

              {/* Login button (no accounts) */}
              {!loading && accounts.length === 0 && (
                <div className="space-y-5">
                  <div className="text-center space-y-1.5">
                    <h2 className="text-lg font-bold text-white/90">Welcome</h2>
                    <p className="text-sm text-white/35">سجّل دخولك عبر Discord للوصول إلى لوحة التحكم</p>
                  </div>

                  {/* Discord button */}
                  <button
                    onClick={() => { window.location.href = "/api/auth/discord"; }}
                    className="group relative w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl font-bold text-[15px] text-white overflow-hidden transition-all duration-300 active:scale-[0.98]"
                    style={{
                      background: "linear-gradient(135deg, #5865F2, #4752C4)",
                      boxShadow: "0 0 0 1px rgba(88,101,242,0.3), 0 8px 30px rgba(88,101,242,0.35)",
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity -skew-x-12" />
                    <svg className="w-5 h-5 flex-shrink-0 relative z-10" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057A19.9 19.9 0 0 0 5.9 21.84a.077.077 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.033.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
                    </svg>
                    <span className="relative z-10">Login with Discord</span>
                  </button>

                  {/* Stats row */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {[
                      { value: publicStats ? `${publicStats.commandCount}+` : "…", label: "Commands" },
                      { value: publicStats ? `${publicStats.guildCount}` : "…", label: "Servers" },
                      { value: "24/7", label: "Online" },
                    ].map((s, i) => (
                      <div key={i} className="text-center py-2 rounded-lg bg-white/[0.025] border border-white/[0.04]">
                        <div className="text-sm font-black gradient-text">{s.value}</div>
                        <div className="text-[10px] text-white/30 mt-0.5">{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Bottom gradient line */}
            <div className="h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
          </div>
        </div>

        {/* Footer note */}
        <p className="text-center text-[11px] text-white/20 mt-5 animate-fade-in delay-500">
          جلستك محمية بتشفير JWT • تُخزَّن لمدة 30 يوم
        </p>
      </div>

      {/* ── Right side decorations (desktop) ── */}
      <div className="absolute bottom-8 left-8 hidden lg:block animate-fade-in delay-700">
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
          <span className="text-xs text-emerald-400/80 font-medium">All systems operational</span>
        </div>
      </div>
    </div>
  );
}
