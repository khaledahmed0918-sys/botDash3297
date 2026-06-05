import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate, apiFetch, type GuildEmoji } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect, RoleSelect } from "@/components/selects";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Smile, Plus, X, Trash2, Info, MessageSquare, Save,
  MousePointer2, Hash, RefreshCw, AlertCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type ReactRoles = Record<string, Record<string, string[]>>;

interface MessagePreview {
  id: string;
  content: string | null;
  authorName: string;
  authorAvatar: string;
  authorColor: string;
  embeds: Array<{
    title: string | null;
    description: string | null;
    color: number | null;
    image: string | null;
    thumbnail: string | null;
    fields: Array<{ name: string; value: string; inline: boolean }>;
    footer: string | null;
    author: string | null;
  }>;
  attachments: Array<{ url: string; name: string; contentType: string | null }>;
  createdAt: string;
}

function EmojiDisplay({ emojiKey, emojis }: { emojiKey: string; emojis: GuildEmoji[] }) {
  if (/^\d+$/.test(emojiKey)) {
    const emoji = emojis.find(e => e.id === emojiKey);
    const url = emoji?.url ?? `https://cdn.discordapp.com/emojis/${emojiKey}.png`;
    return <img src={url} alt={emoji?.name ?? emojiKey} className="w-8 h-8 object-contain" />;
  }
  return <span className="text-2xl leading-none">{emojiKey}</span>;
}

function EmojiPickerPopup({ emojis, onSelect }: { emojis: GuildEmoji[]; onSelect: (emoji: string) => void }) {
  const [search, setSearch] = useState("");
  const filtered = emojis.filter(e => !search || e.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="w-72 p-3 space-y-3">
      <Input
        placeholder="ابحث عن إيموجي..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="bg-white/[0.05] border-white/[0.1] text-white/90 h-8 text-sm rounded-lg"
        autoFocus
      />
      {emojis.length === 0 ? (
        <p className="text-center text-white/30 text-xs py-6">لا توجد إيموجيات مخصصة في السيرفر</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-white/30 text-xs py-6">لا نتائج</p>
      ) : (
        <div className="grid grid-cols-8 gap-0.5 max-h-52 overflow-y-auto pr-1">
          {filtered.map(e => (
            <button
              key={e.id}
              type="button"
              title={`:${e.name}:`}
              onClick={() => onSelect(`<${e.animated ? "a" : ""}:${e.name}:${e.id}>`)}
              className="w-8 h-8 rounded-md hover:bg-white/[0.1] flex items-center justify-center transition-all"
            >
              <img src={e.url} alt={e.name} className="w-6 h-6 object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MsgPreviewCard({ preview }: { preview: MessagePreview }) {
  const intToHex = (n: number | null) => n ? `#${n.toString(16).padStart(6, "0")}` : "#5865f2";
  const fmtDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("ar-SA", { dateStyle: "short", timeStyle: "short" });
    } catch { return ""; }
  };
  return (
    <div className="bg-[#1e1f22] rounded-xl p-3 border border-white/[0.06] space-y-2">
      <div className="flex items-center gap-2">
        <img
          src={preview.authorAvatar}
          className="w-6 h-6 rounded-full flex-shrink-0"
          alt={preview.authorName}
          onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
        <span className="text-[12px] font-bold truncate" style={{ color: preview.authorColor }}>
          {preview.authorName}
        </span>
        <span className="text-[10px] text-white/20 flex-shrink-0">{fmtDate(preview.createdAt)}</span>
      </div>
      {preview.content && (
        <div className="text-white/70 text-[12px] whitespace-pre-wrap leading-relaxed break-words">
          {preview.content.slice(0, 300)}{preview.content.length > 300 ? "..." : ""}
        </div>
      )}
      {preview.embeds.map((emb, i) => (
        <div key={i} className="rounded-r-lg overflow-hidden text-[11px]"
          style={{ borderLeft: `3px solid ${intToHex(emb.color)}`, background: "#2b2d31", padding: "8px 10px" }}>
          {emb.author && <div className="text-white/40 mb-1">{emb.author}</div>}
          {emb.title && <div className="font-bold text-white text-[12px] mb-1">{emb.title}</div>}
          {emb.description && (
            <div className="text-white/60 leading-relaxed">
              {emb.description.slice(0, 150)}{emb.description.length > 150 ? "..." : ""}
            </div>
          )}
          {emb.image && (
            <img src={emb.image} alt="" className="mt-1.5 max-w-full rounded max-h-20 object-contain" />
          )}
          {emb.footer && <div className="text-[9px] text-white/25 mt-1.5">{emb.footer}</div>}
        </div>
      ))}
      {preview.attachments.filter(a => a.contentType?.startsWith("image/")).map((a, i) => (
        <img key={i} src={a.url} alt={a.name} className="max-w-[160px] max-h-[100px] rounded object-cover" />
      ))}
    </div>
  );
}

export default function ReactRolesPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "react-roles");
  const { toast } = useToast();

  const [reactRoles, setReactRoles] = useState<ReactRoles>({});
  const [reactRoleChannels, setReactRoleChannels] = useState<Record<string, string>>({});
  const [newMsgId, setNewMsgId] = useState("");
  const [newChannelId, setNewChannelId] = useState("");
  const [newEmoji, setNewEmoji] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [activeMsgId, setActiveMsgId] = useState<string | null>(null);
  const [messagePreviews, setMessagePreviews] = useState<Record<string, MessagePreview | "loading" | "error">>({});
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  useEffect(() => {
    if (data?.reactRoles) setReactRoles(data.reactRoles);
    if ((data as any)?.reactRoleChannels) setReactRoleChannels((data as any).reactRoleChannels);
  }, [data]);

  const fetchPreview = (msgId: string, chId: string) => {
    if (messagePreviews[msgId] && messagePreviews[msgId] !== "error") return;
    setMessagePreviews(p => ({ ...p, [msgId]: "loading" }));
    apiFetch(`/api/guilds/${guildId}/message/${chId}/${msgId}`)
      .then(d => setMessagePreviews(p => ({ ...p, [msgId]: d as MessagePreview })))
      .catch(() => setMessagePreviews(p => ({ ...p, [msgId]: "error" })));
  };

  const roles = data?._guild?.roles?.filter(r => r.name !== "@everyone") ?? [];
  const serverEmojis: GuildEmoji[] = data?._guild?.emojis ?? [];
  const textChannels = (data?._guild?.channels ?? []).filter((c: any) => c.type === 0);

  const getRoleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
  const getRoleColor = (id: string) => {
    const r = roles.find(x => x.id === id);
    return r?.color ? `#${r.color.toString(16).padStart(6, "0")}` : "hsl(var(--muted))";
  };

  const addMessageEntry = () => {
    const trimId = newMsgId.trim();
    if (!trimId) { toast({ title: "خطأ", description: "أدخل معرف الرسالة", variant: "destructive" }); return; }
    if (!newChannelId) { toast({ title: "خطأ", description: "اختر القناة أولاً", variant: "destructive" }); return; }
    if (!reactRoles[trimId]) setReactRoles(rr => ({ ...rr, [trimId]: {} }));
    setReactRoleChannels(ch => ({ ...ch, [trimId]: newChannelId }));
    setActiveMsgId(trimId);
    fetchPreview(trimId, newChannelId);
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
    setNewEmoji("");
    setSelectedRole("");
    setEmojiPickerOpen(false);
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
    setReactRoleChannels(ch => { const n = { ...ch }; delete n[msgId]; return n; });
    if (activeMsgId === msgId) setActiveMsgId(null);
  };

  const handleSave = () => {
    mutate.mutate({ reactRoles, reactRoleChannels } as any);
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
      <Skeleton className="h-48 w-full rounded-2xl shimmer" />
      <Skeleton className="h-48 w-full rounded-2xl shimmer" />
    </div>
  );

  return (
    <div className="p-6 space-y-6 page-enter max-w-5xl">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-[0_8px_20px_rgba(99,102,241,0.3)]">
            <Smile className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">React-to-Role</h1>
            <p className="text-white/60 text-sm">توزيع الرتب تلقائياً عند التفاعل على رسالة معينة</p>
          </div>
        </div>
        <Button
          onClick={handleSave}
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 transition-all gap-2 h-10 px-6"
        >
          {mutate.isPending
            ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : <Save className="w-4 h-4" />}
          {mutate.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {/* Info */}
      <div className="flex gap-4 p-5 rounded-2xl bg-white/[0.02] border border-indigo-500/20 text-sm text-indigo-100/60 animate-fade-in-up shadow-sm">
        <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center flex-shrink-0 border border-indigo-500/20">
          <Info className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="space-y-1">
          <p className="font-bold text-white">كيفية الاستخدام:</p>
          <p className="leading-relaxed text-[13px]">
            اختر القناة، الصق معرف الرسالة، ثم حدد الإيموجي (من إيموجيات السيرفر أو unicode) والرتبة.
            عند الحفظ يضيف البوت الريأكشن تلقائياً ويمنح الرتبة للأعضاء عند التفاعل.
          </p>
        </div>
      </div>

      {/* Add new message */}
      <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up">
        <CardHeader className="pb-4 pt-5 px-6 border-b border-white/[0.04] bg-white/[0.01]">
          <CardTitle className="text-md flex items-center gap-2 text-white">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            إضافة رسالة جديدة
          </CardTitle>
          <CardDescription className="text-white/30 text-xs">
            اختر القناة التي تحتوي على الرسالة وأدخل معرفها
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-[10px] text-white/30 uppercase tracking-wider font-bold">القناة</div>
              <ChannelSelect
                channels={textChannels}
                value={newChannelId}
                onChange={setNewChannelId}
                placeholder="اختر القناة التي فيها الرسالة..."
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-[10px] text-white/30 uppercase tracking-wider font-bold">Message ID</div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MousePointer2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                  <Input
                    placeholder="1234567890..."
                    value={newMsgId}
                    onChange={e => setNewMsgId(e.target.value.replace(/\D/g, ""))}
                    className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 pr-10 font-mono text-sm focus:border-indigo-500/40"
                    onKeyDown={e => { if (e.key === "Enter") addMessageEntry(); }}
                    dir="ltr"
                  />
                </div>
                <Button
                  onClick={addMessageEntry}
                  className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-xl h-11 px-5 transition-all shrink-0"
                >
                  <Plus className="w-5 h-5 mr-1" />
                  <span>Add</span>
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Messages list */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-white/40 uppercase tracking-widest">Active Messages</h3>

        {Object.keys(reactRoles).length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center text-center space-y-4 bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08] animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/[0.05]">
              <Smile className="w-10 h-10 text-white/10" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-white/40">لا توجد رسائل مضافة</h3>
              <p className="text-sm text-white/20 max-w-xs mx-auto">ابدأ بإضافة رسالة وربطها بالتفاعلات أعلاه.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-5">
            {Object.entries(reactRoles).map(([msgId, emojiMap], index) => {
              const preview = messagePreviews[msgId];
              const channelId = reactRoleChannels[msgId];
              const channel = textChannels.find((c: any) => c.id === channelId);
              const isActive = activeMsgId === msgId;

              return (
                <Card
                  key={msgId}
                  className={`overflow-hidden transition-all duration-300 animate-fade-in-up bg-white/[0.02] border-white/[0.06] rounded-2xl ${isActive ? "ring-2 ring-indigo-500/20 border-indigo-500/30" : "hover:border-white/10"}`}
                  style={{ animationDelay: `${(index + 3) * 75}ms` }}
                >
                  {/* Card header */}
                  <CardHeader
                    className={`pb-4 pt-5 px-6 border-b transition-colors cursor-pointer ${isActive ? "bg-indigo-500/5 border-indigo-500/10" : "bg-transparent border-white/[0.04]"}`}
                    onClick={() => {
                      const next = isActive ? null : msgId;
                      setActiveMsgId(next);
                      if (next && channelId) fetchPreview(next, channelId);
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isActive ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "bg-white/[0.05] text-white/40"}`}>
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-mono font-bold text-white tracking-wider">{msgId}</span>
                            <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-400/20 text-[10px] py-0 px-2 h-4">
                              {Object.keys(emojiMap).length} إيموجي
                            </Badge>
                            {channel && (
                              <Badge className="bg-white/[0.04] text-white/35 border-white/[0.07] text-[10px] py-0 px-2 h-4 flex items-center gap-1">
                                <Hash className="w-2.5 h-2.5" />{channel.name}
                              </Badge>
                            )}
                          </div>
                          <p className="text-[10px] text-white/25 uppercase tracking-widest font-bold">Message ID</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost" size="icon"
                        className="rounded-xl h-9 w-9 text-white/10 hover:text-red-400 hover:bg-red-400/10"
                        onClick={e => { e.stopPropagation(); removeMessage(msgId); }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>

                  {isActive && (
                    <CardContent className="p-6 space-y-6 animate-fade-in">

                      {/* Message preview */}
                      {channelId && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label className="text-[10px] font-bold text-white/25 uppercase tracking-widest">
                              معاينة الرسالة
                            </Label>
                            {preview === "error" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMessagePreviews(p => { const n = { ...p }; delete n[msgId]; return n; });
                                  fetchPreview(msgId, channelId);
                                }}
                                className="text-[10px] text-white/30 hover:text-white/60 flex items-center gap-1 transition-all"
                              >
                                <RefreshCw className="w-3 h-3" /> إعادة المحاولة
                              </button>
                            )}
                          </div>
                          {!preview && (
                            <div className="text-white/20 text-xs py-2 italic">لم يتم تحميل الرسالة بعد</div>
                          )}
                          {preview === "loading" && (
                            <div className="flex items-center gap-2 text-white/30 text-xs py-3">
                              <div className="w-4 h-4 border-2 border-white/20 border-t-white/50 rounded-full animate-spin" />
                              جاري تحميل الرسالة...
                            </div>
                          )}
                          {preview === "error" && (
                            <div className="flex items-center gap-2 text-red-400/60 text-xs py-2 bg-red-500/5 border border-red-500/10 rounded-xl px-3">
                              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                              تعذر تحميل الرسالة — تأكد أن البوت في القناة والمعرف صحيح
                            </div>
                          )}
                          {preview && preview !== "loading" && preview !== "error" && (
                            <MsgPreviewCard preview={preview as MessagePreview} />
                          )}
                        </div>
                      )}

                      {/* Current emoji-role pairs */}
                      <div className="space-y-3">
                        <Label className="text-[10px] font-bold text-white/25 uppercase tracking-widest">
                          الروابط الحالية
                        </Label>
                        {Object.entries(emojiMap).length > 0 ? (
                          <div className="grid gap-2">
                            {Object.entries(emojiMap).map(([emoji, roleIds]) => (
                              <div key={emoji} className="flex items-center gap-4 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.1] transition-all">
                                <div className="w-12 h-12 rounded-xl bg-black/20 flex items-center justify-center shadow-inner border border-white/[0.05] flex-shrink-0">
                                  <EmojiDisplay emojiKey={emoji} emojis={serverEmojis} />
                                </div>
                                <div className="flex-1 flex flex-wrap gap-2 min-w-0">
                                  {roleIds.map(rid => (
                                    <Badge
                                      key={rid}
                                      className="group py-1.5 px-3 gap-2 rounded-xl bg-white/[0.02] border border-white/[0.08] hover:border-red-500/30 hover:bg-red-500/5 transition-all cursor-pointer"
                                      onClick={() => removeRoleFromEmoji(msgId, emoji, rid)}
                                    >
                                      <div className="w-2 h-2 rounded-full flex-shrink-0"
                                        style={{ backgroundColor: getRoleColor(rid), boxShadow: `0 0 6px ${getRoleColor(rid)}88` }} />
                                      <span className="text-xs font-bold text-white/80 group-hover:text-red-400 truncate max-w-[120px]">
                                        {getRoleName(rid)}
                                      </span>
                                      <X className="w-3 h-3 text-white/20 group-hover:text-red-400 transition-all flex-shrink-0" />
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="py-8 text-center bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                            <p className="text-white/20 text-xs">لم يتم ربط أي إيموجي بهذه الرسالة بعد</p>
                          </div>
                        )}
                      </div>

                      {/* Add new emoji-role */}
                      <div className="pt-5 border-t border-white/[0.05] space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider">إضافة رابط جديد</h4>
                        </div>
                        <div className="flex gap-3 flex-wrap">

                          {/* Emoji input + picker */}
                          <div className="relative w-44">
                            <Input
                              placeholder="😊 أو اختر←"
                              value={newEmoji}
                              onChange={e => setNewEmoji(e.target.value)}
                              className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 pr-3 pl-10 text-center text-lg shadow-inner focus:border-indigo-500/40"
                              dir="ltr"
                            />
                            <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 flex items-center justify-center transition-all"
                                  title="اختر من إيموجيات السيرفر"
                                >
                                  <Smile className="w-4 h-4 text-indigo-400" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent
                                side="top"
                                align="start"
                                className="p-0 bg-[#1a1b1f] border-white/[0.08] shadow-2xl rounded-2xl"
                              >
                                <EmojiPickerPopup
                                  emojis={serverEmojis}
                                  onSelect={e => { setNewEmoji(e); setEmojiPickerOpen(false); }}
                                />
                              </PopoverContent>
                            </Popover>
                            <div className="absolute -top-2 right-2 bg-indigo-600 text-[8px] px-1.5 rounded uppercase font-bold text-white leading-4">
                              Emoji
                            </div>
                          </div>

                          {/* Role select */}
                          <div className="relative flex-1 min-w-[200px]">
                            <RoleSelect
                              value={selectedRole}
                              onChange={v => setSelectedRole(v)}
                              roles={roles}
                              placeholder="اختر الرتبة..."
                              allowNone={false}
                            />
                            <div className="absolute -top-2 right-2 bg-indigo-600 text-[8px] px-1.5 rounded uppercase font-bold text-white leading-4">
                              Role
                            </div>
                          </div>

                          <Button
                            onClick={addEmojiRole}
                            className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-xl h-11 px-6 transition-all font-bold"
                          >
                            <Plus className="w-4 h-4 ml-1.5" />
                            ربط
                          </Button>
                        </div>
                        <p className="text-[10px] text-white/20">
                          💡 يمكنك كتابة إيموجي unicode مباشرة، أو اختيار إيموجي السيرفر من الزر الأزرق
                        </p>
                      </div>

                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
