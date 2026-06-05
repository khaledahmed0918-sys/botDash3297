import { useState, useEffect, useRef } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Palette, Plus, X, Eye, Hash, Image, Sparkles, Save, Layout, Link2, Upload, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type ColorEntry = { roleId: string; name: string; hex: string };

function roleHex(colorInt: number): string {
  if (!colorInt) return "#99aab5";
  return `#${colorInt.toString(16).padStart(6, "0")}`;
}

function DiscordColorsPreview({
  enabled, colors, colorImage, channelName,
}: {
  enabled: boolean;
  colors: ColorEntry[];
  colorImage: string;
  channelName: string;
}) {
  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-2 text-xs px-3 py-2.5 rounded-xl border transition-all ${enabled ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-white/[0.02] border-white/[0.06] text-white/40"}`}>
        <span className={`w-2 h-2 rounded-full ${enabled ? "bg-emerald-400 animate-pulse" : "bg-white/20"}`} />
        {enabled ? "Color System مفعّل وشغال" : "Color System معطّل حالياً"}
      </div>

      <div className="discord-preview p-4 rounded-2xl border border-white/[0.05] shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-indigo-500 opacity-50" />
        <div className="flex items-center gap-2 mb-3 text-white/40 text-[11px] font-medium tracking-tight">
          <Hash className="w-3.5 h-3.5" />
          <span>{channelName || "الألوان"}</span>
        </div>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg">
            <Palette className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-white text-[14px]">OLC System</span>
            <span className="bg-[#5865f2] text-white text-[9px] px-1 rounded-sm font-bold">BOT</span>
          </div>
        </div>
        <div className="discord-embed rounded-r-lg bg-[#2b2d31] border-l-4 border-violet-500 shadow-md">
          <div className="flex-1 px-4 py-3">
            <div className="font-bold text-white mb-1.5 text-[14px]">🎨 Choose your role color</div>
            <div className="text-white/60 text-[12px] mb-3 leading-relaxed">اختر اللون الذي تفضله من القائمة أدناه ليتم تطبيقه على اسمك في السيرفر.</div>
            {colorImage && (
              <div className="rounded-lg overflow-hidden border border-white/5 mb-3 bg-black/20">
                <img src={colorImage} alt="colors" className="w-full h-24 object-cover opacity-90" onError={() => {}} />
              </div>
            )}
          </div>
        </div>
        {colors.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="bg-[#2b2d31] rounded-lg border border-white/[0.08] px-3 py-2 text-[12px] text-white/80 flex items-center justify-between shadow-sm">
              <span className="flex items-center gap-2">
                <Layout className="w-3.5 h-3.5 opacity-50" />
                🎨 اختر لونك...
              </span>
              <span className="text-white/20 text-[10px]">▼</span>
            </div>
            <div className="bg-[#1e1f22] rounded-lg border border-white/[0.08] mt-1 max-h-40 overflow-auto custom-scrollbar shadow-inner">
              {colors.map((c, i) => (
                <div key={c.roleId} className="px-3 py-2 text-[12px] text-white/70 hover:bg-white/[0.04] flex items-center gap-3 transition-colors cursor-pointer group">
                  <div
                    className="w-3.5 h-3.5 rounded-full border border-white/10 shadow-sm transition-transform group-hover:scale-110 flex-shrink-0"
                    style={{ background: c.hex, boxShadow: `0 0 8px ${c.hex}66` }}
                  />
                  <span className="group-hover:text-white transition-colors">
                    <span className="text-white/30 mr-1">{i + 1}.</span> {c.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {colors.length === 0 && (
          <div className="mt-3 text-[12px] text-white/20 text-center py-6 bg-white/[0.01] rounded-lg border border-dashed border-white/[0.05]">
            No colors added yet
          </div>
        )}
      </div>

      {colors.length > 0 && (
        <div className="animate-fade-in">
          <p className="text-[11px] font-semibold text-white/30 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Sparkles className="w-3 h-3" />
            Role Preview ({colors.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {colors.slice(0, 15).map((c, i) => (
              <div
                key={c.roleId}
                className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.06] text-[11px] text-white/70 hover:border-white/20 transition-all cursor-default"
              >
                <div className="w-2.5 h-2.5 rounded-full border border-white/10 flex-shrink-0" style={{ background: c.hex, boxShadow: `0 0 6px ${c.hex}55` }} />
                <span className="font-medium">{i + 1}. {c.name}</span>
              </div>
            ))}
            {colors.length > 15 && (
              <Badge variant="outline" className="rounded-full border-white/[0.06] text-white/30 text-[10px]">+{colors.length - 15} أخرى</Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ColorsPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "colors");
  const { toast } = useToast();

  const [form, setForm] = useState({
    colorSystemEnabled: false,
    colors: [] as ColorEntry[],
    colorChannelId: "",
    colorImage: "",
  });
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [showPreview, setShowPreview] = useState(true);
  const [imageUploadMode, setImageUploadMode] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data) {
      const raw = data.colors ?? [];
      const normalized: ColorEntry[] = raw.map((c: any) => {
        if (typeof c === "string") return { roleId: c, name: c, hex: "#99aab5" };
        return c as ColorEntry;
      });
      setForm({
        colorSystemEnabled: !!data.colorSystemEnabled,
        colors: normalized,
        colorChannelId: data.colorChannelId ?? "",
        colorImage: data.colorImage ?? "",
      });
    }
  }, [data]);

  const guildChannels = data?._guild?.channels?.filter((c: any) => c.type === 0) ?? [];
  const guildRoles = (data?._guild?.roles ?? []).filter((r: any) => r.name !== "@everyone" && r.color);
  const channelName = guildChannels.find((c: any) => c.id === form.colorChannelId)?.name ?? "";

  const addColorFromRole = () => {
    const role = guildRoles.find((r: any) => r.id === selectedRoleId);
    if (!role) return;
    if (form.colors.some(c => c.roleId === role.id)) return;
    const entry: ColorEntry = { roleId: role.id, name: role.name, hex: roleHex(role.color) };
    setForm(f => ({ ...f, colors: [...f.colors, entry] }));
    setSelectedRoleId("");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
  };

  const uploadColorImage = async (): Promise<string | null> => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return null;
    setImageUploading(true);
    try {
      const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
      const csrf = csrfMatch ? decodeURIComponent(csrfMatch[1]!) : "";
      const res = await fetch(`/api/guilds/${guildId}/color-image-upload`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/octet-stream", "X-CSRF-Token": csrf },
        body: file,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "فشل الUpload");
      return json.url as string;
    } catch (err: any) {
      toast({ title: "❌ خطأ", description: err?.message ?? "فشل Upload الصورة", variant: "destructive" });
      return null;
    } finally {
      setImageUploading(false);
    }
  };

  const save = async () => {
    let colorImage = form.colorImage;
    if (imageUploadMode && fileInputRef.current?.files?.[0]) {
      const uploaded = await uploadColorImage();
      if (!uploaded) return;
      colorImage = uploaded;
      setForm(f => ({ ...f, colorImage: uploaded }));
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setImageUploadMode(false);
    }
    mutate.mutate({
      ...form,
      colorImage: colorImage || null,
      colorChannelId: form.colorChannelId || null,
    });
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <Skeleton className="h-24 w-full rounded-2xl shimmer" />
          <Skeleton className="h-48 w-full rounded-2xl shimmer" />
        </div>
        <Skeleton className="h-96 w-full rounded-2xl shimmer" />
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-violet-600 flex items-center justify-center shadow-[0_8px_20px_rgba(139,92,246,0.3)]">
            <Palette className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Color System</h1>
            <p className="text-white/60 text-sm">إدارة رتب الألوان التي يمكن للأعضاء الاختيار منها</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(p => !p)}
            className="rounded-xl border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.05] gap-2 h-10 px-4"
          >
            <Eye className="w-4 h-4 text-violet-400" />
            <span className="text-xs">{showPreview ? "Hide Preview" : "Show Preview"}</span>
          </Button>
          <Button
            onClick={save}
            disabled={mutate.isPending || imageUploading}
            className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 transition-all gap-2 h-10 px-6"
          >
            {(mutate.isPending || imageUploading)
              ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
              : <><Save className="w-4 h-4" /> Save Settings</>
            }
          </Button>
        </div>
      </div>

      <div className={`grid gap-6 ${showPreview ? "grid-cols-1 xl:grid-cols-3" : "grid-cols-1"}`}>
        {/* Settings */}
        <div className={`space-y-6 ${showPreview ? "xl:col-span-2" : ""}`}>
          {/* Toggle */}
          <Card className={`bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden transition-all duration-300 ${form.colorSystemEnabled ? "border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.05)]" : ""}`}>
            <CardHeader className="pb-4 pt-5 px-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center gap-2 text-white font-bold">
                    <Sparkles className={`w-5 h-5 transition-colors ${form.colorSystemEnabled ? "text-emerald-400" : "text-white/20"}`} />
                    تفعيل Color System
                  </CardTitle>
                  <CardDescription className="text-white/40">يسمح للأعضاء باختيار لون رتبتهم عبر الأوامر أو القائمة</CardDescription>
                </div>
                <Switch
                  checked={form.colorSystemEnabled}
                  onCheckedChange={v => setForm(f => ({ ...f, colorSystemEnabled: v }))}
                  className="data-[state=checked]:bg-emerald-500"
                />
              </div>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Channel */}
            <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl">
              <CardHeader className="pb-3 pt-5 px-6">
                <CardTitle className="text-md flex items-center gap-2 text-white">
                  <Hash className="w-5 h-5 text-blue-400" />
                  Color Channel
                </CardTitle>
                <CardDescription className="text-white/30 text-xs">القناة التي تظهر فيها قائمة اختيار الألوان</CardDescription>
              </CardHeader>
              <CardContent className="px-6 pb-6">
                <Select value={form.colorChannelId || "none"} onValueChange={v => setForm(f => ({ ...f, colorChannelId: v === "none" ? "" : v }))}>
                  <SelectTrigger className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11">
                    <SelectValue placeholder="Select channel..." />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0a0a0c] border-white/[0.08]">
                    <SelectItem value="none">No Channel (Disable List)</SelectItem>
                    {guildChannels.map((c: any) => <SelectItem key={c.id} value={c.id}>#{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Color Image (URL or Upload) */}
            <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl">
              <CardHeader className="pb-3 pt-5 px-6">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-md flex items-center gap-2 text-white">
                    <Image className="w-5 h-5 text-pink-400" />
                    Color List Image
                  </CardTitle>
                  <div className="flex gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => { setImageUploadMode(false); setImagePreview(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${!imageUploadMode ? "bg-white/[0.08] text-white" : "text-white/40 hover:text-white/60"}`}
                    >
                      <Link2 className="w-3 h-3" /> رابط
                    </button>
                    <button
                      type="button"
                      onClick={() => { setImageUploadMode(true); setForm(f => ({ ...f, colorImage: "" })); }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${imageUploadMode ? "bg-white/[0.08] text-white" : "text-white/40 hover:text-white/60"}`}
                    >
                      <Upload className="w-3 h-3" /> Upload
                    </button>
                  </div>
                </div>
                <CardDescription className="text-white/30 text-xs">صورة (Banner) تُعرض في رسالة الألوان</CardDescription>
              </CardHeader>
              <CardContent className="px-6 pb-6">
                {!imageUploadMode ? (
                  <Input
                    placeholder="https://example.com/banner.png"
                    value={form.colorImage}
                    onChange={e => setForm(f => ({ ...f, colorImage: e.target.value }))}
                    className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 text-xs"
                    dir="ltr"
                  />
                ) : (
                  <div className="space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/gif,image/webp"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full h-20 rounded-xl border-2 border-dashed border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.04] hover:border-violet-500/40 transition-all flex flex-col items-center justify-center gap-2 text-white/40 hover:text-white/60"
                    >
                      {imagePreview ? (
                        <img src={imagePreview} alt="" className="h-14 max-w-full object-contain rounded" />
                      ) : (
                        <>
                          <Upload className="w-5 h-5" />
                          <span className="text-xs">اضغط لاختيار صورة</span>
                        </>
                      )}
                    </button>
                    {imagePreview && (
                      <button
                        type="button"
                        onClick={() => { setImagePreview(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                        className="text-[10px] text-white/30 hover:text-rose-400 transition-colors flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                )}
                {form.colorImage && !imageUploadMode && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-white/[0.05] bg-black/20 h-16">
                    <img src={form.colorImage} alt="" className="w-full h-full object-cover opacity-70" onError={() => {}} />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Colors list */}
          <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl">
            <CardHeader className="pb-4 pt-5 px-6">
              <CardTitle className="text-lg flex items-center gap-2 text-white">
                <Palette className="w-5 h-5 text-purple-400" />
                Available Colors
                {form.colors.length > 0 && (
                  <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/20 text-[10px]">{form.colors.length}</Badge>
                )}
              </CardTitle>
              <CardDescription className="text-white/40">Select a role من السيرفر — الألوان مرقمة من 1 وتُعرض بلونها الصحيح</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6 space-y-5">
              {/* Role picker */}
              <div className="flex gap-2">
                <Select value={selectedRoleId || "none"} onValueChange={v => setSelectedRoleId(v === "none" ? "" : v)}>
                  <SelectTrigger className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 flex-1 focus:border-violet-500/50">
                    <SelectValue placeholder="Select a role to add as a color..." />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0a0a0c] border-white/[0.08] max-h-64">
                    <SelectItem value="none">— Select a role —</SelectItem>
                    {guildRoles
                      .filter((r: any) => !form.colors.some(c => c.roleId === r.id))
                      .map((r: any) => (
                        <SelectItem key={r.id} value={r.id}>
                          <span className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full inline-block border border-white/10 flex-shrink-0"
                              style={{ background: roleHex(r.color) }}
                            />
                            {r.name}
                            <span className="text-white/30 text-[10px] font-mono">{roleHex(r.color)}</span>
                          </span>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={addColorFromRole}
                  disabled={!selectedRoleId}
                  className="h-11 w-11 rounded-xl border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] shrink-0 disabled:opacity-30"
                >
                  <Plus className="w-5 h-5" />
                </Button>
              </div>

              {/* Current colors */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em]">Current Roles ({form.colors.length})</h4>
                <div className="space-y-2">
                  {form.colors.map((entry, i) => (
                    <div
                      key={entry.roleId}
                      className="group flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-white/[0.1] transition-all"
                    >
                      <span className="text-[11px] font-bold text-white/30 w-5 text-center tabular-nums">{i + 1}</span>
                      <div
                        className="w-5 h-5 rounded-full border border-white/10 shadow-sm flex-shrink-0"
                        style={{ background: entry.hex, boxShadow: `0 0 10px ${entry.hex}55` }}
                      />
                      <span className="text-sm font-medium text-white/80 flex-1">{entry.name}</span>
                      <span className="text-[10px] font-mono text-white/25 bg-white/[0.04] px-1.5 py-0.5 rounded hidden sm:inline">{entry.hex}</span>
                      <button
                        onClick={() => setForm(f => ({ ...f, colors: f.colors.filter(x => x.roleId !== entry.roleId) }))}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {!form.colors.length && (
                    <div className="text-center py-10 bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                      <Palette className="w-10 h-10 mx-auto mb-3 opacity-10 text-purple-400" />
                      <p className="text-white/30 text-sm">لم يتم إضافة رتب ألوان بعد</p>
                      <p className="text-white/20 text-xs mt-1">Select a role من القائمة أعلاه</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="xl:col-span-1 animate-fade-in-up">
            <div className="sticky top-6">
              <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
                  <h3 className="text-sm font-bold text-white/90">Live Preview</h3>
                </div>
                <Badge variant="outline" className="text-[9px] border-violet-500/20 text-violet-400 bg-violet-500/5 uppercase tracking-wider px-2">Discord Live</Badge>
              </div>
              <Card className="bg-[#0a0a0c] border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl">
                <div className="p-5">
                  <DiscordColorsPreview
                    enabled={form.colorSystemEnabled}
                    colors={form.colors}
                    colorImage={imagePreview ?? form.colorImage}
                    channelName={channelName}
                  />
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
