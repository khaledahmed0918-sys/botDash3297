import { useState, useEffect, useRef } from "react";
import { useFullGuildData, useGuildMutate, apiFetch } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect } from "@/components/selects";
import { ImageIcon, Plus, Trash2, Save, Link2, Upload, Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AutoImagesPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "auto-images");
  const { toast } = useToast();

  const [autoLines, setAutoLines] = useState<Record<string, string>>({});
  const [selectedChannel, setSelectedChannel] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadMode, setUploadMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data) setAutoLines(data.autoLines ?? {});
  }, [data]);

  const guildChannels = data?._guild?.channels ?? [];
  const getChannelName = (id: string) => guildChannels.find(c => c.id === id)?.name ?? id;

  const resetForm = () => {
    setSelectedChannel("");
    setImageUrl("");
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);
    setImageUrl("");
  };

  const uploadFile = async (): Promise<string | null> => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return null;
    setUploading(true);
    try {
      const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
      const csrf = csrfMatch ? decodeURIComponent(csrfMatch[1]!) : "";
      const res = await fetch(`/api/guilds/${guildId}/auto-image-upload`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/octet-stream", "X-CSRF-Token": csrf },
        body: file,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "فشل الرفع");
      return json.url as string;
    } catch (err: any) {
      toast({ title: "❌ خطأ", description: err?.message ?? "فشل رفع الصورة", variant: "destructive" });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const addEntry = async () => {
    if (!selectedChannel) {
      toast({ title: "خطأ", description: "اختر قناة أولاً", variant: "destructive" });
      return;
    }
    let finalUrl = imageUrl.trim();
    if (uploadMode) {
      if (!fileInputRef.current?.files?.[0]) {
        toast({ title: "خطأ", description: "اختر صورة للرفع", variant: "destructive" });
        return;
      }
      const uploaded = await uploadFile();
      if (!uploaded) return;
      finalUrl = uploaded;
    } else {
      if (!finalUrl) {
        toast({ title: "خطأ", description: "أدخل رابط الصورة", variant: "destructive" });
        return;
      }
    }
    setAutoLines(al => ({ ...al, [selectedChannel]: finalUrl }));
    resetForm();
  };

  const removeEntry = (channelId: string) =>
    setAutoLines(al => { const n = { ...al }; delete n[channelId]; return n; });

  const save = () => mutate.mutate({ autoLines });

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
        <Skeleton className="h-64 w-full rounded-2xl shimmer" />
        <Skeleton className="h-24 w-full rounded-2xl shimmer" />
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-600 to-rose-600 flex items-center justify-center shadow-[0_8px_20px_rgba(236,72,153,0.3)] glow-pink">
            <ImageIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Auto Images</h1>
            <p className="text-white/60">إرسال صورة تلقائياً في قنوات محددة</p>
          </div>
        </div>
        <Button
          onClick={save}
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-pink-600 to-rose-600 text-white rounded-xl shadow-[0_4px_15px_rgba(236,72,153,0.3)] hover:from-pink-500 hover:to-rose-500 active:scale-95 transition-all gap-2"
        >
          {mutate.isPending
            ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
            : <><Save className="w-4 h-4" /> Save Changes</>
          }
        </Button>
      </div>

      {/* Add new entry */}
      <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up delay-75">
        <CardHeader>
          <CardTitle className="text-lg text-white">Add Image to Channel</CardTitle>
          <CardDescription className="text-white/40">البوت يرسل هذه الصورة بعد كل رسالة في القناة المختارة</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Channel selector */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-white/70">Selected Channel</Label>
            <ChannelSelect
              value={selectedChannel}
              onChange={v => setSelectedChannel(v)}
              channels={guildChannels.filter(c => !autoLines[c.id] || c.id === selectedChannel)}
              placeholder="Select channel..."
              allowNone={false}
            />
          </div>

          {/* Image source toggle + input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-white/70">Image Source</Label>
              <div className="flex gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => { setUploadMode(false); setPreviewUrl(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${!uploadMode ? "bg-white/[0.08] text-white" : "text-white/40 hover:text-white/60"}`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  رابط
                </button>
                <button
                  type="button"
                  onClick={() => { setUploadMode(true); setImageUrl(""); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${uploadMode ? "bg-white/[0.08] text-white" : "text-white/40 hover:text-white/60"}`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                </button>
              </div>
            </div>

            {!uploadMode ? (
              <div className="relative">
                <Link2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 pointer-events-none" />
                <Input
                  placeholder="https://example.com/image.png"
                  value={imageUrl}
                  onChange={e => setImageUrl(e.target.value)}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 placeholder:text-white/25 focus:border-pink-500/50 transition-all h-11 pr-10"
                  dir="ltr"
                />
              </div>
            ) : (
              <div className="space-y-3">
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
                  className="w-full h-24 rounded-xl border-2 border-dashed border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.04] hover:border-pink-500/40 transition-all flex flex-col items-center justify-center gap-2 text-white/40 hover:text-white/60"
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="" className="h-16 max-w-full object-contain rounded-lg" />
                  ) : (
                    <>
                      <Upload className="w-6 h-6" />
                      <span className="text-xs">Click to select an image from your device</span>
                      <span className="text-[10px] text-white/25">PNG · JPG · GIF · WEBP — حد أقصى 8MB</span>
                    </>
                  )}
                </button>
                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => { setPreviewUrl(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    className="text-[11px] text-white/30 hover:text-rose-400 transition-colors flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Remove selected image
                  </button>
                )}
              </div>
            )}
          </div>

          <Button
            onClick={addEntry}
            disabled={uploading}
            className="w-full h-11 bg-gradient-to-r from-pink-600/80 to-rose-600/80 hover:from-pink-600 hover:to-rose-600 text-white rounded-xl transition-all gap-2 border border-pink-500/20"
          >
            {uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</> : <><Plus className="w-4 h-4" /> Add Image to Channel</>}
          </Button>
        </CardContent>
      </Card>

      {/* Existing entries */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-white/40 uppercase tracking-wider">
          Current Images
          {Object.keys(autoLines).length > 0 && (
            <Badge className="mr-2 bg-pink-500/10 text-pink-400 border-pink-500/20 text-[10px] normal-case tracking-normal">
              {Object.keys(autoLines).length}
            </Badge>
          )}
        </h3>

        {Object.keys(autoLines).length > 0 ? (
          <div className="grid gap-4">
            {Object.entries(autoLines).map(([channelId, url], index) => (
              <div
                key={channelId}
                className="group bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 flex items-center gap-4 hover:border-white/[0.1] transition-all animate-fade-in-up"
                style={{ animationDelay: `${(index + 3) * 75}ms` }}
              >
                {/* Thumbnail */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-black/40 border border-white/[0.05] flex-shrink-0">
                  {url ? (
                    <img
                      src={url}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={e => {
                        const el = e.target as HTMLImageElement;
                        el.style.display = "none";
                        el.parentElement!.classList.add("flex", "items-center", "justify-center");
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-white/10" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="text-sm font-bold text-white">#{getChannelName(channelId)}</span>
                    <Badge className="bg-pink-500/10 text-pink-400 border-pink-500/20 text-[10px] py-0 px-1.5 h-4">
                      قناة صور
                    </Badge>
                  </div>
                  <p className="text-[11px] text-white/30 truncate font-mono" dir="ltr">{url}</p>
                </div>

                {/* Delete button — always visible */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-xl text-white/40 hover:text-red-400 hover:bg-red-400/10 transition-all flex-shrink-0 border border-white/[0.05] hover:border-red-500/20"
                  onClick={() => removeEntry(channelId)}
                  title="Delete this image"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white/[0.01] border border-dashed border-white/[0.08] rounded-2xl py-16 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-white/[0.02] flex items-center justify-center mx-auto mb-4 border border-white/[0.05]">
              <ImageIcon className="w-8 h-8 text-white/10" />
            </div>
            <h3 className="text-lg font-medium text-white/60 mb-1">No auto-images configured</h3>
            <p className="text-sm text-white/30 max-w-xs mx-auto">أضف قنوات وصور ليقوم البوت بإرسالها تلقائياً</p>
          </div>
        )}
      </div>
    </div>
  );
}
