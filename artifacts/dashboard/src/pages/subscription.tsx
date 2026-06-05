import { useState, useEffect, useCallback } from "react";
import {
  Crown, XCircle, AlertTriangle, Server,
  ChevronDown, ChevronUp, Loader2, Zap, Activity, Globe,
  Wifi, Calendar, Hash,
} from "lucide-react";
import { useLocation } from "wouter";

interface BotStatus {
  connected: boolean; guilds: number; username?: string; ping?: number;
  userId?: string; avatar?: string | null; banner?: string | null;
}
interface Subscription {
  id: string; type: string; startDate: string; endDate: string;
  active: boolean; features: string[]; notes?: string;
  expired: boolean; daysLeft: number;
  botStatus: BotStatus;
}
interface GuildItem { id: string; name: string; icon: string | null; memberCount: number; }

const TYPE_CONFIG: Record<string, {
  label: string; emoji: string; gradient: string;
  bannerFrom: string; bannerVia: string; bannerTo: string;
  orb: string; badgeBg: string; badgeText: string; badgeBorder: string;
  btnBg: string; btnShadow: string;
}> = {
  system: {
    label: "System", emoji: "🤖",
    gradient: "from-violet-600 to-indigo-700",
    bannerFrom: "#130b24", bannerVia: "#1e0e3d", bannerTo: "#100a20",
    orb: "#7c3aed",
    badgeBg: "rgba(124,58,237,0.18)", badgeText: "#c4b5fd", badgeBorder: "rgba(124,58,237,0.35)",
    btnBg: "linear-gradient(135deg,#7c3aed,#4f46e5)", btnShadow: "rgba(124,58,237,0.4)",
  },
  levels: {
    label: "Levels", emoji: "📊",
    gradient: "from-blue-600 to-cyan-700",
    bannerFrom: "#08142b", bannerVia: "#0b2040", bannerTo: "#061525",
    orb: "#0ea5e9",
    badgeBg: "rgba(14,165,233,0.18)", badgeText: "#7dd3fc", badgeBorder: "rgba(14,165,233,0.35)",
    btnBg: "linear-gradient(135deg,#0ea5e9,#0891b2)", btnShadow: "rgba(14,165,233,0.4)",
  },
  games: {
    label: "Games", emoji: "🎮",
    gradient: "from-rose-600 to-pink-700",
    bannerFrom: "#220810", bannerVia: "#3a0c1a", bannerTo: "#180608",
    orb: "#f43f5e",
    badgeBg: "rgba(244,63,94,0.18)", badgeText: "#fda4af", badgeBorder: "rgba(244,63,94,0.35)",
    btnBg: "linear-gradient(135deg,#f43f5e,#be185d)", btnShadow: "rgba(244,63,94,0.4)",
  },
  music: {
    label: "Music", emoji: "🎵",
    gradient: "from-emerald-600 to-teal-700",
    bannerFrom: "#041a0f", bannerVia: "#063320", bannerTo: "#031510",
    orb: "#10b981",
    badgeBg: "rgba(16,185,129,0.18)", badgeText: "#6ee7b7", badgeBorder: "rgba(16,185,129,0.35)",
    btnBg: "linear-gradient(135deg,#10b981,#0d9488)", btnShadow: "rgba(16,185,129,0.4)",
  },
  economy: {
    label: "Economy", emoji: "💰",
    gradient: "from-amber-500 to-yellow-600",
    bannerFrom: "#1c1000", bannerVia: "#2e1900", bannerTo: "#160d00",
    orb: "#f59e0b",
    badgeBg: "rgba(245,158,11,0.18)", badgeText: "#fcd34d", badgeBorder: "rgba(245,158,11,0.35)",
    btnBg: "linear-gradient(135deg,#f59e0b,#d97706)", btnShadow: "rgba(245,158,11,0.4)",
  },
};

function getCfg(type: string) {
  return TYPE_CONFIG[type.toLowerCase()] ?? {
    label: type.charAt(0).toUpperCase() + type.slice(1), emoji: "🤖",
    gradient: "from-slate-600 to-gray-700",
    bannerFrom: "#0d0d0d", bannerVia: "#1a1a1a", bannerTo: "#0a0a0a",
    orb: "#6b7280",
    badgeBg: "rgba(107,114,128,0.18)", badgeText: "#d1d5db", badgeBorder: "rgba(107,114,128,0.35)",
    btnBg: "linear-gradient(135deg,#6b7280,#4b5563)", btnShadow: "rgba(107,114,128,0.4)",
  };
}

function fmt(iso: string) {
  try { return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }); }
  catch { return iso; }
}
function avatarUrl(userId?: string, avatar?: string | null) {
  return userId && avatar
    ? `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=256`
    : "https://cdn.discordapp.com/embed/avatars/0.png";
}
function bannerUrl(userId?: string, banner?: string | null) {
  return userId && banner ? `https://cdn.discordapp.com/banners/${userId}/${banner}.png?size=600` : null;
}

// ─── Subscription Card ────────────────────────────────────────────────────────
function SubCard({ sub, index }: { sub: Subscription; index: number }) {
  const cfg = getCfg(sub.type);
  const [showGuilds, setShowGuilds] = useState(false);
  const [guilds, setGuilds] = useState<GuildItem[]>([]);
  const [guildsLoading, setGuildsLoading] = useState(false);
  const [, nav] = useLocation();

  const bg = bannerUrl(sub.botStatus.userId, sub.botStatus.banner);
  const av = avatarUrl(sub.botStatus.userId, sub.botStatus.avatar);

  const toggleGuilds = async () => {
    if (showGuilds) { setShowGuilds(false); return; }
    setShowGuilds(true);
    if (guilds.length) return;
    setGuildsLoading(true);
    try {
      const d = await fetch(`/api/subscriptions/${sub.id}/guilds`, { credentials: "include" }).then(r => r.json());
      setGuilds(d.guilds ?? []);
    } catch {}
    setGuildsLoading(false);
  };

  return (
    <div
      className="rounded-2xl overflow-hidden border border-white/[0.07] shadow-[0_8px_40px_rgba(0,0,0,0.55)] animate-fade-in-up"
      style={{ background: "#0b0b14", animationDelay: `${index * 90}ms` }}
    >

      {/* ── Banner ─────────────────────────────────────────────────────────── */}
      <div className="relative h-36 overflow-hidden">
        {bg ? (
          <img src={bg} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0" style={{
            background: `linear-gradient(135deg, ${cfg.bannerFrom} 0%, ${cfg.bannerVia} 50%, ${cfg.bannerTo} 100%)`,
          }}>
            {/* Glow orbs */}
            <div className="absolute top-2 right-10 w-32 h-32 rounded-full blur-3xl opacity-25"
              style={{ background: cfg.orb }} />
            <div className="absolute -bottom-4 left-20 w-40 h-20 rounded-full blur-3xl opacity-15"
              style={{ background: cfg.orb }} />
            <div className="absolute top-6 left-1/2 w-20 h-20 rounded-full blur-2xl opacity-10"
              style={{ background: cfg.orb }} />
            {/* Dot grid */}
            <div className="absolute inset-0 opacity-[0.035]" style={{
              backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }} />
          </div>
        )}

        {/* Subscription type badge — top right */}
        <div
          className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold backdrop-blur-md border"
          style={{ background: cfg.badgeBg, color: cfg.badgeText, borderColor: cfg.badgeBorder }}
        >
          <span>{cfg.emoji}</span>
          <span>{cfg.label} Bot</span>
        </div>

        {/* Online status — top left */}
        <div className={`absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-md border text-[11px] font-medium ${
          sub.botStatus.connected
            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
            : sub.expired
            ? "bg-red-500/20 text-red-300 border-red-500/30"
            : "bg-white/[0.08] text-white/45 border-white/[0.12]"
        }`}>
          {sub.botStatus.connected
            ? <><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Online</>
            : sub.expired
            ? <><XCircle className="w-3 h-3" />Expired</>
            : <><span className="w-1.5 h-1.5 rounded-full bg-white/25" />Offline</>
          }
        </div>

        {/* Bottom fade */}
        <div className="absolute inset-x-0 bottom-0 h-12"
          style={{ background: "linear-gradient(to top, #0b0b14, transparent)" }} />
      </div>

      <div className="px-5 pb-5">

        {/* ── Avatar row ─────────────────────────────────────────────────── */}
        <div className="flex items-end justify-between -mt-10 mb-4 relative z-10">
          {/* Avatar */}
          <div className="relative">
            <div className="w-[72px] h-[72px] rounded-2xl overflow-hidden ring-[3px] ring-[#0b0b14] shadow-xl">
              <img
                src={av}
                alt={sub.botStatus.username ?? "Bot"}
                className="w-full h-full object-cover"
                onError={e => { (e.target as HTMLImageElement).src = "https://cdn.discordapp.com/embed/avatars/0.png"; }}
              />
            </div>
            <div
              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[#0b0b14]"
              style={{
                background: sub.botStatus.connected ? "#34d399" : "#3f3f46",
                boxShadow: sub.botStatus.connected ? "0 0 8px rgba(52,211,153,0.7)" : "none",
              }}
            />
          </div>

          {/* Quick stats */}
          <div className="flex items-center gap-2 pb-1">
            {sub.botStatus.connected && sub.botStatus.ping !== undefined && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px]"
                style={{ background: "rgba(16,185,129,0.08)", borderColor: "rgba(16,185,129,0.2)" }}>
                <Wifi className="w-3 h-3 text-emerald-400" />
                <span className="font-mono text-emerald-300">{sub.botStatus.ping}ms</span>
              </div>
            )}
            {sub.botStatus.connected && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px]"
                style={{ background: "rgba(14,165,233,0.08)", borderColor: "rgba(14,165,233,0.2)" }}>
                <Server className="w-3 h-3 text-cyan-400" />
                <span className="font-mono text-cyan-300">{sub.botStatus.guilds}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Bot name ───────────────────────────────────────────────────── */}
        {sub.botStatus.connected && sub.botStatus.username ? (
          <div className="mb-4">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-[22px] font-black text-white leading-tight">{sub.botStatus.username}</h3>
              <span className="text-white/30 text-[13px] font-mono">#BOT</span>
            </div>
            {sub.botStatus.userId && (
              <p className="text-[11px] text-white/25 font-mono mt-0.5">ID · {sub.botStatus.userId}</p>
            )}
          </div>
        ) : (
          <div className="mb-4">
            <h3 className="text-[18px] font-black leading-tight" style={{ color: `${cfg.badgeText}88` }}>
              {cfg.emoji} {cfg.label} Bot
            </h3>
            <p className="text-[11px] text-white/25 mt-0.5">Bot offline</p>
          </div>
        )}

        {/* ── Info grid ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
          {[
            {
              icon: <Hash className="w-3 h-3" />, label: "Sub ID",
              value: `#${sub.id.slice(-6).toUpperCase()}`,
              textClass: "font-mono text-white/70",
              iconColor: "text-white/25",
            },
            {
              icon: <Zap className="w-3 h-3" />, label: "Remaining",
              value: sub.expired ? "Expired" : `${sub.daysLeft} days`,
              textClass: sub.expired ? "text-red-300" : sub.daysLeft <= 7 ? "text-amber-300" : "text-emerald-300",
              iconColor: sub.expired ? "text-red-400/50" : sub.daysLeft <= 7 ? "text-amber-400/50" : "text-emerald-400/50",
            },
            {
              icon: <Calendar className="w-3 h-3" />, label: "Started",
              value: fmt(sub.startDate),
              textClass: "text-white/60",
              iconColor: "text-white/25",
            },
            {
              icon: <Calendar className="w-3 h-3" />, label: "Expires",
              value: fmt(sub.endDate),
              textClass: sub.expired ? "text-red-300" : sub.daysLeft <= 7 ? "text-amber-300" : "text-white/60",
              iconColor: sub.expired ? "text-red-400/50" : sub.daysLeft <= 7 ? "text-amber-400/50" : "text-white/25",
            },
          ].map((item, i) => (
            <div key={i} className="px-3 py-2.5 rounded-xl border"
              style={{ background: "rgba(255,255,255,0.025)", borderColor: "rgba(255,255,255,0.055)" }}>
              <div className={`flex items-center gap-1 mb-1.5 ${item.iconColor}`}>
                {item.icon}
                <span className="text-[10px] uppercase tracking-wide">{item.label}</span>
              </div>
              <p className={`text-[13px] font-bold truncate ${item.textClass}`}>{item.value}</p>
            </div>
          ))}
        </div>

        {/* ── Days progress bar ──────────────────────────────────────────── */}
        {!sub.expired && sub.active && (
          <div className="mb-4">
            <div className="flex justify-between text-[10px] mb-1.5 text-white/30">
              <span>Subscription Progress</span>
              <span className="text-white/50 font-semibold">{sub.daysLeft}d left</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${Math.min(100, Math.max(3, (sub.daysLeft / 365) * 100))}%`,
                  background: sub.daysLeft <= 7
                    ? "linear-gradient(90deg,#f59e0b,#ef4444)"
                    : `linear-gradient(90deg,${cfg.orb},${cfg.orb}88)`,
                  boxShadow: `0 0 8px ${cfg.orb}55`,
                }}
              />
            </div>
          </div>
        )}

        {/* ── Features ── */}
        {sub.features.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {sub.features.map(f => (
              <span key={f} className="text-[11px] px-2.5 py-1 rounded-full border font-medium"
                style={{ background: cfg.badgeBg, color: cfg.badgeText, borderColor: cfg.badgeBorder }}>
                {f}
              </span>
            ))}
          </div>
        )}

        {/* ── Notes ── */}
        {sub.notes && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl border flex items-start gap-2 text-[12px]"
            style={{ background: "rgba(245,158,11,0.06)", borderColor: "rgba(245,158,11,0.2)", color: "rgba(253,211,77,0.8)" }}>
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-400" />
            {sub.notes}
          </div>
        )}

        {/* ── Bot offline notice ──────────────────────────────────────── */}
        {!sub.botStatus.connected && (
          <div className="mb-0 px-3.5 py-2.5 rounded-xl border flex items-center gap-2 text-[12px] text-white/30"
            style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.05)" }}>
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-white/20" />
            Bot is offline — contact admin.
          </div>
        )}

        {/* ── Guilds ────────────────────────────────────────────────────── */}
        {sub.botStatus.connected && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            <button
              onClick={toggleGuilds}
              className="group w-full flex items-center gap-2.5 text-left transition-all"
            >
              <div className="w-7 h-7 rounded-lg flex items-center justify-center border bg-cyan-500/10 border-cyan-500/20">
                <Server className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <span className="text-[13px] font-semibold text-white/65 group-hover:text-white/90 transition-colors">Servers</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full font-mono border bg-cyan-500/10 text-cyan-400 border-cyan-500/20">
                {sub.botStatus.guilds}
              </span>
              <span className="ml-auto">
                {showGuilds
                  ? <ChevronUp className="w-4 h-4 text-white/25 group-hover:text-white/55" />
                  : <ChevronDown className="w-4 h-4 text-white/25 group-hover:text-white/55" />
                }
              </span>
            </button>

            {showGuilds && (
              <div className="mt-3">
                {guildsLoading ? (
                  <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 text-violet-400 animate-spin" /></div>
                ) : guilds.length === 0 ? (
                  <div className="text-center py-5">
                    <Server className="w-7 h-7 mx-auto mb-2 text-white/10" />
                    <p className="text-[12px] text-white/25">No servers — invite the bot first</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {guilds.map((g, i) => (
                      <button
                        key={g.id}
                        onClick={() => nav(`/guild/${g.id}`)}
                        className="group flex items-center gap-3 p-3 rounded-xl border transition-all duration-200 text-left animate-fade-in-up"
                        style={{
                          background: "rgba(255,255,255,0.025)",
                          borderColor: "rgba(255,255,255,0.055)",
                          animationDelay: `${i * 40}ms`,
                        }}
                        onMouseEnter={e => {
                          (e.currentTarget as HTMLElement).style.background = `${cfg.orb}15`;
                          (e.currentTarget as HTMLElement).style.borderColor = `${cfg.orb}40`;
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.025)";
                          (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.055)";
                        }}
                      >
                        {g.icon ? (
                          <img src={`https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=64`}
                            className="w-10 h-10 rounded-xl flex-shrink-0" alt="" />
                        ) : (
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cfg.gradient} flex items-center justify-center text-[13px] font-black text-white flex-shrink-0`}>
                            {g.name.charAt(0)}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-white/75 group-hover:text-white transition-colors truncate">{g.name}</p>
                          <p className="text-[11px] text-white/30 mt-0.5">{g.memberCount.toLocaleString()} members</p>
                        </div>
                        <Globe className="w-3.5 h-3.5 text-white/20 group-hover:text-white/50 transition-colors flex-shrink-0" style={{ color: undefined }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SubscriptionPage() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch_ = useCallback(() => {
    setLoading(true);
    fetch("/api/subscriptions/me", { credentials: "include" })
      .then(r => r.json())
      .then(d => { setSubs(d.subscriptions ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { fetch_(); }, [fetch_]);

  const active    = subs.filter(s => !s.expired && s.active);
  const connected = subs.filter(s => s.botStatus.connected);
  const guilds    = connected.reduce((a, s) => a + s.botStatus.guilds, 0);
  const expiring  = subs.filter(s => !s.expired && s.active && s.daysLeft <= 7).length;

  return (
    <div className="p-4 md:p-8 space-y-6 page-enter">

      {/* Header */}
      <div className="flex items-center gap-4 animate-fade-in-up">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.35)]">
          <Crown className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">My Subscriptions</h1>
          <p className="text-[13px] text-white/40 mt-0.5">Subscriptions linked to your Discord account</p>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-24">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
              <Loader2 className="w-7 h-7 text-violet-400 animate-spin" />
            </div>
            <div className="absolute -inset-1 rounded-2xl bg-violet-500/10 blur-lg animate-pulse" />
          </div>
          <p className="mt-4 text-[13px] text-white/30">Loading your subscriptions...</p>
        </div>
      )}

      {/* Empty */}
      {!loading && subs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in-up">
          <div className="relative mb-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-white/[0.05] flex items-center justify-center">
              <Crown className="w-10 h-10 text-white/15" />
            </div>
            <div className="absolute -inset-2 rounded-3xl bg-violet-500/5 blur-xl" />
          </div>
          <h2 className="text-xl font-black text-white/70 mb-2">No subscriptions found</h2>
          <p className="text-[13px] text-white/35 max-w-sm">Contact the admin to add a subscription linked to your Discord ID.</p>
        </div>
      )}

      {/* Content */}
      {!loading && subs.length > 0 && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 animate-fade-in-up">
            {[
              { icon: <Activity className="w-4 h-4 text-emerald-400" />, label: "Active",   value: active.length, color: "emerald" },
              { icon: <Globe    className="w-4 h-4 text-cyan-400"    />, label: "Servers",  value: guilds,         color: "cyan"    },
              { icon: <Zap      className="w-4 h-4 text-amber-400"   />, label: "Expiring", value: expiring,        color: "amber"   },
            ].map((s, i) => (
              <div
                key={i}
                className="relative rounded-2xl border p-4 hover:-translate-y-0.5 transition-transform duration-200 animate-fade-in-up overflow-hidden"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  borderColor: "rgba(255,255,255,0.06)",
                  animationDelay: `${i * 60}ms`,
                }}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-3 bg-${s.color}-500/10 border border-${s.color}-500/20`}>
                  {s.icon}
                </div>
                <div className="text-2xl font-black text-white mb-0.5">{s.value}</div>
                <div className="text-[11px] text-white/35">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Cards */}
          <div className="space-y-5">
            {subs.map((sub, i) => (
              <SubCard key={sub.id} sub={sub} index={i} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
