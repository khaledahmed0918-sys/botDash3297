import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect } from "@/components/selects";
import { Camera, X, Hash, Save } from "lucide-react";

export default function ImageOnlyPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "image-only");

  const [channels, setChannels] = useState<string[]>([]);

  useEffect(() => { if (data) setChannels(data.imageOnlyChannels ?? []); }, [data]);

  const guildChannels = data?._guild?.channels ?? [];
  const getChannelName = (id: string) => guildChannels.find(c => c.id === id)?.name ?? id;

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-3 animate-fade-in-up">
        <Skeleton className="w-10 h-10 rounded-xl shimmer" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 shimmer" />
          <Skeleton className="h-4 w-64 shimmer" />
        </div>
      </div>
      <Skeleton className="h-48 w-full rounded-2xl shimmer" />
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center shadow-[0_8px_20px_rgba(6,182,212,0.3)] glow-cyan">
            <Camera className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Image-Only Channels</h1>
            <p className="text-white/60">يحذف البوت الرسائل النصية في هذه القنوات</p>
          </div>
        </div>
        <Button 
          onClick={() => mutate.mutate({ imageOnlyChannels: channels })} 
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 active:scale-95 transition-all gap-2"
        >
          {mutate.isPending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {mutate.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up delay-75">
        <CardHeader>
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <Hash className="w-5 h-5 text-cyan-400" />
            Selected Channels
          </CardTitle>
          <CardDescription className="text-white/40">لا يسمح فيها إلا بالصور والمرفقات والروابط المدعومة</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <ChannelSelect
              value=""
              onChange={v => { if (v && !channels.includes(v)) setChannels(c => [...c, v]); }}
              channels={guildChannels}
              placeholder="Add a channel to the list..."
              allowNone={false}
              className="max-w-md"
            />

            <div className="flex flex-wrap gap-2 pt-2">
              {channels.map((id, index) => (
                <Badge 
                  key={id} 
                  className="badge-cyan py-2 px-3 gap-2 cursor-pointer hover:bg-red-500/20 hover:text-red-300 hover:border-red-500/30 transition-all group animate-scale-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                  onClick={() => setChannels(c => c.filter(x => x !== id))}
                >
                  <Camera className="w-3.5 h-3.5 opacity-60" />
                  <span className="font-medium">#{getChannelName(id)}</span>
                  <X className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100" />
                </Badge>
              ))}
              {!channels.length && (
                <div className="w-full py-12 flex flex-col items-center justify-center text-center space-y-3 bg-white/[0.01] rounded-xl border border-dashed border-white/[0.08]">
                  <div className="w-12 h-12 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/[0.05]">
                    <Camera className="w-6 h-6 text-white/10" />
                  </div>
                  <p className="text-sm text-white/30 font-medium">No image-only channels added</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-sm text-amber-200/60 animate-fade-in-up delay-150" dir="rtl">
        <div className="flex gap-3">
          <div className="mt-0.5 w-5 h-5 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
            <Camera className="w-3 h-3 text-amber-400" />
          </div>
          <div>
            <p className="font-semibold text-amber-400/80 mb-1">Warning:</p>
            <p>عند تفعيل هذه الميزة، سيقوم البوت تلقائياً بحذف أي رسالة لا تحتوي على صور أو مرفقات في Selected Channels أعلاه.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
