import { useState, useEffect, useRef } from "react";
import { useFullGuildData } from "@/lib/guild-api";
import { apiFetch } from "@/lib/guild-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wrench, Bot, Activity, Save, RefreshCw, Zap, User, Image, Upload, Link, Trash2, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

function getCsrf(): string {
  return document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/)?.[1] ?? "";
}

const ACTIVITY_TYPES = [
  { value: "0", label: "🎮 Playing" },
  { value: "1", label: "📡 Streaming" },
  { value: "2", label: "🎵 Listening" },
  { value: "3", label: "👀 Watching" },
  { value: "5", label: "🏆 Competing" },
];

const STATUS_TYPES = [
  { value: "online",    label: "🟢 Online",         dot: "bg-emerald-400" },
  { value: "idle",      label: "🌙 Idle",            dot: "bg-amber-400" },
  { value: "dnd",       label: "🔴 Do Not Disturb",  dot: "bg-red-500" },
  { value: "invisible", label: "⚫ Invisible",        dot: "bg-gray-500" },
];

interface ImageFieldProps {
  label: string;
  description: string;
  currentUrl: string | null;
  onSave: (source: "url" | "file", value: string | File) => Promise<void>;
  onClear: () => void;
  saving: boolean;
  icon?: React.ReactNode;
}

function ImageField({ label, description, currentUrl, onSave, onClear, saving, icon }: ImageFieldProps) {
  const [mode, setMode] = useState<"url" | "file">("url");
  const [urlInput, setUrlInput] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (mode === "url") {
      if (!urlInput.trim()) return;
      await onSave("url", urlInput.trim());
      setUrlInput("");
    } else {
      const file = fileRef.current?.files?.[0];
      if (!file) return;
      await onSave("file", file);
      if (fileRef.current) fileRef.current.value = "";
      setPreview(null);
    }
  };

  const displayImg = preview ?? currentUrl;

  return (
    <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up">
      <CardHeader className="pb-3 pt-5 px-6">
        <CardTitle className="text-md flex items-center gap-2 text-white">
          {icon}
          {label}
        </CardTitle>
        <CardDescription className="text-white/30 text-xs">{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-6 pb-6 space-y-4">
        {displayImg && (
          <div className="relative w-fit">
            <img
              src={displayImg}
              alt={label}
              className="w-20 h-20 rounded-2xl object-cover border border-white/10 shadow-lg"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            {currentUrl && !preview && (
              <button
                onClick={onClear}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500/80 hover:bg-red-400 flex items-center justify-center transition-colors"
                title="Delete"
              >
                <Trash2 className="w-3 h-3 text-white" />
              </button>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => setMode("url")}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all ${
              mode === "url" ? "bg-blue-600/20 text-blue-400 border border-blue-500/30" : "text-white/40 hover:text-white/60"
            }`}
          >
            <Link className="w-3.5 h-3.5" /> URL Link
          </button>
          <button
            onClick={() => setMode("file")}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all ${
              mode === "file" ? "bg-violet-600/20 text-violet-400 border border-violet-500/30" : "text-white/40 hover:text-white/60"
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Upload Image
          </button>
        </div>

        {mode === "url" ? (
          <div className="flex gap-2">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/image.png"
              className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-10 text-sm focus:border-blue-500/50 transition-all"
              dir="ltr"
            />
            <Button
              onClick={handleSave}
              disabled={saving || !urlInput.trim()}
              size="sm"
              className="bg-blue-600/80 hover:bg-blue-500 text-white rounded-xl h-10 px-4 shrink-0"
            >
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-white/10 hover:border-violet-500/40 rounded-xl p-4 cursor-pointer transition-all group">
              <Upload className="w-6 h-6 text-white/30 group-hover:text-violet-400 transition-colors" />
              <span className="text-xs text-white/40 group-hover:text-white/60 transition-colors">Click to select an image from your device</span>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={handleFile} />
            </label>
            {preview && (
              <Button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-violet-600/80 hover:bg-violet-500 text-white rounded-xl h-10 text-sm"
              >
                {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                {saving ? "Uploading..." : "Upload & Apply"}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function BotSettingsPage({ guildId }: { guildId: string }) {
  const { data, isLoading, refetch } = useFullGuildData(guildId);
  const { toast } = useToast();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    prefix: "!",
    botActivityText: "",
    botActivityType: "0",
    botStatus: "online",
    botUsername: "",
  });

  const [savingSettings, setSavingSettings] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | null>(null);
  const [localBannerUrl, setLocalBannerUrl] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setForm({
        prefix: data.prefix ?? "!",
        botActivityText: data.botActivityText ?? "",
        botActivityType: String(data.botActivityType ?? "0"),
        botStatus: data.botStatus ?? "online",
        botUsername: data.botUsername ?? data._botInfo?.username ?? "",
      });
      setLocalAvatarUrl(data.botAvatarPath ?? null);
      setLocalBannerUrl(data.botBannerPath ?? null);
    }
  }, [data]);

  const botInfo = data?._botInfo;
  const guild = data?._guild;

  const currentAvatarUrl = localAvatarUrl
    ?? (botInfo?.id && botInfo?.avatar
      ? `https://cdn.discordapp.com/avatars/${botInfo.id}/${botInfo.avatar}.png?size=128`
      : null);

  const statusDot = STATUS_TYPES.find(s => s.value === form.botStatus)?.dot ?? "bg-emerald-400";

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await apiFetch(`/api/guilds/${guildId}/bot-settings`, {
        method: "PUT",
        body: JSON.stringify({
          prefix: form.prefix,
          botActivityText: form.botActivityText,
          botActivityType: Number(form.botActivityType),
          botStatus: form.botStatus,
          botUsername: form.botUsername,
        }),
      });
      if (res.warnings?.includes("username_rate_limited")) {
        toast({ title: "⚠️ تم الحفظ جزئياً", description: "الإعدادات حُفظت لكن تغيير الاسم محدود من Discord (مرتين/ساعة)، سيُطبق لاحقاً." });
      } else {
        toast({ title: "✅ تم الحفظ", description: "تم تطبيق Bot Settings على Discord." });
      }
      qc.invalidateQueries({ queryKey: ["guild-full", guildId] });
    } catch (e: any) {
      toast({ title: "❌ خطأ", description: e.message, variant: "destructive" });
    } finally {
      setSavingSettings(false);
    }
  };

  const uploadImage = async (type: "bot-avatar" | "bot-banner", source: "url" | "file", value: string | File) => {
    const setter = type === "bot-avatar" ? setSavingAvatar : setSavingBanner;
    const urlSetter = type === "bot-avatar" ? setLocalAvatarUrl : setLocalBannerUrl;
    setter(true);
    try {
      const csrf = getCsrf();
      let res: Response;

      if (source === "url") {
        res = await fetch(`/api/guilds/${guildId}/${type}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ url: value }),
        });
      } else {
        const file = value as File;
        const buf = await file.arrayBuffer();
        res = await fetch(`/api/guilds/${guildId}/${type}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": file.type || "application/octet-stream", "X-CSRF-Token": csrf },
          body: buf,
        });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message ?? "Upload failed");
      }

      const data = await res.json();
      if (data.url) {
        urlSetter(data.url + `?t=${Date.now()}`);
      }

      const label = type === "bot-avatar" ? "الأفاتار" : "البنر";
      const warned = data.warnings?.length > 0;
      if (warned) {
        toast({ title: `⚠️ تم حفظ ${label}`, description: "تم الحفظ على السيرفر لكن Discord رفض التطبيق الفوري (تحقق من الصلاحيات)." });
      } else {
        toast({ title: `✅ تم تحديث ${label}`, description: "حُفظت الصورة وطُبّقت على البوت." });
      }
      qc.invalidateQueries({ queryKey: ["guild-full", guildId] });
    } catch (e: any) {
      toast({ title: "❌ خطأ في الرفع", description: e.message, variant: "destructive" });
    } finally {
      setter(false);
    }
  };

  const clearImage = async (type: "bot-avatar" | "bot-banner") => {
    const urlSetter = type === "bot-avatar" ? setLocalAvatarUrl : setLocalBannerUrl;
    urlSetter(null);
    try {
      await apiFetch(`/api/guilds/${guildId}/bot-settings`, {
        method: "PUT",
        body: JSON.stringify(type === "bot-avatar" ? { botAvatarPath: null } : { botBannerPath: null }),
      });
      qc.invalidateQueries({ queryKey: ["guild-full", guildId] });
    } catch { /* ignore */ }
  };

  const handleRestart = async () => {
    setRestarting(true);
    try {
      const res = await fetch(`/api/guilds/${guildId}/bot-restart`, {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRF-Token": getCsrf() },
      });
      if (res.ok) {
        toast({ title: "🔄 جاري الإعادة", description: "البوت يُعيد الاتصال بـ Discord..." });
        setTimeout(() => { refetch(); setRestarting(false); }, 4000);
      } else {
        const err = await res.json().catch(() => ({ message: "Failed" }));
        toast({ title: "❌ خطأ", description: err.message, variant: "destructive" });
        setRestarting(false);
      }
    } catch {
      toast({ title: "❌ خطأ في الشبكة", description: "تعذّر Restart Bot.", variant: "destructive" });
      setRestarting(false);
    }
  };

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-3">
        <Skeleton className="w-12 h-12 rounded-2xl shimmer" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 shimmer" />
          <Skeleton className="h-4 w-64 shimmer" />
        </div>
      </div>
      <Skeleton className="h-40 w-full rounded-2xl shimmer" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl shimmer" />)}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-4xl">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-700 flex items-center justify-center shadow-[0_8px_20px_rgba(6,182,212,0.3)]">
            <Wrench className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Bot Settings</h1>
            <p className="text-white/50 text-sm">تخصيص Bot Identity ونشاطه وحالته</p>
          </div>
        </div>
        <Button
          onClick={saveSettings}
          disabled={savingSettings}
          className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl shadow-[0_4px_15px_rgba(6,182,212,0.3)] hover:from-cyan-500 hover:to-blue-500 active:scale-95 transition-all gap-2"
        >
          {savingSettings
            ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : <Save className="w-4 h-4" />}
          {savingSettings ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {/* Bot Profile Preview */}
      <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up">
        <div className="h-1 w-full bg-gradient-to-r from-cyan-500 to-blue-600" />
        {localBannerUrl && (
          <div className="h-24 w-full overflow-hidden">
            <img src={localBannerUrl} alt="banner" className="w-full h-full object-cover" onError={() => setLocalBannerUrl(null)} />
          </div>
        )}
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {currentAvatarUrl ? (
                <img src={currentAvatarUrl} alt="avatar" className="w-16 h-16 rounded-2xl object-cover border border-white/10" onError={() => setLocalAvatarUrl(null)} />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.4)]">
                  <Bot className="w-8 h-8 text-white" />
                </div>
              )}
              <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#0a0a0c] ${statusDot}`} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold text-white truncate">
                {form.botUsername || botInfo?.username || guild?.name || "—"}
              </p>
              <div className="flex items-center flex-wrap gap-2 mt-1">
                <span className="text-xs text-white/40 font-mono bg-white/[0.04] px-2 py-0.5 rounded-lg border border-white/[0.05]">
                  prefix: {form.prefix || "!"}
                </span>
                {form.botActivityText && (
                  <span className="text-xs text-white/40">
                    {ACTIVITY_TYPES.find(a => a.value === form.botActivityType)?.label} {form.botActivityText}
                  </span>
                )}
                {botInfo && (
                  <span className="text-xs text-white/30">ping: {Math.max(0, botInfo.ping)}ms</span>
                )}
              </div>
            </div>
            <div className="mr-auto flex items-center">
              <div className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-medium flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Connected
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile Editing Section */}
      <div>
        <h2 className="text-sm font-semibold text-white/40 uppercase tracking-widest mb-3 px-1">Bot Identity</h2>
        <div className="space-y-4">

          {/* Username */}
          <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up">
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-md flex items-center gap-2 text-white">
                <User className="w-5 h-5 text-cyan-400" />
                Bot Name (Username)
              </CardTitle>
              <CardDescription className="text-white/30 text-xs">الاسم الظاهر على Discord — محدود بمرتين كل ساعة من Discord</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <div className="flex gap-2 items-center">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <Input
                  value={form.botUsername}
                  onChange={e => setForm(f => ({ ...f, botUsername: e.target.value }))}
                  placeholder={botInfo?.username ?? "Bot Name"}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 focus:border-cyan-500/50 transition-all"
                  maxLength={32}
                  dir="ltr"
                />
              </div>
              <p className="text-[11px] text-amber-400/60 mt-2">
                ⚠️ Discord يقيّد تغيير الاسم — سيُطبق عند الحفظ لكن قد يُرفض إذا تجاوزت المرتين/ساعة
              </p>
            </CardContent>
          </Card>

          {/* Avatar + Banner side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageField
              label="Bot Avatar"
              description="الصورة الرئيسية للبوت — ادخل رابطاً أو ارفع من جهازك"
              currentUrl={localAvatarUrl}
              onSave={(source, value) => uploadImage("bot-avatar", source, value)}
              onClear={() => clearImage("bot-avatar")}
              saving={savingAvatar}
              icon={<Image className="w-5 h-5 text-violet-400" />}
            />
            <ImageField
              label="Bot Banner"
              description="الصورة الخلفية لبروفايل البوت — ادخل رابطاً أو ارفع من جهازك"
              currentUrl={localBannerUrl}
              onSave={(source, value) => uploadImage("bot-banner", source, value)}
              onClear={() => clearImage("bot-banner")}
              saving={savingBanner}
              icon={<Image className="w-5 h-5 text-pink-400" />}
            />
          </div>
        </div>
      </div>

      {/* Activity & Status Section */}
      <div>
        <h2 className="text-sm font-semibold text-white/40 uppercase tracking-widest mb-3 px-1">Activity & Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Bot Status */}
          <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up">
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-md flex items-center gap-2 text-white">
                <Activity className="w-5 h-5 text-emerald-400" />
                Bot Status
              </CardTitle>
              <CardDescription className="text-white/30 text-xs">الحالة الظاهرة بجانب Bot Name</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <Select value={form.botStatus} onValueChange={v => setForm(f => ({ ...f, botStatus: v }))}>
                <SelectTrigger className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 focus:border-emerald-500/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0a0a0c] border-white/[0.08]">
                  {STATUS_TYPES.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Activity Type */}
          <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up">
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-md flex items-center gap-2 text-white">
                <Bot className="w-5 h-5 text-violet-400" />
                Activity Type
              </CardTitle>
              <CardDescription className="text-white/30 text-xs">نوع النشاط الظاهر تحت Bot Name</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <Select value={form.botActivityType} onValueChange={v => setForm(f => ({ ...f, botActivityType: v }))}>
                <SelectTrigger className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 focus:border-violet-500/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0a0a0c] border-white/[0.08]">
                  {ACTIVITY_TYPES.map(a => (
                    <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.botActivityType === "1" && (
                <p className="text-[11px] text-blue-400/70 mt-2 flex items-center gap-1">
                  📡 رابط Streaming يُضبط تلقائياً على <span className="font-mono text-blue-400">https://twitch.tv</span>
                </p>
              )}
            </CardContent>
          </Card>

          {/* Activity Text */}
          <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl md:col-span-2 animate-fade-in-up">
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-md flex items-center gap-2 text-white">
                <Activity className="w-5 h-5 text-blue-400" />
                نص النشاط
              </CardTitle>
              <CardDescription className="text-white/30 text-xs">
                النص الذي يظهر مع نوع النشاط — مثال: يلعب <span className="font-mono">Minecraft</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <Input
                value={form.botActivityText}
                onChange={e => setForm(f => ({ ...f, botActivityText: e.target.value }))}
                placeholder="e.g., /help | your-server"
                className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 focus:border-blue-500/50 transition-all"
                maxLength={128}
              />
            </CardContent>
          </Card>

        </div>
      </div>

      {/* Commands Section */}
      <div>
        <h2 className="text-sm font-semibold text-white/40 uppercase tracking-widest mb-3 px-1">الأوامر</h2>
        <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up">
          <CardHeader className="pb-3 pt-5 px-6">
            <CardTitle className="text-md flex items-center gap-2 text-white">
              <Zap className="w-5 h-5 text-amber-400" />
              بادئة الأوامر (Prefix)
            </CardTitle>
            <CardDescription className="text-white/30 text-xs">الحرف أو الرمز الذي يُستدعى به البوت</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <Input
              value={form.prefix}
              onChange={e => setForm(f => ({ ...f, prefix: e.target.value }))}
              placeholder="!"
              className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 text-2xl text-center font-mono focus:border-amber-500/50 transition-all max-w-[120px]"
              maxLength={5}
              dir="ltr"
            />
          </CardContent>
        </Card>
      </div>

      {/* Danger Zone */}
      <Card className="bg-red-500/[0.04] border-red-500/[0.12] rounded-2xl animate-fade-in-up overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-red-600/50 to-orange-600/50" />
        <CardContent className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="font-semibold text-white">Restart Bot</p>
                <p className="text-xs text-white/40">يقطع البوت ويُعيد الاتصال بـ Discord (توقف لبضع ثوانٍ)</p>
              </div>
            </div>
            <Button
              onClick={handleRestart}
              disabled={restarting}
              variant="outline"
              className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-500/50 rounded-xl gap-2 h-10 px-5 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${restarting ? "animate-spin" : ""}`} />
              {restarting ? "جاري الإعادة..." : "Restart Bot"}
            </Button>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
