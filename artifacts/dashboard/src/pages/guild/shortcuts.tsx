import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Zap, Plus, X, Trash2, Save, Terminal, Search, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ShortcutsPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "shortcuts");
  const { toast } = useToast();

  const [shortcuts, setShortcuts] = useState<Record<string, string[]>>({});
  const [newCmd, setNewCmd] = useState("");
  const [newAlias, setNewAlias] = useState("");
  const [selectedCmd, setSelectedCmd] = useState("");

  useEffect(() => {
    if (data?.shortcuts) {
      const filtered: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(data.shortcuts)) {
        if (!k.startsWith("_") && Array.isArray(v)) filtered[k] = v;
      }
      setShortcuts(filtered);
    }
  }, [data]);

  const addShortcut = () => {
    if (!newCmd.trim()) { toast({ title: "خطأ", description: "أدخل اسم الأمر", variant: "destructive" }); return; }
    if (!shortcuts[newCmd.trim()]) { setShortcuts(s => ({ ...s, [newCmd.trim()]: [] })); }
    setSelectedCmd(newCmd.trim()); setNewCmd("");
  };

  const addAlias = () => {
    if (!selectedCmd || !newAlias.trim()) return;
    setShortcuts(s => ({ ...s, [selectedCmd]: [...(s[selectedCmd] ?? []).filter(a => a !== newAlias.trim()), newAlias.trim()] }));
    setNewAlias("");
  };

  const removeAlias = (cmd: string, alias: string) => setShortcuts(s => ({ ...s, [cmd]: s[cmd].filter(a => a !== alias) }));
  const removeCmd = (cmd: string) => { setShortcuts(s => { const n = { ...s }; delete n[cmd]; return n; }); if (selectedCmd === cmd) setSelectedCmd(""); };

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-3 animate-fade-in-up">
        <Skeleton className="w-10 h-10 rounded-xl shimmer" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 shimmer" />
          <Skeleton className="h-4 w-64 shimmer" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-[400px] w-full rounded-2xl shimmer" />
        <Skeleton className="h-[400px] w-full rounded-2xl shimmer" />
      </div>
    </div>
  );

  const shortcutKeys = Object.keys(shortcuts);

  return (
    <div className="p-6 space-y-6 page-enter max-w-6xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-[0_8px_20px_rgba(245,158,11,0.3)] glow-amber">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Shortcuts</h1>
            <p className="text-white/60 text-sm">تخصيص أسماء بديلة للأوامر لتسهيل الاستخدام</p>
          </div>
        </div>
        <Button 
          onClick={() => mutate.mutate({ shortcuts })} 
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 transition-all gap-2 h-10 px-6"
        >
          {mutate.isPending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {mutate.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Left: command list */}
        <Card className="md:col-span-2 bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-75 h-fit">
          <CardHeader className="pb-4 pt-5 px-6 border-b border-white/[0.04] bg-white/[0.01]">
            <CardTitle className="text-md flex items-center gap-2 text-white">
              <Terminal className="w-5 h-5 text-amber-400" />
              Server Commands
            </CardTitle>
            <CardDescription className="text-white/30 text-xs">اختر أمراً لإدارة اختصاراته</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="relative">
              <Plus className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
              <Input 
                placeholder="Command name (e.g., ban)" 
                value={newCmd} 
                onChange={e => setNewCmd(e.target.value)} 
                className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-10 pr-10 focus:ring-amber-500/20"
                onKeyDown={e => { if (e.key === "Enter") addShortcut(); }} 
              />
              <Button 
                variant="ghost" 
                size="sm"
                onClick={addShortcut}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 h-7 px-2 rounded-lg text-xs font-bold text-amber-400 hover:bg-amber-400/10"
              >
                Add
              </Button>
            </div>

            <div className="space-y-1 max-h-[400px] overflow-y-auto custom-scrollbar pr-1 pl-1">
              {shortcutKeys.length > 0 ? (
                shortcutKeys.map(cmd => (
                  <div 
                    key={cmd} 
                    className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all border ${
                      selectedCmd === cmd 
                        ? "bg-violet-600/10 border-violet-500/40 shadow-lg shadow-violet-500/5" 
                        : "bg-transparent border-transparent hover:bg-white/[0.03] hover:border-white/[0.08]"
                    }`} 
                    onClick={() => setSelectedCmd(cmd)}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold transition-all ${
                        selectedCmd === cmd ? "bg-violet-500 text-white" : "bg-white/[0.05] text-white/40"
                      }`}>
                        /
                      </div>
                      <span className={`font-mono text-sm font-semibold transition-colors ${selectedCmd === cmd ? "text-white" : "text-white/60"}`}>
                        {cmd}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${selectedCmd === cmd ? "bg-violet-500/20 text-violet-300" : "bg-white/[0.05] text-white/30"} text-[10px] font-bold px-2 py-0.5 rounded-full border-none transition-all`}>
                        {shortcuts[cmd].length}
                      </Badge>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-white/10 hover:text-red-400 hover:bg-red-400/10 rounded-lg group-hover:opacity-100 transition-all" 
                        onClick={e => { e.stopPropagation(); removeCmd(cmd); }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                   <Terminal className="w-10 h-10 mx-auto mb-3 opacity-10" />
                   <p className="text-white/20 text-sm">No commands added</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right: aliases for selected command */}
        <Card className="md:col-span-3 bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-150 h-fit">
          <CardHeader className="pb-4 pt-5 px-6 border-b border-white/[0.04] bg-white/[0.01]">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-md flex items-center gap-2 text-white">
                  {selectedCmd ? (
                    <>
                      <Zap className="w-5 h-5 text-amber-400" />
                      اختصارات: <span className="text-amber-400 font-mono">/{selectedCmd}</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5 text-white/20" />
                      Command Shortcuts
                    </>
                  )}
                </CardTitle>
                <CardDescription className="text-white/30 text-xs">
                  {selectedCmd ? "إدارة الأسماء البديلة لهذا الأمر" : "اختر أمراً من القائمة اليمنى للبدء"}
                </CardDescription>
              </div>
              {selectedCmd && (
                 <Badge variant="outline" className="border-amber-500/20 text-amber-400 bg-amber-500/5 text-[10px] px-2 uppercase font-bold tracking-wider">Active Command</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {selectedCmd ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-xs font-bold text-white/40 uppercase tracking-widest mr-1">Add اختصار جديد</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Zap className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                      <Input 
                        placeholder="Enter shortcut (e.g., b, ban-h...)" 
                        value={newAlias} 
                        onChange={e => setNewAlias(e.target.value)} 
                        className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 pr-10 focus:border-amber-500/40"
                        onKeyDown={e => { if (e.key === "Enter") addAlias(); }} 
                      />
                    </div>
                    <Button 
                      onClick={addAlias}
                      className="bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 rounded-xl h-11 px-6 transition-all font-bold gap-2"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Add</span>
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-xs font-bold text-white/40 uppercase tracking-widest mr-1">Current Shortcuts ({shortcuts[selectedCmd]?.length ?? 0})</Label>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {(shortcuts[selectedCmd] ?? []).map((alias, index) => (
                      <Badge 
                        key={alias} 
                        className="group py-2 px-4 gap-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:border-red-500/30 hover:bg-red-500/5 transition-all cursor-pointer animate-scale-in"
                        style={{ animationDelay: `${index * 50}ms` }}
                        onClick={() => removeAlias(selectedCmd, alias)}
                      >
                        <span className="text-sm font-bold text-white/80 group-hover:text-red-400">{alias}</span>
                        <X className="w-3.5 h-3.5 text-white/20 group-hover:text-red-400 transition-colors" />
                      </Badge>
                    ))}
                    {!(shortcuts[selectedCmd]?.length) && (
                      <div className="w-full py-16 flex flex-col items-center justify-center text-center space-y-3 bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                         <div className="w-12 h-12 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/[0.05]">
                            <Zap className="w-6 h-6 text-white/10" />
                         </div>
                         <p className="text-sm text-white/30 font-medium">No shortcuts for this command yet</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-24 flex flex-col items-center justify-center text-center space-y-4 animate-fade-in">
                <div className="w-20 h-20 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/[0.05] shadow-inner">
                  <Terminal className="w-10 h-10 text-white/10" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-white/40">Please select a command</h3>
                  <p className="text-sm text-white/20 max-w-xs">اختر أمراً من القائمة الجانبية لإدارة وتخصيص الأسماء البديلة له.</p>
                </div>
                <div className="flex gap-2">
                   <div className="w-2 h-2 rounded-full bg-white/5" />
                   <div className="w-2 h-2 rounded-full bg-white/10" />
                   <div className="w-2 h-2 rounded-full bg-white/5" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-sm text-white/60 animate-fade-in-up delay-200" dir="rtl">
        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0 border border-amber-500/20 shadow-inner">
            <Zap className="w-5 h-5 text-amber-400" />
          </div>
          <div className="space-y-1">
            <p className="font-bold text-white text-md">How do shortcuts work?</p>
            <p className="leading-relaxed">الاختصارات تتيح لك تشغيل الأوامر بكلمات أقصر أو بلغات مختلفة. على سبيل المثال، إذا أضفت اختصار <span className="bg-white/10 px-1.5 py-0.5 rounded text-amber-400 font-mono">ب</span> لأمر <span className="text-white font-mono">ban</span>، يمكنك كتابة <span className="bg-white/10 px-1.5 py-0.5 rounded text-amber-400 font-mono">/ب @user</span> وسيقوم البوت بتنفيذ أمر الحظر.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
