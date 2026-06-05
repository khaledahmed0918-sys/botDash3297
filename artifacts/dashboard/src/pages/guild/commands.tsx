import { useState, useEffect, useCallback } from "react";
import { useFullGuildData } from "@/lib/guild-api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Terminal, Search, X, Plus, ChevronDown, ChevronUp, Save, RotateCcw, RefreshCw, Filter, ShieldCheck, UserCheck, Hash, Zap } from "lucide-react";
import { RoleSelect } from "@/components/selects";
import { useToast } from "@/hooks/use-toast";

interface CommandMeta {
  name: string;
  category: string;
  desc: string;
}

interface CmdConfig {
  aliases: string[];
  allowedRoles: string[];
  allowedUsers: string[];
  enabled: boolean;
}

interface EditingState extends CmdConfig {
  newAlias: string;
  newRole: string;
  newUser: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  "معلومات":       "bg-purple-500/10 text-purple-400 border-purple-500/30",
  "إشراف":         "bg-red-500/10 text-red-400 border-red-500/30",
  "قنوات":         "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  "رتب":           "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  "ألوان":         "bg-pink-500/10 text-pink-400 border-pink-500/30",
  "دعوات":         "bg-green-500/10 text-green-400 border-green-500/30",
  "نسخ احتياطي":   "bg-indigo-500/10 text-indigo-400 border-indigo-500/30",
  "تذاكر":         "bg-teal-500/10 text-teal-400 border-teal-500/30",
  "إعدادات":       "bg-orange-500/10 text-orange-400 border-orange-500/30",
  "متنوع":         "bg-gray-500/10 text-gray-400 border-gray-500/30",
  "أخرى":          "bg-muted text-muted-foreground border-border",
};

async function apiFetch(url: string, opts?: RequestInit) {
  const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  const csrf = csrfMatch ? decodeURIComponent(csrfMatch[1]!) : "";
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf, ...(opts?.headers ?? {}) },
    ...opts,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? "Request failed");
  return res.json();
}

export default function CommandsPage({ guildId }: { guildId: string }) {
  const { data: guildData, isLoading: guildLoading } = useFullGuildData(guildId);
  const { toast } = useToast();

  const [allCommands, setAllCommands] = useState<CommandMeta[]>([]);
  const [loadingCmds, setLoadingCmds] = useState(true);
  const [cmdConfigs, setCmdConfigs] = useState<Record<string, CmdConfig>>({});
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [expandedCmd, setExpandedCmd] = useState<string | null>(null);
  const [editingMap, setEditingMap] = useState<Record<string, EditingState>>({});
  const [savingCmds, setSavingCmds] = useState<Set<string>>(new Set());
  const [dirtySet, setDirtySet] = useState<Set<string>>(new Set());

  const fetchAll = useCallback(() => {
    setLoadingCmds(true);
    Promise.all([
      apiFetch("/api/bot/commands"),
      apiFetch(`/api/guilds/${guildId}/commands-permissions`),
    ])
      .then(([cmdsData, permsData]: [any, any]) => {
        setAllCommands(cmdsData.commands ?? []);
        setCmdConfigs(permsData.commands ?? {});
        setLoadingCmds(false);
      })
      .catch(() => setLoadingCmds(false));
  }, [guildId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const getConfig = (name: string): CmdConfig =>
    cmdConfigs[name] ?? { aliases: [], allowedRoles: [], allowedUsers: [], enabled: true };

  const getEditing = (name: string): EditingState => {
    if (editingMap[name]) return editingMap[name]!;
    const c = getConfig(name);
    return { ...c, newAlias: "", newRole: "", newUser: "" };
  };

  const setEditing = (name: string, updater: (prev: EditingState) => EditingState) => {
    setEditingMap(prev => ({ ...prev, [name]: updater(getEditing(name)) }));
    setDirtySet(prev => new Set([...prev, name]));
  };

  const cancelEdit = (name: string) => {
    setEditingMap(prev => { const n = { ...prev }; delete n[name]; return n; });
    setDirtySet(prev => { const n = new Set(prev); n.delete(name); return n; });
    setExpandedCmd(null);
  };

  const saveCmd = async (name: string) => {
    const e = getEditing(name);
    setSavingCmds(prev => new Set([...prev, name]));
    try {
      await apiFetch(`/api/guilds/${guildId}/commands-permissions`, {
        method: "PUT",
        body: JSON.stringify({ command: name, aliases: e.aliases, allowedRoles: e.allowedRoles, allowedUsers: e.allowedUsers, enabled: e.enabled }),
      });
      setCmdConfigs(prev => ({ ...prev, [name]: { aliases: e.aliases, allowedRoles: e.allowedRoles, allowedUsers: e.allowedUsers, enabled: e.enabled } }));
      setEditingMap(prev => { const n = { ...prev }; delete n[name]; return n; });
      setDirtySet(prev => { const n = new Set(prev); n.delete(name); return n; });
      toast({ title: "✅ تم الحفظ", description: `تم تحديث إعدادات أمر ${name}` });
    } catch (err: any) {
      toast({ title: "❌ خطأ", description: err.message, variant: "destructive" });
    } finally {
      setSavingCmds(prev => { const n = new Set(prev); n.delete(name); return n; });
    }
  };

  const categories = ["All", ...Array.from(new Set(allCommands.map(c => c.category)))];
  const filtered = allCommands.filter(cmd => {
    const q = search.toLowerCase();
    const matchSearch = !q || cmd.name.toLowerCase().includes(q) || cmd.desc.includes(q) || cmd.category.includes(q);
    const matchCat = categoryFilter === "All" || cmd.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const roles = guildData?._guild?.roles ?? [];

  const enabledCount = allCommands.filter(c => getConfig(c.name).enabled).length;

  if (guildLoading || loadingCmds) {
    return (
      <div className="p-6 space-y-6 page-enter">
        <div className="flex items-center gap-3 animate-fade-in-up">
          <Skeleton className="w-10 h-10 rounded-xl shimmer" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48 shimmer" />
            <Skeleton className="h-4 w-64 shimmer" />
          </div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl shimmer" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 page-enter max-w-6xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-[0_8px_20px_rgba(139,92,246,0.3)] glow-violet">
            <Terminal className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Command Manager</h1>
            <p className="text-white/60 text-sm">
              <span className="text-violet-400 font-bold">{allCommands.length}</span> commands — <span className="text-emerald-400">{enabledCount}</span> enabled, <span className="text-red-400">{allCommands.length - enabledCount}</span> disabled
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          className="rounded-xl border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.05] gap-2 h-10 px-4 transition-all" 
          onClick={fetchAll}
        >
          <RefreshCw className="w-4 h-4 text-violet-400" /> 
          <span className="text-xs font-bold">Refresh List</span>
        </Button>
      </div>

      {/* Controls: Category + Search */}
      <div className="space-y-4 animate-fade-in-up delay-75">
        <div className="flex flex-wrap gap-2 p-1.5 bg-white/[0.02] border border-white/[0.06] rounded-2xl">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                categoryFilter === cat
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/10"
                  : "text-white/40 hover:text-white/80 hover:bg-white/[0.03]"
              }`}
            >
              {cat === "All" && <Filter className="w-3 h-3" />}
              {cat}
              <Badge variant="outline" className={`h-4 px-1 text-[9px] border-white/10 ${categoryFilter === cat ? "text-white/60" : "text-white/20"}`}>
                {cat === "All" ? allCommands.length : allCommands.filter(c => c.category === cat).length}
              </Badge>
            </button>
          ))}
        </div>

        <div className="relative group">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-violet-400 transition-colors" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or description..."
            className="bg-white/[0.03] border-white/[0.08] rounded-2xl text-white/90 h-12 pr-11 focus:border-violet-500/40 transition-all placeholder:text-white/20"
          />
        </div>
      </div>

      {/* Command list */}
      <div className="grid gap-3 animate-fade-in-up delay-150">
        {filtered.map((cmd, index) => {
          const config = getConfig(cmd.name);
          const editing = getEditing(cmd.name);
          const isDirty = dirtySet.has(cmd.name);
          const isExpanded = expandedCmd === cmd.name;
          const isSaving = savingCmds.has(cmd.name);
          const catColor = CATEGORY_COLORS[cmd.category] ?? CATEGORY_COLORS["أخرى"]!;

          return (
            <Card
              key={cmd.name}
              className={`overflow-hidden transition-all duration-300 bg-white/[0.02] border-white/[0.06] rounded-2xl group ${
                !editing.enabled ? "opacity-60 grayscale-[0.5]" : ""
              } ${isDirty ? "border-violet-500/40 ring-1 ring-violet-500/10" : "hover:border-white/20"}`}
              style={{ animationDelay: `${index * 30}ms` }}
            >
              <CardContent className="p-0">
                {/* Header row */}
                <div 
                  className={`flex items-center gap-4 p-4 cursor-pointer transition-colors ${isExpanded ? "bg-white/[0.04]" : "hover:bg-white/[0.01]"}`}
                  onClick={() => setExpandedCmd(isExpanded ? null : cmd.name)}
                >
                  <div onClick={e => e.stopPropagation()} className="flex items-center">
                    <Switch
                      checked={editing.enabled}
                      onCheckedChange={v => setEditing(cmd.name, e => ({ ...e, enabled: v }))}
                      className="data-[state=checked]:bg-emerald-500"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono font-bold text-sm text-white tracking-wider group-hover:text-violet-400 transition-colors">/{cmd.name}</span>
                      <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${catColor}`}>
                        {cmd.category}
                      </span>
                      {isDirty && <Badge className="bg-violet-500 text-white text-[9px] h-4">Unsaved changes</Badge>}
                    </div>
                    <p className="text-xs text-white/40 truncate font-medium">{cmd.desc || "No description for this command"}</p>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0">
                    {config.aliases.length > 0 && (
                      <div className="hidden sm:flex flex-wrap gap-1 max-w-[120px] justify-end">
                        {config.aliases.slice(0, 2).map(alias => (
                          <Badge key={alias} variant="outline" className="text-[9px] border-white/10 text-white/30">{alias}</Badge>
                        ))}
                        {config.aliases.length > 2 && <span className="text-[8px] text-white/20">+{config.aliases.length - 2}</span>}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 ml-2">
                       {config.allowedRoles.length > 0 && (
                        <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20" title="Roles restricted">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                        </div>
                      )}
                      {config.allowedUsers.length > 0 && (
                        <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20" title="Users restricted">
                          <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                        </div>
                      )}
                    </div>
                    <div className={`p-2 rounded-xl transition-all ${isExpanded ? "bg-violet-500/10 text-violet-400 rotate-180" : "text-white/10"}`}>
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* Expanded editing */}
                {isExpanded && (
                  <div className="px-6 pb-6 pt-2 space-y-6 animate-fade-in-down border-t border-white/[0.04] bg-white/[0.01]">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {/* Aliases */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-white/30 uppercase tracking-[0.15em] mb-1">
                          <Zap className="w-3 h-3" />
                          Aliases
                        </div>
                        <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                          {editing.aliases.map(alias => (
                            <Badge
                              key={alias}
                              className="group gap-2 py-1 px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] hover:border-red-500/30 hover:bg-red-500/5 transition-all cursor-pointer"
                              onClick={() => setEditing(cmd.name, e => ({ ...e, aliases: e.aliases.filter(a => a !== alias) }))}
                            >
                              <span className="text-[11px] font-bold text-white/70 group-hover:text-red-400">{alias}</span>
                              <X className="w-3 h-3 text-white/20 group-hover:text-red-400" />
                            </Badge>
                          ))}
                          {!editing.aliases.length && <p className="text-[11px] text-white/20 font-medium italic">No aliases</p>}
                        </div>
                        <div className="flex gap-2">
                          <Input
                            value={editing.newAlias}
                            onChange={e => setEditing(cmd.name, s => ({ ...s, newAlias: e.target.value }))}
                            onKeyDown={e => {
                              if (e.key === "Enter" && editing.newAlias.trim()) {
                                setEditing(cmd.name, s => ({ ...s, aliases: [...s.aliases.filter(a => a !== s.newAlias.trim()), s.newAlias.trim()], newAlias: "" }));
                              }
                            }}
                            placeholder="Enter an alias..."
                            className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-xs focus:border-violet-500/40 shadow-inner"
                          />
                          <Button
                            variant="outline" size="icon" className="h-9 w-9 rounded-xl border-white/10 hover:bg-white/5"
                            onClick={() => {
                              if (editing.newAlias.trim())
                                setEditing(cmd.name, s => ({ ...s, aliases: [...s.aliases.filter(a => a !== s.newAlias.trim()), s.newAlias.trim()], newAlias: "" }));
                            }}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Allowed Roles */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-white/30 uppercase tracking-[0.15em] mb-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Allowed Roles
                        </div>
                        <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                          {editing.allowedRoles.map(roleId => {
                            const role = roles.find(r => r.id === roleId);
                            return (
                              <Badge
                                key={roleId}
                                className="group gap-2 py-1 px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] hover:border-red-500/30 hover:bg-red-500/5 transition-all cursor-pointer"
                                onClick={() => setEditing(cmd.name, e => ({ ...e, allowedRoles: e.allowedRoles.filter(r => r !== roleId) }))}
                              >
                                <span className="text-[11px] font-bold text-white/70 group-hover:text-red-400">@{role?.name ?? roleId}</span>
                                <X className="w-3 h-3 text-white/20 group-hover:text-red-400" />
                              </Badge>
                            );
                          })}
                          {!editing.allowedRoles.length && (
                            <div className="flex items-center gap-1 text-[11px] text-emerald-400/60 font-medium">
                               <ShieldCheck className="w-3 h-3" />
                               بدون قيود (All)
                            </div>
                          )}
                        </div>
                        <RoleSelect
                          value=""
                          onChange={v => {
                            if (v && !editing.allowedRoles.includes(v))
                              setEditing(cmd.name, s => ({ ...s, allowedRoles: [...s.allowedRoles, v] }));
                          }}
                          roles={roles.filter(r => r.name !== "@everyone" && !editing.allowedRoles.includes(r.id))}
                          placeholder="Add allowed role..."
                          allowNone={false}
                          className="h-9 text-xs"
                        />
                      </div>

                      {/* Allowed Users */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-white/30 uppercase tracking-[0.15em] mb-1">
                          <UserCheck className="w-3.5 h-3.5" />
                          Specific Members (ID)
                        </div>
                        <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                          {editing.allowedUsers.map(uid => (
                            <Badge
                              key={uid}
                              className="group gap-2 py-1 px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] hover:border-red-500/30 hover:bg-red-500/5 transition-all cursor-pointer"
                              onClick={() => setEditing(cmd.name, e => ({ ...e, allowedUsers: e.allowedUsers.filter(u => u !== uid) }))}
                            >
                              <span className="text-[10px] font-mono font-bold text-white/70 group-hover:text-red-400">{uid}</span>
                              <X className="w-3 h-3 text-white/20 group-hover:text-red-400" />
                            </Badge>
                          ))}
                          {!editing.allowedUsers.length && <p className="text-[11px] text-white/20 font-medium italic">No exceptions</p>}
                        </div>
                        <div className="flex gap-2">
                          <Input
                            value={editing.newUser}
                            onChange={e => setEditing(cmd.name, s => ({ ...s, newUser: e.target.value }))}
                            onKeyDown={e => {
                              if (e.key === "Enter" && editing.newUser.trim())
                                setEditing(cmd.name, s => ({ ...s, allowedUsers: [...s.allowedUsers.filter(u => u !== s.newUser.trim()), s.newUser.trim()], newUser: "" }));
                            }}
                            placeholder="User ID (18-19 digits)..."
                            className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-xs focus:border-violet-500/40 shadow-inner"
                            dir="ltr"
                          />
                          <Button
                            variant="outline" size="icon" className="h-9 w-9 rounded-xl border-white/10 hover:bg-white/5"
                            onClick={() => {
                              if (editing.newUser.trim())
                                setEditing(cmd.name, s => ({ ...s, allowedUsers: [...s.allowedUsers.filter(u => u !== s.newUser.trim()), s.newUser.trim()], newUser: "" }));
                            }}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Actions: Save / Cancel */}
                    <div className="flex items-center gap-3 pt-4 border-t border-white/[0.04]">
                      <Button
                        size="sm"
                        className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl h-9 px-6 gap-2 shadow-lg shadow-violet-500/20 active:scale-95 transition-all font-bold"
                        onClick={() => saveCmd(cmd.name)}
                        disabled={isSaving}
                      >
                        {isSaving ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        {isSaving ? "Saving..." : "Save Changes"}
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-9 px-4 gap-2 text-white/40 hover:text-white/80 hover:bg-white/5 rounded-xl transition-all font-semibold text-xs" 
                        onClick={() => cancelEdit(cmd.name)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> 
                        Cancel Changes
                      </Button>
                      
                      {isDirty && (
                         <div className="mr-auto flex items-center gap-2 text-amber-400/80 animate-pulse">
                            <Badge variant="outline" className="border-amber-400/30 text-amber-400 text-[9px] uppercase font-bold tracking-widest bg-amber-400/5">Unsaved Changes</Badge>
                         </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <div className="py-32 text-center bg-white/[0.01] rounded-[2rem] border border-dashed border-white/[0.08] animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-white/[0.02] flex items-center justify-center mx-auto mb-6 border border-white/[0.05] shadow-inner">
               <Search className="w-10 h-10 text-white/10" />
            </div>
            <h3 className="text-xl font-bold text-white/40 mb-2">لا توجد نتائج بحث</h3>
            <p className="text-sm text-white/20 max-w-xs mx-auto">لم نعثر على أي أوامر تطابق "{search}". حاول تغيير فئة البحث أو التأكد من الاسم.</p>
            <Button 
              variant="link" 
              className="mt-4 text-violet-400 hover:text-violet-300 font-bold" 
              onClick={() => { setSearch(""); setCategoryFilter("All"); }}
            >
              عرض كافة الأوامر
            </Button>
          </div>
        )}
      </div>

      <div className="p-6 rounded-[2rem] bg-white/[0.02] border border-white/[0.06] text-sm text-white/50 animate-fade-in-up delay-300">
        <div className="flex gap-5">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/10 flex items-center justify-center flex-shrink-0 border border-violet-500/20 shadow-inner">
            <ShieldCheck className="w-6 h-6 text-violet-400" />
          </div>
          <div className="space-y-2">
            <h4 className="font-bold text-white text-md">About Command Permissions</h4>
            <p className="leading-relaxed">يمكنك التحكم في من يمكنه استخدام كل أمر على حدة. إذا لم يتم تحديد رتب أو أعضاء، فسيكون الavailable commandاً للجميع (حسب صلاحيات ديسكورد الأساسية). إضافة رتبة معينة تجعل الavailable commandاً <span className="text-violet-400 font-bold">فقط</span> لحاملي تلك الرتبة.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
