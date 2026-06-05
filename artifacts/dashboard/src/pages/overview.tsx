import { Link, useLocation } from "wouter";
import { useGetBotInfo, getGetBotInfoQueryKey, useGetBotStats, getGetBotStatsQueryKey, useGetGuilds, getGetGuildsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Server, Activity, Terminal, Cpu, Zap, Clock, Hash, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

function StatCard({ label, value, icon, color, sub }: { label: string; value: string | number; icon: React.ReactNode; color: string; sub?: string }) {
  return (
    <div className={`glass-card stat-card rounded-xl p-4 border-border/40 relative overflow-hidden`}>
      <div className={`absolute inset-0 opacity-5 ${color}`} style={{ background: `radial-gradient(ellipse at top right, currentColor, transparent 70%)` }} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground mb-1">{label}</p>
          <div className="text-2xl font-bold text-foreground">{value}</div>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color} bg-opacity-15`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function Overview() {
  const { data: botInfo, isLoading: loadingBot } = useGetBotInfo({ query: { queryKey: getGetBotInfoQueryKey() } });
  const { data: botStats, isLoading: loadingStats } = useGetBotStats({ query: { queryKey: getGetBotStatsQueryKey() } });
  const { data: guilds, isLoading: loadingGuilds } = useGetGuilds({ query: { queryKey: getGetGuildsQueryKey() } });
  const [, setLocation] = useLocation();

  if (loadingBot || loadingStats || loadingGuilds) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const mem = botStats?.memory;
  const memLabel: string = mem?.label ?? "—";
  const memPercent: number = mem ? Math.round((mem.heapUsedMB / Math.max(mem.heapTotalMB, 1)) * 100) : 0;
  const uptimeH = Math.floor((botInfo?.uptime || 0) / 3600000);
  const uptimeM = Math.floor(((botInfo?.uptime || 0) % 3600000) / 60000);

  return (
    <div className="p-6 space-y-6 page-enter">
      {/* Hero / Bot card */}
      <div className="glass-card gradient-border rounded-2xl p-5 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-gradient-to-br from-indigo-500 via-purple-500 to-transparent" />
        <div className="relative flex items-center gap-5">
          <div className="relative flex-shrink-0">
            {botInfo?.avatar ? (
              <img
                src={`https://cdn.discordapp.com/avatars/${botInfo.id}/${botInfo.avatar}.png?size=128`}
                alt="Bot Avatar"
                className="w-20 h-20 rounded-2xl border-2 border-indigo-500/30 shadow-lg"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-500/20 border-2 border-indigo-500/30 flex items-center justify-center">
                <Terminal className="w-9 h-9 text-indigo-400" />
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-2 border-background rounded-full flex items-center justify-center">
              <span className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse" />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  {botInfo?.username ?? "Bot"}
                  {botInfo?.discriminator && botInfo.discriminator !== "0" && (
                    <span className="text-muted-foreground text-lg">#{botInfo.discriminator}</span>
                  )}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-1.5">
                  <Badge className="bg-green-500/15 text-green-400 border-green-500/20 text-xs gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                    {(botInfo?.status ?? "ONLINE").toUpperCase()}
                  </Badge>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Zap className="w-3 h-3" /> {botInfo?.ping ?? 0}ms
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {uptimeH}h {uptimeM}m
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="السيرفرات"
          value={botStats?.guildCount?.toLocaleString() ?? "—"}
          icon={<Server className="w-4 h-4 text-indigo-400" />}
          color="text-indigo-400 bg-indigo-500"
          sub="خادم نشط"
        />
        <StatCard
          label="المستخدمون"
          value={botStats?.userCount?.toLocaleString() ?? "—"}
          icon={<Users className="w-4 h-4 text-purple-400" />}
          color="text-purple-400 bg-purple-500"
          sub="عضو كلي"
        />
        <StatCard
          label="الأوامر المنفذة"
          value={botStats?.commandsExecuted?.toLocaleString() ?? "0"}
          icon={<Terminal className="w-4 h-4 text-green-400" />}
          color="text-green-400 bg-green-500"
          sub="منذ بدء التشغيل"
        />
        <StatCard
          label="استخدام الذاكرة"
          value={memLabel}
          icon={<Cpu className={`w-4 h-4 ${memPercent > 80 ? "text-red-400" : memPercent > 60 ? "text-yellow-400" : "text-blue-400"}`} />}
          color={`${memPercent > 80 ? "text-red-400 bg-red-500" : memPercent > 60 ? "text-yellow-400 bg-yellow-500" : "text-blue-400 bg-blue-500"}`}
          sub={mem ? `${memPercent}% من الكومة` : undefined}
        />
      </div>

      {/* Memory bar */}
      {mem && (
        <div className="glass-card rounded-xl p-4 border-border/40">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground">استخدام الذاكرة</span>
            <span className="text-xs font-mono">{mem.heapUsedMB}MB / {mem.heapTotalMB}MB</span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                memPercent > 80 ? "bg-gradient-to-r from-red-600 to-red-400" :
                memPercent > 60 ? "bg-gradient-to-r from-yellow-600 to-yellow-400" :
                "bg-gradient-to-r from-indigo-600 to-indigo-400"
              }`}
              style={{ width: `${memPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Servers grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-400" />
            السيرفرات النشطة
          </h2>
          <Badge variant="secondary" className="text-xs">{guilds?.length ?? 0} سيرفر</Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {guilds?.map((guild, i) => (
            <div
              key={guild.id}
              className="glass-card stat-card rounded-xl p-3.5 border-border/40 cursor-pointer group"
              onClick={() => setLocation(`/guild/${guild.id}`)}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-center gap-3">
                {guild.icon ? (
                  <img
                    src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=64`}
                    alt={guild.name}
                    className="w-11 h-11 rounded-xl flex-shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 flex-shrink-0">
                    {guild.name.charAt(0)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground truncate text-sm">{guild.name}</h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Users className="w-3 h-3" />
                    {guild.memberCount.toLocaleString()} عضو
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
              </div>
            </div>
          ))}
          {!guilds?.length && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <Server className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-sm">البوت غير موجود في أي سيرفر</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
