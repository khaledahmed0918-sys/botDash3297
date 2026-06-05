import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Hash, Send, Image as ImageIcon, Type } from "lucide-react";
import { useFullGuildData, apiFetch, GuildInfo, useGuildQuery } from "@/lib/guild-api";

const TEXT_CHANNEL_TYPES = new Set([0, 5, 15]);

function getBotAvatarUrl(id: string, avatar: string | null): string | null {
  if (!avatar) return null;
  return `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=64`;
}

function nowArabic(): string {
  return new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" });
}

export default function SendMessage({ guildId }: { guildId: string }) {
  const { toast } = useToast();
  const { data: guild, isLoading } = useGuildQuery<GuildInfo>(guildId, "");
  const { data: fullData } = useFullGuildData(guildId);

  const [channelId, setChannelId] = useState("");
  const [content, setContent] = useState("");

  const sendMessage = useMutation({
    mutationFn: (payload: { channelId: string; content: string }) =>
      apiFetch(`/api/guilds/${guildId}/send-message`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast({ title: "✅ تم الإرسال", description: "تم إرسال الرسالة بنجاح." });
      setContent("");
    },
    onError: (e: Error) => {
      toast({ title: "❌ فشل الإرسال", description: e.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 page-enter max-w-5xl">
        <div className="flex items-center gap-4 animate-fade-in-up">
          <Skeleton className="w-12 h-12 rounded-xl bg-white/[0.04] shimmer" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 rounded-lg bg-white/[0.04] shimmer" />
            <Skeleton className="h-4 w-64 rounded-lg bg-white/[0.04] shimmer" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <Skeleton className="lg:col-span-3 h-[500px] rounded-2xl bg-white/[0.04] border border-white/[0.06] shimmer" />
          <Skeleton className="lg:col-span-2 h-[500px] rounded-2xl bg-white/[0.04] border border-white/[0.06] shimmer" />
        </div>
      </div>
    );
  }

  const textChannels = (guild?.channels ?? []).filter(c => TEXT_CHANNEL_TYPES.has(Number(c.type)));
  const selectedChannel = textChannels.find(c => c.id === channelId);

  const botInfo = fullData?._botInfo;
  const botName = botInfo?.username ?? "Bot";
  const botAvatarUrl = botInfo ? getBotAvatarUrl(botInfo.id, botInfo.avatar) : null;
  const botInitial = botName.charAt(0).toUpperCase();

  return (
    <div className="p-6 space-y-6 page-enter max-w-6xl mx-auto">
      <div className="flex items-center gap-4 animate-fade-in-up">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)] glow-violet">
          <MessageSquare className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black gradient-text">Send Message</h1>
          <p className="text-white/60">Send Message عبر البوت لأي قناة نصية في السيرفر</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Message Form */}
        <Card className="lg:col-span-3 bg-white/[0.02] border border-white/[0.06] rounded-2xl animate-fade-in-up delay-75 shadow-xl overflow-hidden">
          <CardHeader className="border-b border-white/[0.06] bg-white/[0.01]">
            <CardTitle className="text-xl font-bold text-white/90 flex items-center gap-2">
              <Type className="w-5 h-5 text-violet-400" />
              Message Content
            </CardTitle>
            <CardDescription className="text-white/40">قم بكتابة Message Text واختيار Target Channel</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label htmlFor="channel" className="text-white/70 font-bold mr-1">Target Channel</Label>
              <Select value={channelId} onValueChange={setChannelId}>
                <SelectTrigger id="channel" className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-12 focus:ring-violet-500/20">
                  <SelectValue placeholder="Select a text channel...">
                    {selectedChannel ? (
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-cyan-500" />
                        <span className="font-bold">{selectedChannel.name}</span>
                      </div>
                    ) : "Select a text channel..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="bg-[#0b0c14] border-white/[0.1] text-white/90 rounded-xl max-h-[300px]">
                  {textChannels.length === 0 ? (
                    <div className="p-4 text-sm text-white/30 text-center">No text channels available</div>
                  ) : (
                    textChannels.map(channel => (
                      <SelectItem key={channel.id} value={channel.id} className="hover:bg-white/5 cursor-pointer py-2.5">
                        <div className="flex items-center gap-2">
                          <Hash className="w-4 h-4 text-white/30" />
                          {channel.name}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <Label htmlFor="content" className="text-white/70 font-bold">Message Text</Label>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${content.length > 1800 ? "bg-red-500/20 text-red-400 border-red-500/30" : "bg-white/5 text-white/40 border-white/10"}`}>
                  {content.length} / 2000
                </span>
              </div>
              <Textarea
                id="content"
                placeholder="Type your message here... (supports Discord Markdown)"
                value={content}
                onChange={e => setContent(e.target.value.slice(0, 2000))}
                className="min-h-[220px] bg-white/[0.03] border-white/[0.08] rounded-2xl text-white/90 placeholder:text-white/20 focus:border-violet-500/50 focus:shadow-[0_0_0_3px_rgba(139,92,246,0.1)] transition-all resize-none custom-scrollbar p-4 text-lg leading-relaxed"
              />
            </div>

            <Button
              onClick={() => sendMessage.mutate({ channelId, content })}
              disabled={!channelId || !content.trim() || sendMessage.isPending}
              className="w-full h-14 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-2xl shadow-[0_8px_20px_rgba(139,92,246,0.25)] hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] transition-all gap-3 text-lg font-bold disabled:opacity-50 disabled:grayscale"
            >
              {sendMessage.isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5 ml-1" />
                  Send Message Now
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Preview Panel */}
        <div className="lg:col-span-2 space-y-6 animate-fade-in-up delay-150">
          <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl shadow-xl overflow-hidden">
            <CardHeader className="bg-white/[0.01] border-b border-white/[0.06] py-4">
              <CardTitle className="text-sm font-bold text-white/50 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-cyan-500 glow-cyan animate-pulse" />
                Live Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="discord-preview p-6 min-h-[300px]">
                <div className="flex gap-4 group">
                  <div className="flex-shrink-0">
                    {botAvatarUrl ? (
                      <img
                        src={botAvatarUrl}
                        alt={botName}
                        className="w-11 h-11 rounded-full shadow-lg"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-violet-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                        {botInitial}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#fff] hover:underline cursor-pointer">{botName}</span>
                      <span className="bg-[#5865f2] text-white text-[10px] px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                        ✓ BOT
                      </span>
                      <span className="text-xs text-[#a3a6aa]">اليوم عند {nowArabic()}</span>
                    </div>
                    <div className="text-[#dbdee1] whitespace-pre-wrap break-words text-[15px] leading-snug">
                      {content || <span className="text-white/20 italic">Type something to see the preview...</span>}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="bg-violet-500/5 border border-violet-500/10 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-violet-300 flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              Sending Hint
            </h3>
            <p className="text-xs text-white/40 leading-relaxed">
              يمكنك استخدام رموز الايموجي واختصارات ديسكورد البرمجية (Markdown) في الرسالة. الرسالة ستُرسل باسم البوت <span className="text-violet-300 font-medium">{botName}</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
