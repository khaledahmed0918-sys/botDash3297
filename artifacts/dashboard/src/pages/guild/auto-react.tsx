import { useState, useEffect, useRef } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect } from "@/components/selects";
import { SmilePlus, Plus, X, Hash, Save, ChevronDown, Search } from "lucide-react";

interface GuildEmoji { id: string; name: string; animated: boolean; url: string }

function EmojiPicker({
  guildEmojis,
  onSelect,
}: {
  guildEmojis: GuildEmoji[];
  onSelect: (emojiId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const filtered = guildEmojis.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative" ref={ref}>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(o => !o)}
        className="h-10 px-3 rounded-xl border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-white/70 gap-1.5 text-xs whitespace-nowrap"
      >
        <SmilePlus className="w-4 h-4 text-violet-400 flex-shrink-0" />
        Server Emojis
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 w-72 rounded-2xl bg-[#13131f] border border-white/[0.08] shadow-2xl overflow-hidden animate-fade-in">
          {/* Search */}
          <div className="p-2 border-b border-white/[0.06]">
            <div className="relative">
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/25" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search emoji..."
                className="w-full bg-white/[0.04] border border-white/[0.07] rounded-xl text-xs text-white/80 placeholder:text-white/25 py-2 pr-8 pl-3 focus:outline-none focus:border-violet-500/40"
                dir="rtl"
              />
            </div>
          </div>

          {/* Emoji Grid */}
          <div className="p-2 max-h-56 overflow-y-auto custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-white/30">
                {guildEmojis.length === 0 ? "No server emojis" : "No results"}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {filtered.map(emoji => (
                  <button
                    key={emoji.id}
                    type="button"
                    title={`:${emoji.name}:`}
                    onClick={() => { onSelect(emoji.id); setOpen(false); setSearch(""); }}
                    className="relative w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/[0.08] transition-all group"
                  >
                    <img
                      src={emoji.url}
                      alt={emoji.name}
                      className="w-6 h-6 object-contain"
                    />
                    {emoji.animated && (
                      <span className="absolute bottom-0.5 right-0.5 text-[7px] leading-none bg-violet-600/80 text-white rounded px-0.5 font-bold">GIF</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {guildEmojis.length > 0 && (
            <div className="px-3 py-1.5 border-t border-white/[0.05] text-[10px] text-white/20 text-center">
              {filtered.length} من {guildEmojis.length} إيموجي
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AutoReactPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "auto-react");

  const [channels, setChannels] = useState<string[]>([]);
  const [emojis, setEmojis] = useState<string[]>([]);
  const [newEmoji, setNewEmoji] = useState("");

  useEffect(() => {
    if (data) {
      setChannels(data.autoReactChannels ?? []);
      setEmojis(data.autoReactEmojis ?? []);
    }
  }, [data]);

  const guildChannels = data?._guild?.channels ?? [];
  const guildEmojis: GuildEmoji[] = data?._guild?.emojis ?? [];
  const getChannelName = (id: string) => guildChannels.find(c => c.id === id)?.name ?? id;
  const getEmojiById = (id: string) => guildEmojis.find(e => e.id === id);

  const addEmoji = (val: string) => {
    const v = val.trim();
    if (v && !emojis.includes(v)) setEmojis(em => [...em, v]);
  };

  const save = () => mutate.mutate({ autoReactChannels: channels, autoReactEmojis: emojis });

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-3 animate-fade-in-up">
        <Skeleton className="w-10 h-10 rounded-xl shimmer" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 shimmer" />
          <Skeleton className="h-4 w-64 shimmer" />
        </div>
      </div>
      <div className="grid gap-6">
        <Skeleton className="h-48 w-full rounded-2xl shimmer" />
        <Skeleton className="h-48 w-full rounded-2xl shimmer" />
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-[0_8px_20px_rgba(139,92,246,0.3)] glow-violet">
            <SmilePlus className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Auto-Reactions</h1>
            <p className="text-white/60">يتفاعل البوت تلقائياً على رسائل القنوات المختارة</p>
          </div>
        </div>
        <Button
          onClick={save}
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 active:scale-95 transition-all gap-2"
        >
          {mutate.isPending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {mutate.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Channels */}
        <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up delay-75">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-white">
              <Hash className="w-5 h-5 text-cyan-400" />
              قنوات Auto-Reactions
            </CardTitle>
            <CardDescription className="text-white/40">القنوات التي يتفاعل فيها البوت تلقائياً على كل رسالة</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ChannelSelect
              value=""
              onChange={v => { if (v && !channels.includes(v)) setChannels(c => [...c, v]); }}
              channels={guildChannels}
              placeholder="Add channel..."
              allowNone={false}
            />
            <div className="flex flex-wrap gap-2 pt-2">
              {channels.map(id => (
                <Badge
                  key={id}
                  className="badge-cyan py-1.5 px-3 gap-2 cursor-pointer hover:bg-red-500/20 hover:text-red-300 hover:border-red-500/30 transition-all group"
                  onClick={() => setChannels(c => c.filter(x => x !== id))}
                >
                  <Hash className="w-3 h-3 opacity-60" />
                  {getChannelName(id)}
                  <X className="w-3 h-3 opacity-40 group-hover:opacity-100" />
                </Badge>
              ))}
              {!channels.length && (
                <div className="w-full py-8 flex flex-col items-center justify-center text-center space-y-2">
                  <Hash className="w-8 h-8 text-white/10" />
                  <p className="text-sm text-white/30 font-medium">No channels added</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Emojis */}
        <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl animate-fade-in-up delay-150">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-white">
              <SmilePlus className="w-5 h-5 text-violet-400" />
              Reaction Emojis
            </CardTitle>
            <CardDescription className="text-white/40">الإيموجيات التي يستخدمها البوت للتفاعل — سيرفر أو عامة</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Input row */}
            <div className="flex gap-2">
              <Input
                placeholder="😂 or a global emoji..."
                value={newEmoji}
                onChange={e => setNewEmoji(e.target.value)}
                className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 placeholder:text-white/25 focus:border-violet-500/50 transition-all h-10"
                onKeyDown={e => { if (e.key === "Enter" && newEmoji.trim()) { addEmoji(newEmoji); setNewEmoji(""); } }}
              />
              <Button
                variant="outline"
                onClick={() => { if (newEmoji.trim()) { addEmoji(newEmoji); setNewEmoji(""); } }}
                className="rounded-xl border-white/[0.08] hover:bg-white/[0.05] h-10 w-10 p-0 flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
              </Button>
              {/* Server emoji picker */}
              <EmojiPicker
                guildEmojis={guildEmojis}
                onSelect={id => addEmoji(id)}
              />
            </div>

            {/* Added emojis list */}
            <div className="flex flex-wrap gap-2 pt-2">
              {emojis.map(emoji => {
                const gEmoji = getEmojiById(emoji);
                return (
                  <Badge
                    key={emoji}
                    className="badge-violet py-1 px-2.5 gap-2 cursor-pointer hover:bg-red-500/20 hover:border-red-500/30 transition-all group items-center"
                    onClick={() => setEmojis(em => em.filter(x => x !== emoji))}
                  >
                    {gEmoji ? (
                      <img
                        src={gEmoji.url}
                        alt={gEmoji.name}
                        title={`:${gEmoji.name}:`}
                        className="w-5 h-5 object-contain"
                      />
                    ) : (
                      <span className="text-base leading-none">{emoji}</span>
                    )}
                    {gEmoji && (
                      <span className="text-[10px] text-white/50 font-mono max-w-[60px] truncate">{gEmoji.name}</span>
                    )}
                    <X className="w-3 h-3 opacity-40 group-hover:opacity-100 flex-shrink-0" />
                  </Badge>
                );
              })}
              {!emojis.length && (
                <div className="w-full py-8 flex flex-col items-center justify-center text-center space-y-2">
                  <SmilePlus className="w-8 h-8 text-white/10" />
                  <p className="text-sm text-white/30 font-medium">No emojis added</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-sm text-white/60 animate-fade-in-up delay-200" dir="rtl">
        <div className="flex gap-3">
          <div className="mt-0.5 w-5 h-5 rounded-full bg-violet-500/10 flex items-center justify-center flex-shrink-0">
            <Plus className="w-3 h-3 text-violet-400" />
          </div>
          <div>
            <p className="font-semibold text-white mb-1">Note:</p>
            <p>البوت يتفاعل بجميع الإيموجيات المضافة على كل رسالة في القنوات المختارة. Server Emojis المتحركة (GIF) مدعومة.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
