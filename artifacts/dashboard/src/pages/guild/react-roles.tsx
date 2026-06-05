import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleSelect } from "@/components/selects";
import { Smile, Plus, X, Trash2, Info, MessageSquare, Save, MousePointer2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type ReactRoles = Record<string, Record<string, string[]>>;

export default function ReactRolesPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "react-roles");
  const { toast } = useToast();

  const [reactRoles, setReactRoles] = useState<ReactRoles>({});
  const [newMsgId, setNewMsgId] = useState("");
  const [newEmoji, setNewEmoji] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [activeMsgId, setActiveMsgId] = useState<string | null>(null);

  useEffect(() => {
    if (data?.reactRoles) setReactRoles(data.reactRoles);
  }, [data]);

  const roles = data?._guild?.roles?.filter(r => r.name !== "@everyone") ?? [];
  const getRoleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
  const getRoleColor = (id: string) => {
    const r = roles.find(x => x.id === id);
    return r?.color ? `#${r.color.toString(16).padStart(6, "0")}` : "hsl(var(--muted))";
  };

  const addMessageEntry = () => {
    if (!newMsgId.trim()) { toast({ title: "خطأ", description: "أدخل معرف الرسالة", variant: "destructive" }); return; }
    if (!reactRoles[newMsgId.trim()]) {
      setReactRoles(rr => ({ ...rr, [newMsgId.trim()]: {} }));
    }
    setActiveMsgId(newMsgId.trim());
    setNewMsgId("");
  };

  const addEmojiRole = () => {
    if (!activeMsgId || !newEmoji.trim() || !selectedRole) {
      toast({ title: "خطأ", description: "اختر رسالة وأدخل إيموجي ورتبة", variant: "destructive" });
      return;
    }
    const raw = newEmoji.trim();
    const customMatch = raw.match(/^<a?:([^:]+):(\d+)>$/);
    const emojiKey = customMatch ? customMatch[2]! : raw;
    setReactRoles(rr => {
      const msg = { ...(rr[activeMsgId] ?? {}) };
      if (!msg[emojiKey]) msg[emojiKey] = [];
      if (!msg[emojiKey].includes(selectedRole)) msg[emojiKey] = [...msg[emojiKey], selectedRole];
      return { ...rr, [activeMsgId]: msg };
    });
    setNewEmoji(""); setSelectedRole("");
  };

  const removeRoleFromEmoji = (msgId: string, emoji: string, roleId: string) => {
    setReactRoles(rr => {
      const msg = { ...(rr[msgId] ?? {}) };
      msg[emoji] = (msg[emoji] ?? []).filter(r => r !== roleId);
      if (!msg[emoji].length) delete msg[emoji];
      if (!Object.keys(msg).length) { const next = { ...rr }; delete next[msgId]; return next; }
      return { ...rr, [msgId]: msg };
    });
  };

  const removeMessage = (msgId: string) => {
    setReactRoles(rr => { const n = { ...rr }; delete n[msgId]; return n; });
    if (activeMsgId === msgId) setActiveMsgId(null);
  };

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-3 animate-fade-in-up">
        <Skeleton className="w-10 h-10 rounded-xl shimmer" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 shimmer" />
          <Skeleton className="h-4 w-64 shimmer" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-48 w-full rounded-2xl shimmer" />
        <Skeleton className="h-48 w-full rounded-2xl shimmer" />
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-5xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-[0_8px_20px_rgba(99,102,241,0.3)] glow-violet">
            <Smile className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">React-to-Role</h1>
            <p className="text-white/60 text-sm">توزيع الرتب تلقائياً عند التفاعل على رسالة معينة</p>
          </div>
        </div>
        <Button 
          onClick={() => mutate.mutate({ reactRoles })} 
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 transition-all gap-2 h-10 px-6"
        >
          {mutate.isPending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {mutate.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {/* Info box */}
      <div className="flex gap-4 p-5 rounded-2xl bg-white/[0.02] border border-indigo-500/20 text-sm text-indigo-100/60 animate-fade-in-up delay-75 shadow-sm">
        <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center flex-shrink-0 border border-indigo-500/20">
          <Info className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="space-y-1">
          <p className="font-bold text-white">How to use:</p>
          <p className="leading-relaxed">قم بنسخ معرف (ID) رسالة من ديسكورد وإضافته هنا، ثم حدد الإيموجي والرتبة المقابلة له. سيقوم البوت بمراقبة التفاعلات على تلك الرسالة ومنح الرتب للأعضاء تلقائياً.</p>
        </div>
      </div>

      {/* Add new message */}
      <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-100">
        <CardHeader className="pb-4 pt-5 px-6 border-b border-white/[0.04] bg-white/[0.01]">
          <CardTitle className="text-md flex items-center gap-2 text-white">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            Add New Message
          </CardTitle>
          <CardDescription className="text-white/30 text-xs">أدخل معرف الرسالة التي ترغب في ربطها بنظام الرتب</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex gap-3 max-w-md">
            <div className="relative flex-1">
              <MousePointer2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
              <Input 
                placeholder="Message ID..." 
                value={newMsgId} 
                onChange={e => setNewMsgId(e.target.value.replace(/\D/g, ""))} 
                className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 pr-10 font-mono text-sm focus:border-indigo-500/40" 
                onKeyDown={e => { if (e.key === "Enter") addMessageEntry(); }} 
              />
            </div>
            <Button 
              onClick={addMessageEntry}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-xl h-11 px-6 transition-all shrink-0"
            >
              <Plus className="w-5 h-5 mr-1" />
              <span>Add</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Messages list */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-white/40 uppercase tracking-widest mr-1">Active Messages</h3>
        {Object.keys(reactRoles).length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center text-center space-y-4 bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08] animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/[0.05] shadow-inner">
              <Smile className="w-10 h-10 text-white/10" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-white/40">No messages added</h3>
              <p className="text-sm text-white/20 max-w-xs mx-auto">ابدأ بAdd أول رسالة لربطها بالتفاعلات التلقائية.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-6">
            {Object.entries(reactRoles).map(([msgId, emojiMap], index) => (
              <Card 
                key={msgId} 
                className={`overflow-hidden transition-all duration-300 animate-fade-in-up bg-white/[0.02] border-white/[0.06] rounded-2xl ${activeMsgId === msgId ? "ring-2 ring-indigo-500/20 border-indigo-500/30" : "hover:border-white/10"}`}
                style={{ animationDelay: `${(index + 3) * 75}ms` }}
              >
                <CardHeader 
                  className={`pb-4 pt-5 px-6 border-b transition-colors cursor-pointer ${activeMsgId === msgId ? "bg-indigo-500/5 border-indigo-500/10" : "bg-transparent border-white/[0.04]"}`}
                  onClick={() => setActiveMsgId(activeMsgId === msgId ? null : msgId)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${activeMsgId === msgId ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "bg-white/[0.05] text-white/40"}`}>
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                           <span className="text-sm font-mono font-bold text-white tracking-wider">{msgId}</span>
                           <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-400/20 text-[10px] py-0 px-2 h-4">{Object.keys(emojiMap).length} إيموجي</Badge>
                        </div>
                        <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">Message ID</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost" size="icon"
                        className={`rounded-xl h-9 w-9 transition-all ${activeMsgId === msgId ? "text-indigo-400 bg-indigo-500/10 rotate-180" : "text-white/20"}`}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" size="icon" 
                        className="rounded-xl h-9 w-9 text-white/10 hover:text-red-400 hover:bg-red-400/10" 
                        onClick={e => { e.stopPropagation(); removeMessage(msgId); }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {activeMsgId === msgId && (
                  <CardContent className="p-6 space-y-6 animate-fade-in-down">
                    {/* Existing emoji-role pairs */}
                    <div className="grid gap-3">
                      <Label className="text-[10px] font-bold text-white/20 uppercase tracking-widest mr-1">Current Links</Label>
                      {Object.entries(emojiMap).length > 0 ? (
                        <div className="grid gap-2">
                          {Object.entries(emojiMap).map(([emoji, roleIds]) => (
                            <div key={emoji} className="flex items-center gap-4 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.1] transition-all">
                              <div className="w-12 h-12 rounded-xl bg-black/20 flex items-center justify-center text-2xl shadow-inner border border-white/[0.05]">
                                {emoji}
                              </div>
                              <div className="flex-1 flex flex-wrap gap-2">
                                {roleIds.map(rid => (
                                  <Badge 
                                    key={rid} 
                                    className="group py-1.5 px-3 gap-2.5 rounded-xl bg-white/[0.02] border border-white/[0.08] hover:border-red-500/30 hover:bg-red-500/5 transition-all cursor-pointer"
                                    onClick={() => removeRoleFromEmoji(msgId, emoji, rid)}
                                  >
                                    <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: getRoleColor(rid), boxShadow: `0 0 8px ${getRoleColor(rid)}66` }} />
                                    <span className="text-xs font-bold text-white/80 group-hover:text-red-400">{getRoleName(rid)}</span>
                                    <X className="w-3 h-3 text-white/20 group-hover:text-red-400 group-hover:opacity-100 transition-all" />
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 text-center bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                           <p className="text-white/20 text-xs">No emoji linked to a role for this message</p>
                        </div>
                      )}
                    </div>

                    {/* Add emoji-role */}
                    <div className="pt-6 border-t border-white/[0.05] space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Add New Link</h4>
                      </div>
                      <div className="flex gap-3 flex-wrap">
                        <div className="relative w-32">
                           <Input 
                            placeholder="😊" 
                            value={newEmoji} 
                            onChange={e => setNewEmoji(e.target.value)} 
                            className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 text-center text-xl shadow-inner focus:border-indigo-500/40" 
                          />
                          <div className="absolute -top-2 right-2 bg-indigo-600 text-[8px] px-1 rounded uppercase font-bold text-white">Emoji</div>
                        </div>
                        <div className="relative flex-1 min-w-[200px]">
                          <RoleSelect
                            value={selectedRole}
                            onChange={v => setSelectedRole(v)}
                            roles={roles}
                            placeholder="Select role..."
                            allowNone={false}
                          />
                          <div className="absolute -top-2 right-2 bg-indigo-600 text-[8px] px-1 rounded uppercase font-bold text-white">Role</div>
                        </div>
                        <Button 
                          onClick={addEmojiRole}
                          className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-xl h-11 px-8 transition-all font-bold"
                        >
                          <Plus className="w-5 h-5 ml-1.5" />
                          <span>Link Now</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
