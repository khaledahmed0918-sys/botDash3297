import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect } from "@/components/selects";
import { Settings, Terminal, Sparkles, Hash, Save } from "lucide-react";

export default function GuildSettings({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "general");

  const [form, setForm] = useState({ prefix: "!", embedMode: false, commandChannelId: "" });

  useEffect(() => {
    if (data) setForm({ prefix: data.prefix ?? "!", embedMode: !!data.embedMode, commandChannelId: data.commandChannelId ?? "" });
  }, [data]);

  const allChannels = data?._guild?.channels ?? [];

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center justify-between animate-fade-in-up">
        <div className="flex items-center gap-4">
          <Skeleton className="w-12 h-12 rounded-xl bg-white/[0.04] shimmer" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 rounded-lg bg-white/[0.04] shimmer" />
            <Skeleton className="h-4 w-64 rounded-lg bg-white/[0.04] shimmer" />
          </div>
        </div>
        <Skeleton className="h-11 w-32 rounded-xl bg-white/[0.04] shimmer" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl bg-white/[0.04] border border-white/[0.04] shimmer" />
        ))}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)] glow-violet">
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black gradient-text">General Settings</h1>
            <p className="text-white/60">الإعدادات الأساسية للبوت في هذا السيرفر</p>
          </div>
        </div>
        <Button
          onClick={() => mutate.mutate({ ...form, commandChannelId: form.commandChannelId || null })}
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 active:scale-95 transition-all px-6 h-11"
        >
          <Save className="w-4 h-4 mr-2" />
          {mutate.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <div className="grid gap-6">
        {/* Prefix */}
        <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl animate-fade-in-up delay-75 overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-white/90">
              <Terminal className="w-5 h-5 text-violet-400" />
              Command Prefix
            </CardTitle>
            <CardDescription className="text-white/40">الرمز الذي يُكتب قبل الأوامر لتشغيل البوت</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <Input
                value={form.prefix}
                onChange={e => setForm(f => ({ ...f, prefix: e.target.value.slice(0, 5) }))}
                className="w-24 text-center text-xl font-mono bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 placeholder:text-white/25 focus:border-violet-500/50 focus:shadow-[0_0_0_3px_rgba(139,92,246,0.1)] transition-all h-12"
                placeholder="!"
              />
              <div className="flex flex-col">
                <p className="text-sm text-white/50">مثال على استخدام الأوامر:</p>
                <code className="text-base font-mono bg-white/[0.05] border border-white/[0.1] px-3 py-1 rounded-lg text-violet-300 mt-1 self-start">
                  {form.prefix || "!"}ban
                </code>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Embed Mode */}
        <Card className={`bg-white/[0.02] border transition-all duration-300 rounded-2xl animate-fade-in-up delay-150 ${form.embedMode ? "border-violet-500/30 bg-violet-500/[0.02] glow-violet" : "border-white/[0.06]"}`}>
          <CardHeader className="pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${form.embedMode ? "bg-violet-500/20" : "bg-white/5"}`}>
                  <Sparkles className={`w-5 h-5 ${form.embedMode ? "text-violet-400" : "text-white/40"}`} />
                </div>
                <div>
                  <CardTitle className="text-lg text-white/90 font-bold">Embed Mode</CardTitle>
                  <CardDescription className="text-white/40">يرسل البوت ردوده كـ رسائل منسقة (Embed) بدلاً من نص عادي</CardDescription>
                </div>
              </div>
              <Switch
                checked={form.embedMode}
                onCheckedChange={v => setForm(f => ({ ...f, embedMode: v }))}
                className="data-[state=checked]:bg-violet-600"
              />
            </div>
          </CardHeader>
        </Card>

        {/* Command Channel */}
        <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl animate-fade-in-up delay-200 overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-white/90">
              <Hash className="w-5 h-5 text-cyan-400" />
              Commands Channel
            </CardTitle>
            <CardDescription className="text-white/40">تقييد الأوامر على قناة معينة فقط (اتركها فارغة للسماح في كل القنوات)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-w-md">
              <ChannelSelect
                value={form.commandChannelId}
                onChange={v => setForm(f => ({ ...f, commandChannelId: v }))}
                channels={allChannels}
                placeholder="All Channels"
                noneLabel="All Channels (no restriction)"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
