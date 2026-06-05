import React from "react";
import { Hash, ShieldAlert, Users, Volume2, Megaphone, FolderOpen, AlertTriangle, Ban, Clock, Shield, Zap, Star } from "lucide-react";
import { useGuildQuery, GuildInfo, GuildStats } from "@/lib/guild-api";

const CHANNEL_TYPE_ICONS: Record<number, React.ReactElement> = {
  0:  <Hash     className="w-3.5 h-3.5" />,
  2:  <Volume2  className="w-3.5 h-3.5" />,
  4:  <FolderOpen className="w-3.5 h-3.5 text-yellow-500/70" />,
  5:  <Megaphone className="w-3.5 h-3.5 text-blue-400/80" />,
  13: <Volume2   className="w-3.5 h-3.5 text-indigo-400" />,
  15: <Hash      className="w-3.5 h-3.5 text-yellow-400" />,
};

const CHANNEL_COLORS: Record<number, string> = {
  0: "text-white/50", 2: "text-emerald-400/70", 4: "text-yellow-400/70",
  5: "text-blue-400/70", 13: "text-indigo-400", 15: "text-yellow-400",
};

function ChannelRow({ channel }: { channel: { id: string; name: string; type: number } }) {
  const t = Number(channel.type);
  const icon = CHANNEL_TYPE_ICONS[t] ?? <Hash className="w-3.5 h-3.5" />;
  const col  = CHANNEL_COLORS[t] ?? "text-white/50";
  return (
    <div className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.04] group transition-all">
      <div className={`flex items-center gap-2.5 text-sm min-w-0 ${col}`}>
        <span className="flex-shrink-0">{icon}</span>
        <span className="truncate text-white/70 group-hover:text-white/90 transition-colors text-xs font-medium">{channel.name}</span>
      </div>
      <span className="text-[9px] text-white/20 font-mono ml-2 flex-shrink-0">{channel.id.slice(-4)}</span>
    </div>
  );
}

const statConfig = [
  { key: "totalWarnings",  label: "Warnings",  icon: AlertTriangle, color: "amber",  glow: "rgba(245,158,11,0.3)" },
  { key: "totalBans",      label: "Bans",      icon: Ban,           color: "red",    glow: "rgba(239,68,68,0.3)" },
  { key: "totalKicks",     label: "Kicks",     icon: Users,         color: "orange", glow: "rgba(249,115,22,0.3)" },
  { key: "totalTimeouts",  label: "Timeouts",  icon: Clock,         color: "blue",   glow: "rgba(59,130,246,0.3)" },
  { key: "totalMutes",     label: "Mutes",     icon: Shield,        color: "violet", glow: "rgba(139,92,246,0.3)" },
  { key: "totalPrisons",   label: "Prisons",   icon: Zap,           color: "pink",   glow: "rgba(236,72,153,0.3)" },
] as const;

const colorMap: Record<string, string> = {
  amber:  "text-amber-400  bg-amber-500/10  border-amber-500/20",
  red:    "text-red-400    bg-red-500/10    border-red-500/20",
  orange: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  blue:   "text-blue-400   bg-blue-500/10   border-blue-500/20",
  violet: "text-violet-400 bg-violet-500/10 border-violet-500/20",
  pink:   "text-pink-400   bg-pink-500/10   border-pink-500/20",
};

function StatCard({ cfg, value, index }: { cfg: typeof statConfig[number]; value: number; index: number }) {
  const Icon = cfg.icon;
  const cls  = colorMap[cfg.color];
  return (
    <div
      className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 group animate-fade-in-up ${cls}`}
      style={{ animationDelay: `${index * 60}ms`, boxShadow: `0 0 0 0 ${cfg.glow}` }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 30px ${cfg.glow}`; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 0 0 0 transparent"; }}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${cls}`}>
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-2xl font-black text-white">{(value ?? 0).toLocaleString()}</span>
      <span className="text-[11px] font-medium opacity-70">{cfg.label}</span>
    </div>
  );
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`rounded-xl bg-white/[0.04] border border-white/[0.04] shimmer ${className}`} />;
}

export default function GuildDashboard({ guildId }: { guildId: string }) {
  const { data: guild, isLoading } = useGuildQuery<GuildInfo>(guildId, "");
  const { data: stats } = useGuildQuery<GuildStats>(guildId, "stats");

  if (isLoading) {
    return (
      <div className="p-6 space-y-5">
        <SkeletonBlock className="h-52 w-full" />
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonBlock key={i} className="h-24" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <SkeletonBlock className="h-80" />
          <SkeletonBlock className="h-80" />
        </div>
      </div>
    );
  }

  if (!guild) return null;

  const textChannels  = guild.channels.filter(c => [0,5].includes(Number(c.type)));
  const voiceChannels = guild.channels.filter(c => [2,13].includes(Number(c.type)));
  const categories    = guild.channels.filter(c => Number(c.type) === 4);

  const bannerUrl = guild.banner
    ? `https://cdn.discordapp.com/banners/${guild.id}/${guild.banner}.png?size=1024`
    : null;
  const iconUrl = guild.icon
    ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=256`
    : null;

  return (
    <div className="p-6 space-y-6 page-enter">

      {/* ── Hero Banner ── */}
      <div className="relative rounded-2xl overflow-hidden border border-white/[0.06] shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
        {/* Background */}
        <div className="relative h-52">
          {bannerUrl ? (
            <img src={bannerUrl} alt="Banner" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-violet-900/60 via-indigo-900/40 to-background animate-gradient" />
          )}
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
          {/* Decorative glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/15 rounded-full blur-3xl" />
        </div>

        {/* Info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end gap-5">
          {/* Icon */}
          <div className="relative flex-shrink-0">
            {iconUrl ? (
              <img
                src={iconUrl} alt="Icon"
                className="w-20 h-20 rounded-2xl border-2 border-white/[0.12] shadow-[0_0_30px_rgba(0,0,0,0.6)] ring-4 ring-background"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-800 border-2 border-white/10 flex items-center justify-center text-3xl font-black text-white ring-4 ring-background">
                {guild.name.charAt(0)}
              </div>
            )}
            <div className={`absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md border text-[9px] font-bold backdrop-blur-sm ${guild._botInfo ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-400" : "bg-white/[0.06] border-white/[0.1] text-white/30"}`}>
              {guild._botInfo ? "Online" : "Offline"}
            </div>
          </div>

          {/* Name & info */}
          <div className="flex-1 min-w-0 mb-1">
            <h1 className="text-2xl font-black text-white tracking-tight truncate">{guild.name}</h1>
            <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-1.5">
              <span className="flex items-center gap-1.5 text-xs text-white/50">
                <Users className="w-3.5 h-3.5 text-violet-400" />
                <span className="text-white/80 font-semibold">{guild.memberCount.toLocaleString()}</span> members
              </span>
              <span className="w-px h-3 bg-white/10" />
              <span className="flex items-center gap-1.5 text-xs text-white/50">
                <Hash className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-white/80 font-semibold">{guild.channels.length}</span> channels
              </span>
              <span className="w-px h-3 bg-white/10" />
              <span className="flex items-center gap-1.5 text-xs text-white/50">
                <ShieldAlert className="w-3.5 h-3.5 text-pink-400" />
                <span className="text-white/80 font-semibold">{guild.roles.length}</span> roles
              </span>
              <span className="w-px h-3 bg-white/10" />
              <span className="font-mono text-[10px] text-white/25 bg-white/[0.04] px-2 py-0.5 rounded-md border border-white/[0.06]">
                {guild.id}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Moderation Stats ── */}
      {stats && (
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {statConfig.map((cfg, i) => (
            <StatCard key={cfg.key} cfg={cfg} value={stats[cfg.key]} index={i} />
          ))}
        </div>
      )}

      {/* ── Channels & Roles ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* Channels */}
        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] overflow-hidden animate-fade-in-up delay-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.05]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/20 flex items-center justify-center">
                <Hash className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <span className="font-bold text-sm text-white/90">Channels</span>
              <span className="text-xs text-white/30 bg-white/[0.04] px-2 py-0.5 rounded-full border border-white/[0.05]">
                {guild.channels.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="badge-cyan text-[10px] px-2 py-0.5 rounded-full">{textChannels.length} text</span>
              <span className="badge-emerald text-[10px] px-2 py-0.5 rounded-full">{voiceChannels.length} voice</span>
              <span className="badge-amber text-[10px] px-2 py-0.5 rounded-full">{categories.length} categories</span>
            </div>
          </div>
          <div className="p-3 max-h-80 overflow-y-auto custom-scrollbar space-y-0.5">
            {guild.channels
              .slice()
              .sort((a, b) => Number(a.type) - Number(b.type))
              .map(ch => <ChannelRow key={ch.id} channel={ch} />)}
          </div>
        </div>

        {/* Roles */}
        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] overflow-hidden animate-fade-in-up delay-300">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/[0.05]">
            <div className="w-7 h-7 rounded-lg bg-pink-500/15 border border-pink-500/20 flex items-center justify-center">
              <ShieldAlert className="w-3.5 h-3.5 text-pink-400" />
            </div>
            <span className="font-bold text-sm text-white/90">Roles</span>
            <span className="text-xs text-white/30 bg-white/[0.04] px-2 py-0.5 rounded-full border border-white/[0.05]">
              {guild.roles.length}
            </span>
          </div>
          <div className="p-3 max-h-80 overflow-y-auto custom-scrollbar space-y-0.5">
            {guild.roles
              .slice()
              .sort((a, b) => (b.color ?? 0) - (a.color ?? 0))
              .map(role => {
                const hex = role.color ? `#${role.color.toString(16).padStart(6, "0")}` : null;
                return (
                  <div key={role.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.04] group transition-all">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0 border border-white/10"
                        style={{ backgroundColor: hex ?? "rgba(255,255,255,0.15)" }}
                      />
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ color: hex ?? "rgba(255,255,255,0.6)" }}
                      >
                        {role.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {role.color !== 0 && (
                        <span className="text-[9px] text-white/20 font-mono">{hex}</span>
                      )}
                      <Star className="w-3 h-3 text-white/10 group-hover:text-yellow-400/40 transition-colors" />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
