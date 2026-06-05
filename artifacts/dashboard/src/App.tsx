import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useEffect, useState, useCallback, useRef } from "react";
import { useGetGuilds, getGetGuildsQueryKey } from "@workspace/api-client-react";
import {
  LayoutDashboard, Settings, AlertTriangle, Ban, Shield, MessageSquare,
  Crown, Menu, X, ChevronDown, ChevronRight, ShieldAlert,
  PartyPopper, Hash, SmilePlus, Image, Palette, Ticket, Zap,
  Camera, FileText, Smile, ListChecks, Bot, ShoppingBag, LogOut,
  Server, Wrench, Plus, Check, Loader2, ChevronUp, UserCircle2
} from "lucide-react";

// Pages
import Login from "./pages/login";
import GuildDashboard from "./pages/guild/dashboard";
import GuildSettings from "./pages/guild/settings";
import ModLogs from "./pages/guild/mod-logs";
import Bans from "./pages/guild/bans";
import Warnings from "./pages/guild/warnings";
import SendMessage from "./pages/guild/send-message";
import SubscriptionPage from "./pages/subscription";
import ProtectionPage from "./pages/guild/protection";
import WelcomePage from "./pages/guild/welcome";
import RolesConfigPage from "./pages/guild/roles-config";
import ChannelsConfigPage from "./pages/guild/channels-config";
import AutoReactPage from "./pages/guild/auto-react";
import AutoImagesPage from "./pages/guild/auto-images";
import ImageOnlyPage from "./pages/guild/image-only";
import ColorsPage from "./pages/guild/colors";
import TicketsPage from "./pages/guild/tickets";
import ShortcutsPage from "./pages/guild/shortcuts";
import OwnersPage from "./pages/guild/owners";
import ReactRolesPage from "./pages/guild/react-roles";
import CommandsPage from "./pages/guild/commands";
import BotSettingsPage from "./pages/guild/bot-settings";

if (typeof document !== "undefined") {
  document.documentElement.classList.add("dark");
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30000 } },
});

interface CurrentUser {
  userId: string; username: string; discriminator: string;
  avatar: string | null; authenticated: boolean;
}

function useAuth() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      const data: CurrentUser = await res.json();
      setUser(data.authenticated ? data : null);
    } catch { setUser(null); } finally { setLoading(false); }
  }, []);

  useEffect(() => { checkAuth(); }, [checkAuth]);
  return { user, loading, refetch: checkAuth };
}

function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-[0_0_30px_rgba(139,92,246,0.5)] animate-bounce-in">
            <ShoppingBag className="w-7 h-7 text-white" />
          </div>
          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 opacity-20 blur-lg animate-glow-pulse" />
        </div>
        <div className="flex items-center gap-1.5">
          {[0,1,2].map(i => (
            <div key={i} className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ component: Component, user, loading, ...rest }: any) {
  const [, setLocation] = useLocation();
  useEffect(() => { if (!loading && !user?.authenticated) setLocation("/"); }, [user, loading, setLocation]);
  if (loading) return <LoadingScreen />;
  if (!user?.authenticated) return null;
  return <Component {...rest} />;
}

interface NavSection { section: string; items: NavItem[] }
interface NavItem { path: string; label: string; icon: React.ReactNode; color?: string }

function guildNavSections(guildId: string): NavSection[] {
  const p = (sub: string) => `/guild/${guildId}${sub}`;
  return [
    {
      section: "General",
      items: [
        { path: p(""), label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" />, color: "violet" },
        { path: p("/settings"), label: "Settings", icon: <Settings className="w-4 h-4" />, color: "slate" },
        { path: p("/bot-settings"), label: "Bot Settings", icon: <Wrench className="w-4 h-4" />, color: "cyan" },
      ],
    },
    {
      section: "Protection",
      items: [
        { path: p("/protection"), label: "Protection & Filter", icon: <Shield className="w-4 h-4" />, color: "emerald" },
      ],
    },
    {
      section: "Members",
      items: [
        { path: p("/welcome"), label: "Welcome Messages", icon: <PartyPopper className="w-4 h-4" />, color: "amber" },
        { path: p("/roles-config"), label: "Role Settings", icon: <ShieldAlert className="w-4 h-4" />, color: "blue" },
        { path: p("/channels-config"), label: "Channel Settings", icon: <Hash className="w-4 h-4" />, color: "cyan" },
        { path: p("/owners"), label: "Bot Owners", icon: <Crown className="w-4 h-4" />, color: "yellow" },
      ],
    },
    {
      section: "Auto Actions",
      items: [
        { path: p("/auto-react"), label: "Auto-Reactions", icon: <SmilePlus className="w-4 h-4" />, color: "pink" },
        { path: p("/auto-images"), label: "Auto Images", icon: <Image className="w-4 h-4" />, color: "purple" },
        { path: p("/image-only"), label: "Image-Only Channels", icon: <Camera className="w-4 h-4" />, color: "indigo" },
      ],
    },
    {
      section: "Systems",
      items: [
        { path: p("/colors"), label: "Color System", icon: <Palette className="w-4 h-4" />, color: "pink" },
        { path: p("/tickets"), label: "Tickets System", icon: <Ticket className="w-4 h-4" />, color: "orange" },
        { path: p("/react-roles"), label: "React-to-Role", icon: <Smile className="w-4 h-4" />, color: "yellow" },
        { path: p("/shortcuts"), label: "Shortcuts", icon: <Zap className="w-4 h-4" />, color: "amber" },
        { path: p("/commands"), label: "Commands", icon: <ListChecks className="w-4 h-4" />, color: "slate" },
      ],
    },
    {
      section: "Moderation",
      items: [
        { path: p("/warnings"), label: "Warnings", icon: <AlertTriangle className="w-4 h-4" />, color: "yellow" },
        { path: p("/bans"), label: "Bans", icon: <Ban className="w-4 h-4" />, color: "red" },
        { path: p("/mod-logs"), label: "Mod Logs", icon: <FileText className="w-4 h-4" />, color: "slate" },
        { path: p("/send-message"), label: "Send Message", icon: <MessageSquare className="w-4 h-4" />, color: "violet" },
      ],
    },
  ];
}

function getAvatarUrl(userId: string, avatar: string | null): string {
  if (!avatar) return `https://cdn.discordapp.com/embed/avatars/${parseInt(userId) % 5}.png`;
  return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=64`;
}

function getCsrf(): string {
  return document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/)?.[1] ?? "";
}

// ── User Profile Dropdown ─────────────────────────────────────────────────────
function UserProfileDropdown({ user, onLogout }: { user: CurrentUser; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [switching, setSwitching] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/auth/accounts", { credentials: "include" })
      .then(r => r.json())
      .then(d => setAccounts(d.accounts ?? []))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleSwitch = async (userId: string) => {
    if (userId === user.userId) { setOpen(false); return; }
    setSwitching(userId);
    try {
      const res = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": getCsrf() },
        credentials: "include",
        body: JSON.stringify({ userId }),
      });
      if (res.ok) window.location.href = "/overview";
    } finally { setSwitching(null); }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": getCsrf() },
        credentials: "include",
      });
      onLogout();
      window.location.href = "/";
    } finally { setLoggingOut(false); }
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-white/[0.04] transition-all group"
      >
        <div className="relative flex-shrink-0">
          <img src={getAvatarUrl(user.userId, user.avatar)} alt={user.username} className="w-8 h-8 rounded-full ring-1 ring-white/10" />
          <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-sidebar" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-white/90 truncate">{user.username}</p>
          <p className="text-[10px] text-white/35">Online</p>
        </div>
        <ChevronUp className={`w-3.5 h-3.5 text-white/30 transition-transform ${open ? "rotate-180" : "rotate-0"}`} />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#0d0d14] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden z-50 animate-fade-in-down">
          {/* Accounts */}
          <div className="p-2 border-b border-white/[0.05]">
            <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest px-2 py-1">Accounts</p>
            <div className="space-y-0.5 max-h-36 overflow-y-auto custom-scrollbar">
              {accounts.map(acc => (
                <button
                  key={acc.userId}
                  onClick={() => handleSwitch(acc.userId)}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-white/[0.05] transition-all text-left"
                >
                  <img src={getAvatarUrl(acc.userId, acc.avatar)} alt="" className="w-6 h-6 rounded-full flex-shrink-0" />
                  <span className="text-xs text-white/70 flex-1 truncate">{acc.username}</span>
                  {switching === acc.userId
                    ? <Loader2 className="w-3 h-3 text-violet-400 animate-spin" />
                    : acc.isActive
                    ? <Check className="w-3 h-3 text-emerald-400" />
                    : null
                  }
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="p-2 space-y-0.5">
            <button
              onClick={() => { window.location.href = "/api/auth/add-account"; }}
              className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-white/[0.05] text-xs text-white/50 hover:text-white/80 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Account
            </button>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-red-500/10 text-xs text-white/50 hover:text-red-400 transition-all"
            >
              {loggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface SubSummary {
  id: string; type: string; active: boolean; expired: boolean;
  daysLeft: number; botStatus: { connected: boolean; guilds: number; username?: string };
}
interface SubGuild { id: string; name: string; icon: string | null; memberCount: number; }

const SUB_TYPE_LABELS: Record<string, { icon: string; label: string }> = {
  system:  { icon: "🤖", label: "System"  },
  levels:  { icon: "📊", label: "Levels"  },
  games:   { icon: "🎮", label: "Games"   },
  music:   { icon: "🎵", label: "Music"   },
  economy: { icon: "💰", label: "Economy" },
};

function AppLayout({ children, user, onLogout }: { children: React.ReactNode; user: CurrentUser | null; onLogout: () => void }) {
  const [location, setLocation] = useLocation();
  const { data: guilds } = useGetGuilds({ query: { queryKey: getGetGuildsQueryKey() } });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGuild, setExpandedGuild] = useState<string | null>(null);

  // ── Subscription-aware sidebar state ──
  const [subs, setSubs] = useState<SubSummary[]>([]);
  const [subGuildsMap, setSubGuildsMap] = useState<Map<string, SubGuild[]>>(new Map());
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [loadingSubId, setLoadingSubId] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.authenticated) return;
    fetch("/api/subscriptions/me", { credentials: "include" })
      .then(r => r.json())
      .then(d => setSubs(d.subscriptions ?? []))
      .catch(() => {});
  }, [user]);

  const toggleSubExpand = useCallback(async (subId: string) => {
    if (expandedSubId === subId) { setExpandedSubId(null); return; }
    setExpandedSubId(subId);
    if (!subGuildsMap.has(subId)) {
      setLoadingSubId(subId);
      try {
        const data = await fetch(`/api/subscriptions/${subId}/guilds`, { credentials: "include" }).then(r => r.json());
        setSubGuildsMap(prev => new Map(prev).set(subId, data.guilds ?? []));
      } catch {}
      setLoadingSubId(null);
    }
  }, [expandedSubId, subGuildsMap]);

  const match = location.match(/\/guild\/([^/]+)/);
  const currentGuildId = match ? match[1] : null;

  useEffect(() => {
    if (!currentGuildId) return;
    setExpandedGuild(currentGuildId);
    // Auto-expand the subscription that owns the current guild
    for (const [subId, guildList] of subGuildsMap.entries()) {
      if (guildList.some(g => g.id === currentGuildId)) {
        setExpandedSubId(subId);
        break;
      }
    }
  }, [currentGuildId]);

  const navigate = (path: string) => { setLocation(path); setSidebarOpen(false); };

  const isSubPage = (guildId: string) => location.startsWith(`/guild/${guildId}/`);

  const SidebarContent = () => (
    <div className="flex flex-col h-full">

      {/* ─── Logo ─── */}
      <div className="px-4 py-5 flex-shrink-0 border-b border-white/[0.04]">
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-[0_0_18px_rgba(139,92,246,0.55)]">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-sidebar shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-black text-[15px] text-white tracking-tight leading-none">Soon Store</h2>
            <p className="text-[11px] text-violet-400/80 mt-0.5 font-medium">Control Panel</p>
          </div>
          <button
            className="md:hidden ml-auto text-white/40 hover:text-white/80 transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ─── Nav ─── */}
      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5 custom-scrollbar">

        {/* Subscriptions */}
        <button
          onClick={() => navigate("/subscriptions")}
          className={`group w-full flex items-center gap-3 px-3 py-3 rounded-xl text-[13px] font-medium transition-all duration-200 ${
            location === "/subscriptions" || location === "/overview"
              ? "nav-pill-active"
              : "text-white/55 hover:text-white/90 hover:bg-white/[0.05]"
          }`}
        >
          <Crown className={`w-4 h-4 flex-shrink-0 transition-colors ${
            location === "/subscriptions" || location === "/overview"
              ? "text-violet-400"
              : "text-white/35 group-hover:text-violet-400"
          }`} />
          <span>My Subscriptions</span>
          {(location === "/subscriptions" || location === "/overview") && (
            <span className="ml-auto flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            </span>
          )}
        </button>

        {/* ── Servers header — clickable → /subscriptions ── */}
        <div className="pt-4 pb-1 px-1">
          <button
            onClick={() => navigate("/subscriptions")}
            className={`group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all duration-200 ${
              location === "/subscriptions" || location === "/overview"
                ? "bg-white/[0.05] text-white/80"
                : "text-white/30 hover:text-white/70 hover:bg-white/[0.03]"
            }`}
          >
            <Server className="w-3.5 h-3.5 flex-shrink-0" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] flex-1 text-left">Servers</p>
            <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>

        {/* ── Subscription list ── */}
        {subs.length === 0 && (
          <div className="text-center py-8">
            <Server className="w-7 h-7 mx-auto mb-2.5 text-white/10" />
            <p className="text-[12px] text-white/25">No subscriptions found</p>
            <p className="text-[11px] text-white/15 mt-1">Contact admin to get a subscription</p>
          </div>
        )}

        {subs.map((sub, si) => {
          const typeConf = SUB_TYPE_LABELS[sub.type.toLowerCase()] ?? { icon: "🤖", label: sub.type };
          const isSubExpanded = expandedSubId === sub.id;
          const subGuilds = subGuildsMap.get(sub.id) ?? [];
          const isSubLoading = loadingSubId === sub.id;

          return (
            <div key={sub.id} className="animate-fade-in-up" style={{ animationDelay: `${si * 50}ms` }}>

              {/* Subscription row */}
              <button
                onClick={() => toggleSubExpand(sub.id)}
                className={`group w-full flex items-center gap-3 px-3 py-3 rounded-xl text-[13px] transition-all duration-200 ${
                  isSubExpanded
                    ? "bg-white/[0.06] text-white border border-white/[0.07]"
                    : "text-white/55 hover:text-white/90 hover:bg-white/[0.05]"
                }`}
              >
                {/* Icon */}
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0 transition-all ${
                  isSubExpanded
                    ? "bg-violet-500/20 border border-violet-500/30 shadow-[0_0_10px_rgba(139,92,246,0.2)]"
                    : "bg-white/[0.05] border border-white/[0.07] group-hover:bg-violet-500/15"
                }`}>
                  {typeConf.icon}
                </div>

                {/* Name + status */}
                <div className="flex-1 min-w-0 text-left">
                  <p className="font-semibold truncate leading-none">{typeConf.label} Bot</p>
                  <p className={`text-[10px] mt-0.5 truncate ${
                    sub.botStatus.connected ? "text-emerald-400/70" : "text-red-400/50"
                  }`}>
                    {sub.botStatus.connected
                      ? `${sub.botStatus.username ?? "Online"} • ${sub.botStatus.guilds} server${sub.botStatus.guilds !== 1 ? "s" : ""}`
                      : sub.expired ? "Subscription expired" : "Bot offline"
                    }
                  </p>
                </div>

                {/* Status dot + chevron */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    sub.botStatus.connected ? "bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.7)]"
                    : sub.expired ? "bg-red-400/50" : "bg-white/20"
                  }`} />
                  {isSubLoading
                    ? <Loader2 className="w-3.5 h-3.5 text-violet-400 animate-spin" />
                    : <ChevronDown className={`w-3.5 h-3.5 text-white/25 transition-transform duration-200 ${isSubExpanded ? "rotate-180" : ""}`} />
                  }
                </div>
              </button>

              {/* ── Guilds under this subscription ── */}
              {isSubExpanded && !isSubLoading && (
                <div className="ml-4 mt-0.5 mb-1 pl-3 border-l border-white/[0.06] animate-fade-in-up space-y-0.5">
                  {subGuilds.length === 0 ? (
                    <div className="py-3 px-2 text-center">
                      <p className="text-[11px] text-white/25">No servers — add the bot to a server first</p>
                    </div>
                  ) : subGuilds.map((guild) => {
                    const isActive = currentGuildId === guild.id;
                    const isExpanded = expandedGuild === guild.id;
                    const navSections = guildNavSections(guild.id);

                    return (
                      <div key={guild.id}>
                        {/* Guild row */}
                        <button
                          onClick={() => {
                            if (isExpanded && isActive) setExpandedGuild(null);
                            else { setExpandedGuild(guild.id); navigate(`/guild/${guild.id}`); }
                          }}
                          className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all duration-200 ${
                            isActive
                              ? "bg-white/[0.07] text-white font-semibold border border-white/[0.08]"
                              : "text-white/55 hover:text-white/90 hover:bg-white/[0.05]"
                          }`}
                        >
                          <div className="relative flex-shrink-0">
                            {guild.icon ? (
                              <img
                                src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=64`}
                                alt=""
                                className={`w-7 h-7 rounded-lg transition-all ${isActive ? "ring-2 ring-violet-500/60 shadow-[0_0_8px_rgba(139,92,246,0.4)]" : "opacity-70 group-hover:opacity-100"}`}
                              />
                            ) : (
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black transition-all ${
                                isActive
                                  ? "bg-gradient-to-br from-violet-600 to-indigo-700 text-white ring-2 ring-violet-500/50"
                                  : "bg-white/[0.07] text-white/50 group-hover:bg-white/[0.12] group-hover:text-white/90"
                              }`}>
                                {guild.name.charAt(0)}
                              </div>
                            )}
                            {isActive && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full border border-sidebar shadow-[0_0_4px_rgba(52,211,153,0.7)]" />
                            )}
                          </div>
                          <span className="truncate flex-1">{guild.name}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-white/25 flex-shrink-0 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                        </button>

                        {/* Guild sub-nav */}
                        {isExpanded && (
                          <div className="ml-4 mt-0.5 mb-1 pl-3 border-l border-white/[0.05] animate-fade-in-up">
                            {navSections.map(section => (
                              <div key={section.section} className="mb-1">
                                <div className="text-[10px] font-bold text-white/20 uppercase tracking-[0.18em] px-2 py-2">
                                  {section.section}
                                </div>
                                {section.items.map(item => {
                                  const isItemActive = location === item.path;
                                  return (
                                    <button
                                      key={item.path}
                                      onClick={() => navigate(item.path)}
                                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] transition-all duration-150 ${
                                        isItemActive
                                          ? "bg-violet-500/15 text-violet-300 font-semibold border border-violet-500/20"
                                          : "text-white/50 hover:text-white/85 hover:bg-white/[0.05]"
                                      }`}
                                    >
                                      <span className={`flex-shrink-0 ${isItemActive ? "text-violet-400" : "text-white/35"}`}>{item.icon}</span>
                                      <span>{item.label}</span>
                                      {isItemActive && <span className="ml-auto w-1 h-1 rounded-full bg-violet-400 flex-shrink-0" />}
                                    </button>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ─── User Profile ─── */}
      <div className="p-3 border-t border-white/[0.04] flex-shrink-0">
        {user ? (
          <UserProfileDropdown user={user} onLogout={onLogout} />
        ) : null}
      </div>
    </div>
  );

  // ─── Topbar for guild pages ───
  const guildsArray = Array.isArray(guilds) ? guilds : [];
  const currentGuild = guildsArray.find(g => g.id === currentGuildId);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-30 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ─── Sidebar ─── */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-40 w-64 bg-sidebar flex flex-col
        border-r border-white/[0.035] shadow-[4px_0_30px_rgba(0,0,0,0.5)]
        transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <SidebarContent />
      </aside>

      {/* ─── Main ─── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Topbar */}
        <header className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.04] bg-background/80 backdrop-blur-xl flex-shrink-0 z-10">
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden text-white/40 hover:text-white/80 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Guild breadcrumb */}
          {currentGuild ? (
            <div className="flex items-center gap-2 animate-fade-in">
              {currentGuild.icon ? (
                <img
                  src={`https://cdn.discordapp.com/icons/${currentGuild.id}/${currentGuild.icon}.png?size=64`}
                  alt=""
                  className="w-7 h-7 rounded-lg"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center text-[11px] font-black text-white">
                  {currentGuild.name.charAt(0)}
                </div>
              )}
              <span className="font-semibold text-sm text-white/90">{currentGuild.name}</span>
              {isSubPage(currentGuild.id) && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-white/20" />
                  <span className="text-xs text-white/40">
                    {guildNavSections(currentGuild.id)
                      .flatMap(s => s.items)
                      .find(i => i.path === location)?.label ?? ""}
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-[0_0_12px_rgba(139,92,246,0.4)] md:hidden">
                <ShoppingBag className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-sm font-bold text-white/80 md:hidden">Soon Store</span>
            </div>
          )}

          {/* Right side */}
          <div className="mr-auto flex items-center gap-3">
            {user && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.05]">
                <img src={getAvatarUrl(user.userId, user.avatar)} alt={user.username} className="w-5 h-5 rounded-full" />
                <span className="text-xs text-white/70 font-medium">{user.username}</span>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="max-w-5xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

function wrap(Component: React.ComponentType<{ guildId: string }>, params: { guildId: string }, user: CurrentUser | null, loading: boolean) {
  return (
    <ProtectedRoute
      component={() => <Component guildId={params.guildId} />}
      user={user} loading={loading}
    />
  );
}

function Router({ user, loading, onLogout }: { user: CurrentUser | null; loading: boolean; onLogout: () => void }) {
  const L = (children: React.ReactNode) => <AppLayout user={user} onLogout={onLogout}>{children}</AppLayout>;

  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/overview">{L(<ProtectedRoute component={SubscriptionPage} user={user} loading={loading} />)}</Route>
      <Route path="/subscriptions">{L(<ProtectedRoute component={SubscriptionPage} user={user} loading={loading} />)}</Route>

      <Route path="/guild/:guildId">{(p) => L(wrap(GuildDashboard, p, user, loading))}</Route>
      <Route path="/guild/:guildId/settings">{(p) => L(wrap(GuildSettings, p, user, loading))}</Route>
      <Route path="/guild/:guildId/bot-settings">{(p) => L(wrap(BotSettingsPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/protection">{(p) => L(wrap(ProtectionPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/welcome">{(p) => L(wrap(WelcomePage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/roles-config">{(p) => L(wrap(RolesConfigPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/channels-config">{(p) => L(wrap(ChannelsConfigPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/auto-react">{(p) => L(wrap(AutoReactPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/auto-images">{(p) => L(wrap(AutoImagesPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/image-only">{(p) => L(wrap(ImageOnlyPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/colors">{(p) => L(wrap(ColorsPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/tickets">{(p) => L(wrap(TicketsPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/shortcuts">{(p) => L(wrap(ShortcutsPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/commands">{(p) => L(wrap(CommandsPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/owners">{(p) => L(wrap(OwnersPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/react-roles">{(p) => L(wrap(ReactRolesPage, p, user, loading))}</Route>
      <Route path="/guild/:guildId/warnings">{(p) => L(wrap(Warnings, p, user, loading))}</Route>
      <Route path="/guild/:guildId/bans">{(p) => L(wrap(Bans, p, user, loading))}</Route>
      <Route path="/guild/:guildId/mod-logs">{(p) => L(wrap(ModLogs, p, user, loading))}</Route>
      <Route path="/guild/:guildId/send-message">{(p) => L(wrap(SendMessage, p, user, loading))}</Route>

      <Route>{L(<NotFound />)}</Route>
    </Switch>
  );
}

function App() {
  const { user, loading, refetch } = useAuth();
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router user={user} loading={loading} onLogout={refetch} />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
