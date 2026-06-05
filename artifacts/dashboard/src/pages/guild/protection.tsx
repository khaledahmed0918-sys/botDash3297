import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect } from "@/components/selects";
import { Shield, Plus, X, AlertTriangle, Zap, Link2, Bot, Image, Server, Eye, Save } from "lucide-react";
import { cn } from "@/lib/utils";

function DiscordProtectionPreview({ enabled, antispam, antilink, antibot, antigif, botName, botAvatarUrl }: {
  enabled: boolean; antispam: boolean; antilink: boolean; antibot: boolean; antigif: boolean;
  botName: string; botAvatarUrl: string | null;
}) {
  const active = [
    antispam && "Anti-Spam",
    antilink && "Anti-Link",
    antibot && "Anti-Bot",
    antigif && "Anti-GIF",
  ].filter(Boolean);

  const nowTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-4">
      <div className={cn(
        "flex items-center gap-2 text-xs px-3 py-2.5 rounded-xl border transition-all duration-300",
        enabled 
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 glow-emerald/10" 
          : "bg-white/[0.03] border-white/[0.06] text-white/40"
      )}>
        <span className={cn(
          "w-2 h-2 rounded-full",
          enabled ? "bg-emerald-400 animate-pulse glow-emerald" : "bg-white/20"
        )} />
        <span className="font-medium">{enabled ? "Protection Active" : "Protection Disabled"}</span>
      </div>

      <div className="discord-preview p-4 rounded-xl shadow-2xl overflow-hidden relative group">
        <div className="flex items-center gap-2.5 mb-3">
          {botAvatarUrl ? (
            <img src={botAvatarUrl} alt={botName} className="w-8 h-8 rounded-full shadow-lg shadow-indigo-500/20" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
              {botName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col">
            <span className="font-bold text-white text-[14px] leading-none">{botName}</span>
            <span className="text-[10px] text-white/40 mt-0.5">Today at {nowTime}</span>
          </div>
        </div>
        
        {enabled && active.length > 0 ? (
          <div className="space-y-2 border-l-2 border-indigo-500/50 pl-3 py-0.5 ml-1">
            {active.map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-[12px] text-white/80 animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full glow-emerald" />
                <span>{s}</span>
                <span className="text-emerald-400/80 font-medium">Active</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[12px] text-white/30 italic py-2">No active protection systems</div>
        )}
      </div>

      {enabled && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200/80 flex items-start gap-3 animate-fade-in">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
          <p className="leading-relaxed">تأكد من إضافة الرتب والأشخاص المعفيين لمنع حذف رسائلهم وتجنب القيود التلقائية.</p>
        </div>
      )}
    </div>
  );
}

export default function ProtectionPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "protection");

  const [form, setForm] = useState({
    toggleProtection: false, antispam: false, antilink: false, antibot: false,
    antigif: false, antiservera: false, antiservern: false,
    protectionLogChannelId: "", protectionExempt: [] as string[], bannedWords: [] as string[],
  });
  const [newExempt, setNewExempt] = useState("");
  const [newWord, setNewWord] = useState("");
  const [showPreview, setShowPreview] = useState(true);

  useEffect(() => {
    if (data) setForm({
      toggleProtection: !!data.toggleProtection, antispam: !!data.antispam,
      antilink: !!data.antilink, antibot: !!data.antibot, antigif: !!data.antigif,
      antiservera: !!data.antiservera, antiservern: !!data.antiservern,
      protectionLogChannelId: data.protectionLogChannelId ?? "",
      protectionExempt: data.protectionExempt ?? [],
      bannedWords: data.bannedWords ?? [],
    });
  }, [data]);

  const save = () => mutate.mutate({ ...form, protectionLogChannelId: form.protectionLogChannelId || null });
  const toggle = (key: keyof typeof form, val: boolean) => setForm(f => ({ ...f, [key]: val }));
  const allChannels = data?._guild?.channels ?? [];

  const botInfo = data?._botInfo;
  const botName = botInfo?.username ?? "Bot";
  const botAvatarUrl = botInfo?.avatar
    ? `https://cdn.discordapp.com/avatars/${botInfo.id}/${botInfo.avatar}.png?size=64`
    : null;

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-4">
          <Skeleton className="w-12 h-12 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-60" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl bg-white/[0.03] border border-white/[0.06]" />
        ))}
      </div>
    </div>
  );

  const systems = [
    { key: "antispam", label: "Anti-Spam", desc: "تايم اوت تلقائي عند الإرسال الكثير", icon: <Zap className="w-5 h-5 text-amber-400" />, badge: "badge-amber" },
    { key: "antilink", label: "Anti-Link", desc: "حذف الروابط + تايم اوت 3 دقائق", icon: <Link2 className="w-5 h-5 text-cyan-400" />, badge: "badge-cyan" },
    { key: "antibot", label: "Anti-Bot", desc: "منع البوتات غير المصرح بها", icon: <Bot className="w-5 h-5 text-violet-400" />, badge: "badge-violet" },
    { key: "antigif", label: "Anti-GIF", desc: "حذف الصور المتحركة تلقائياً", icon: <Image className="w-5 h-5 text-pink-400" />, badge: "badge-pink" },
    { key: "antiservera", label: "Server Protection (A)", desc: "منع الإجراءات الضارة", icon: <Server className="w-5 h-5 text-emerald-400" />, badge: "badge-emerald" },
    { key: "antiservern", label: "Server Protection (B)", desc: "حماية إضافية على مستوى السيرفر", icon: <Shield className="w-5 h-5 text-rose-400" />, badge: "badge-red" },
  ];

  return (
    <div className="p-6 space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500/20 to-orange-500/20 border border-rose-500/30 flex items-center justify-center glow-red/20 shadow-lg animate-float">
            <Shield className="w-6 h-6 text-rose-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Protection & Filter</h1>
            <p className="text-sm text-white/50">تحكم كامل في أنظمة حماية السيرفر والفلاتر الذكية</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowPreview(p => !p)} 
            className="gap-2 bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06] rounded-xl text-xs h-10 px-4"
          >
            <Eye className="w-4 h-4" />
            {showPreview ? "Hide Preview" : "Show Preview"}
          </Button>
          <Button 
            onClick={save} 
            disabled={mutate.isPending} 
            className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 active:scale-95 transition-all h-10 px-6 gap-2"
          >
            {mutate.isPending ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </span>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      <div className={cn("grid gap-6 transition-all duration-500", showPreview ? "grid-cols-1 xl:grid-cols-12" : "grid-cols-1")}>
        <div className={cn("space-y-6 transition-all duration-500", showPreview ? "xl:col-span-8" : "")}>
          
          {/* Master Switch */}
          <Card className={cn(
            "relative overflow-hidden transition-all duration-500 rounded-2xl border bg-white/[0.02] group",
            form.toggleProtection 
              ? "border-emerald-500/40 glow-emerald/10 shadow-2xl shadow-emerald-500/5" 
              : "border-white/[0.06]"
          )}>
            {form.toggleProtection && (
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none" />
            )}
            <CardHeader className="pb-4 pt-6 px-6">
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500",
                    form.toggleProtection ? "bg-emerald-500/20 text-emerald-400 glow-emerald/30" : "bg-white/[0.05] text-white/30"
                  )}>
                    <Zap className={cn("w-6 h-6", form.toggleProtection && "animate-pulse")} />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold text-white">Enable Full Protection</CardTitle>
                    <CardDescription className="text-white/40">المفتاح الرئيسي لجميع أنظمة الحماية التلقائية</CardDescription>
                  </div>
                </div>
                <Switch 
                  checked={form.toggleProtection} 
                  onCheckedChange={v => toggle("toggleProtection", v)}
                  className="scale-125 data-[state=checked]:bg-emerald-500" 
                />
              </div>
            </CardHeader>
          </Card>

          {/* Systems grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {systems.map((item, i) => (
              <Card 
                key={item.key} 
                className={cn(
                  "bg-white/[0.02] border border-white/[0.06] rounded-2xl transition-all duration-300 card-hover overflow-hidden animate-fade-in-up",
                  form[item.key as keyof typeof form] && form.toggleProtection ? "border-indigo-500/30 bg-white/[0.04]" : "opacity-70"
                )}
                style={{ animationDelay: `${(i + 1) * 75}ms` }}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className={cn("p-2.5 rounded-xl bg-white/[0.05]", form[item.key as keyof typeof form] && "bg-white/[0.1]")}>
                      {item.icon}
                    </div>
                    <Switch
                      checked={form[item.key as keyof typeof form] as boolean}
                      onCheckedChange={v => toggle(item.key as any, v)}
                      disabled={!form.toggleProtection}
                      className="data-[state=checked]:bg-indigo-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-bold text-white tracking-tight">{item.label}</p>
                      {form[item.key as keyof typeof form] && form.toggleProtection && (
                        <Badge className={cn("text-[9px] h-4 px-1.5 uppercase tracking-wider", item.badge)}>Active</Badge>
                      )}
                    </div>
                    <p className="text-xs text-white/40 leading-relaxed">{item.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Log Channel */}
            <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden">
              <CardHeader className="pb-3 pt-5 px-5">
                <CardTitle className="text-base flex items-center gap-2 text-white">
                  <Eye className="w-4 h-4 text-indigo-400" />
                  Protection Log Channel
                </CardTitle>
                <CardDescription className="text-xs text-white/40">القناة التي تُرسل إليها سجلات الحماية والتحذيرات</CardDescription>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <ChannelSelect
                  value={form.protectionLogChannelId}
                  onChange={v => setForm(f => ({ ...f, protectionLogChannelId: v }))}
                  channels={allChannels}
                />
              </CardContent>
            </Card>

            {/* Banned Words */}
            <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden">
              <CardHeader className="pb-3 pt-5 px-5">
                <CardTitle className="text-base flex items-center gap-2 text-white">
                  <X className="w-4 h-4 text-rose-400" />
                  Banned Words
                </CardTitle>
                <CardDescription className="text-xs text-white/40">كلمات يتم حذفها تلقائياً عند إرسالها</CardDescription>
              </CardHeader>
              <CardContent className="px-5 pb-5 space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add word..."
                    value={newWord}
                    onChange={e => setNewWord(e.target.value)}
                    className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 placeholder:text-white/20 focus:border-violet-500/50 transition-all h-10"
                    onKeyDown={e => {
                      if (e.key === "Enter" && newWord.trim()) {
                        setForm(f => ({ ...f, bannedWords: [...f.bannedWords.filter(w => w !== newWord.trim()), newWord.trim()] }));
                        setNewWord("");
                      }
                    }}
                  />
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-10 w-10 shrink-0 bg-white/[0.03] border-white/[0.08] rounded-xl hover:bg-indigo-500/20 hover:border-indigo-500/40"
                    onClick={() => {
                      if (newWord.trim()) {
                        setForm(f => ({ ...f, bannedWords: [...f.bannedWords.filter(w => w !== newWord.trim()), newWord.trim()] }));
                        setNewWord("");
                      }
                    }}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto custom-scrollbar p-1">
                  {form.bannedWords.map(word => (
                    <Badge key={word} className="bg-white/[0.05] hover:bg-rose-500/20 text-white/80 border-white/[0.1] gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer group"
                      onClick={() => setForm(f => ({ ...f, bannedWords: f.bannedWords.filter(w => w !== word) }))}>
                      {word}
                      <X className="w-3 h-3 text-white/30 group-hover:text-rose-400" />
                    </Badge>
                  ))}
                  {!form.bannedWords.length && <p className="text-xs text-white/20 italic py-2">No banned words</p>}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Exempt */}
          <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-base flex items-center gap-2 text-white">
                <Shield className="w-4 h-4 text-emerald-400" />
                Protection Exempt
              </CardTitle>
              <CardDescription className="text-xs text-white/40">آيديات المستخدمين المعفيين من أنظمة الحماية بالكامل</CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter user ID..."
                  value={newExempt}
                  onChange={e => setNewExempt(e.target.value)}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 placeholder:text-white/20 focus:border-violet-500/50 transition-all h-10 font-mono"
                  dir="ltr"
                  onKeyDown={e => {
                    if (e.key === "Enter" && newExempt.trim()) {
                      setForm(f => ({ ...f, protectionExempt: [...f.protectionExempt.filter(x => x !== newExempt.trim()), newExempt.trim()] }));
                      setNewExempt("");
                    }
                  }}
                />
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-10 w-10 shrink-0 bg-white/[0.03] border-white/[0.08] rounded-xl hover:bg-emerald-500/20 hover:border-emerald-500/40"
                  onClick={() => {
                    if (newExempt.trim()) {
                      setForm(f => ({ ...f, protectionExempt: [...f.protectionExempt.filter(x => x !== newExempt.trim()), newExempt.trim()] }));
                      setNewExempt("");
                    }
                  }}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto custom-scrollbar p-1">
                {form.protectionExempt.map(id => (
                  <Badge key={id} variant="outline" className="bg-emerald-500/5 border-emerald-500/20 text-emerald-400/80 gap-2 px-3 py-1 font-mono rounded-lg hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-400 transition-all cursor-pointer group"
                    onClick={() => setForm(f => ({ ...f, protectionExempt: f.protectionExempt.filter(x => x !== id) }))}>
                    {id}
                    <X className="w-3 h-3 opacity-50 group-hover:opacity-100" />
                  </Badge>
                ))}
                {!form.protectionExempt.length && <p className="text-xs text-white/20 italic py-2">No exemptions</p>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview Sidebar */}
        {showPreview && (
          <div className="xl:col-span-4 animate-fade-in-up delay-200">
            <div className="sticky top-6 space-y-4">
              <div className="flex items-center justify-between mb-2 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-rose-500 glow-red animate-pulse" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">Live Preview</h3>
                </div>
                <Badge variant="outline" className="text-[10px] bg-white/[0.03] border-white/[0.1] text-white/40">Discord Live</Badge>
              </div>
              
              <div className="glass-card rounded-2xl p-5 border-white/[0.06] shadow-2xl overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 blur-[60px] rounded-full pointer-events-none" />
                <div className="relative z-10">
                  <DiscordProtectionPreview
                    enabled={form.toggleProtection}
                    antispam={form.antispam}
                    antilink={form.antilink}
                    antibot={form.antibot}
                    antigif={form.antigif}
                    botName={botName}
                    botAvatarUrl={botAvatarUrl}
                  />
                </div>
              </div>

              <Card className="bg-white/[0.01] border-white/[0.05] rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white">Protection Tip</p>
                    <p className="text-[11px] text-white/40 leading-relaxed">
                      تفعيل "مكافحة البوتات" يمنع أي بوت خارجي من دخول السيرفر إلا إذا كان مضافاً في قائمة المستثنين.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
