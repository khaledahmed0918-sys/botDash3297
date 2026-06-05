import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect } from "@/components/selects";
import { Hash, Save, Eye, Shield, Terminal, Palette, PartyPopper } from "lucide-react";

export default function ChannelsConfigPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "channels-config");

  const [form, setForm] = useState({
    logChannelId: "", muteLogChannelId: "", prisonLogChannelId: "",
    protectionLogChannelId: "", commandChannelId: "", colorChannelId: "", welcomeChannelId: "",
  });

  useEffect(() => {
    if (data) setForm({
      logChannelId: data.logChannelId ?? "",
      muteLogChannelId: data.muteLogChannelId ?? "",
      prisonLogChannelId: data.prisonLogChannelId ?? "",
      protectionLogChannelId: data.protectionLogChannelId ?? "",
      commandChannelId: data.commandChannelId ?? "",
      colorChannelId: data.colorChannelId ?? "",
      welcomeChannelId: data.welcomeChannelId ?? "",
    });
  }, [data]);

  const allChannels = data?._guild?.channels ?? [];

  const CHANNEL_FIELDS = [
    { key: "logChannelId", label: "General Log Channel", desc: "سجل الإجراءات العامة والرسائل", icon: <Hash className="w-4 h-4 text-indigo-400" />, color: "indigo" },
    { key: "muteLogChannelId", label: "Mute Log Channel", desc: "سجل إجراءات الكتم والفك", icon: <Eye className="w-4 h-4 text-rose-400" />, color: "rose" },
    { key: "prisonLogChannelId", label: "Prison Log Channel", desc: "سجل إجراءات السجن والإفراج", icon: <Shield className="w-4 h-4 text-amber-400" />, color: "amber" },
    { key: "protectionLogChannelId", label: "Protection Log Channel", desc: "سجل تنبيهات أنظمة الحماية", icon: <Shield className="w-4 h-4 text-emerald-400" />, color: "emerald" },
    { key: "commandChannelId", label: "Commands Channel", desc: "القناة المخصصة لأوامر البوت", icon: <Terminal className="w-4 h-4 text-violet-400" />, color: "violet" },
    { key: "colorChannelId", label: "Colors Channel", desc: "قناة عرض وطلب رتب الألوان", icon: <Palette className="w-4 h-4 text-pink-400" />, color: "pink" },
    { key: "welcomeChannelId", label: "Welcome Channel", desc: "قناة رسائل وبطاقات الترحيب", icon: <PartyPopper className="w-4 h-4 text-cyan-400" />, color: "cyan" },
  ];

  const save = () => {
    const payload: Record<string, any> = {};
    for (const f of CHANNEL_FIELDS) payload[f.key] = (form as any)[f.key] || null;
    mutate.mutate(payload);
  };

  const linkedCount = CHANNEL_FIELDS.filter(f => !!(form as any)[f.key]).length;

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-4 mb-2">
        <Skeleton className="w-12 h-12 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl bg-white/[0.03] border border-white/[0.06]" />
        ))}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-8 page-enter max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 flex items-center justify-center shadow-lg">
            <Hash className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Channel Settings</h1>
            <p className="text-sm text-white/50">ربط قنوات السيرفر بأنظمة البوت المختلفة</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.05] text-xs text-white/40">
            <span className="text-white/80 font-bold">{linkedCount}</span>/{CHANNEL_FIELDS.length} linked
          </div>
          <Button
            onClick={save}
            disabled={mutate.isPending}
            className="bg-gradient-to-r from-indigo-600 to-cyan-600 text-white rounded-xl shadow-[0_4px_15px_rgba(6,182,212,0.3)] hover:from-indigo-500 hover:to-cyan-500 active:scale-95 transition-all h-10 px-8 gap-2"
          >
            {mutate.isPending ? "Saving..." : <><Save className="w-4 h-4" /> Save Settings</>}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CHANNEL_FIELDS.map((field, i) => (
          <Card
            key={field.key}
            className="bg-white/[0.02] border border-white/[0.06] rounded-2xl transition-all duration-300 hover:border-white/[0.1] overflow-hidden animate-fade-in-up"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <CardHeader className="pb-3 pt-5 px-6">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white/[0.05]">
                    {field.icon}
                  </div>
                  <CardTitle className="text-sm font-bold text-white/90">{field.label}</CardTitle>
                </div>
                {(form as any)[field.key] && (
                  <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px] uppercase tracking-wider h-5 px-2">Linked</Badge>
                )}
              </div>
              <CardDescription className="text-xs text-white/40 leading-relaxed pr-11">{field.desc}</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <ChannelSelect
                value={(form as any)[field.key]}
                onChange={v => setForm(f => ({ ...f, [field.key]: v }))}
                channels={allChannels}
                noneLabel="No Channel (Unlink)"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="p-5 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex items-start gap-4 animate-fade-in">
        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
          <Eye className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-white/80 tracking-wide">Setup Tip</p>
          <p className="text-xs text-white/40 leading-relaxed">تأكد من إعطاء البوت صلاحية "عرض القناة" و"إرسال الرسائل" في القنوات المختارة لضمان عمل السجلات والترحيب بشكل صحيح.</p>
        </div>
      </div>
    </div>
  );
}
