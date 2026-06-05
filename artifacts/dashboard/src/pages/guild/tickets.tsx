import { useState, useRef, useEffect } from "react";
import { useParams } from "wouter";
import { useFullGuildData, useGuildMutate, apiFetch } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelSelect, RoleSelect, type GuildRole } from "@/components/selects";
import {
  Ticket, Plus, Trash2, Trophy, Hash, Folder, Image, Users, Lock,
  Settings2, Save, ChevronRight, MessageSquare, MousePointerClick,
  Send, Inbox, RefreshCw, Upload, X, FileText, AlertCircle, CheckCircle2,
  ChevronDown, ShieldCheck, Bell,
} from "lucide-react";

const uid = () => Math.random().toString(36).slice(2, 10);

interface TicketCategory {
  id: string;
  name: string;
  emoji?: string;
  categoryId?: string;
  staffRoleIds?: string[];
  channelNameFormat?: string;
  pingUser?: boolean;
  pingRoleIds?: string[];
  userPermissions?: string[];
  staffPermissions?: string[];
  claimButtonLabel?: string;
  claimButtonColor?: string;
  closeButtonLabel?: string;
  closeButtonColor?: string;
  openedEmbedTitle?: string;
  openedEmbedDescription?: string;
  logChannelId?: string;
  topic?: string;
}

interface FormState {
  staffRoleId: string;
  logChannelId: string;
  categoryId: string;
  receptionChannelId: string;
  messageStyle: "embed" | "plain";
  openStyle: "buttons" | "select_menu";
  ticketImage: string;
  receptionEmbedTitle: string;
  receptionEmbedDescription: string;
  openedEmbedTitle: string;
  openedEmbedDescription: string;
  claimButtonLabel: string;
  claimButtonColor: string;
  closeButtonLabel: string;
  closeButtonColor: string;
  categories: TicketCategory[];
  blockedUsers: string[];
}

const BTN_COLOR_OPTIONS = [
  { value: "Primary",   label: "Blue",  bg: "bg-[#5865f2]", ring: "ring-[#5865f2]" },
  { value: "Secondary", label: "Grey",  bg: "bg-[#4e5058]", ring: "ring-[#4e5058]" },
  { value: "Success",   label: "Green", bg: "bg-[#248046]", ring: "ring-[#248046]" },
  { value: "Danger",    label: "Red",   bg: "bg-[#da373c]", ring: "ring-[#da373c]" },
];
const BTN_BG: Record<string, string> = {
  Primary: "#5865f2", Secondary: "#4e5058", Success: "#248046", Danger: "#da373c",
};

const AVAILABLE_PERMS = [
  { key: "ViewChannel",        label: "View Channel" },
  { key: "SendMessages",       label: "Send Messages" },
  { key: "ReadMessageHistory", label: "Read History" },
  { key: "AttachFiles",        label: "Attach Files" },
  { key: "AddReactions",       label: "Add Reactions" },
  { key: "UseExternalEmojis",  label: "External Emojis" },
  { key: "EmbedLinks",         label: "Embed Links" },
  { key: "ManageMessages",     label: "Manage Messages" },
];

const TABS = [
  { id: "settings",   label: "Settings",       icon: Settings2 },
  { id: "reception",  label: "Reception",      icon: Inbox },
  { id: "messages",   label: "Ticket Message", icon: MessageSquare },
  { id: "buttons",    label: "Buttons",        icon: MousePointerClick },
  { id: "categories", label: "Categories",     icon: Folder },
  { id: "blocked",    label: "Blocked",        icon: Lock },
  { id: "points",     label: "Points",         icon: Trophy },
] as const;
type TabId = typeof TABS[number]["id"];

/* ─── Helpers ─────────────────────────────────────────────── */
function FloatField({ label, value, onChange, placeholder, dir = "rtl" }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; dir?: "ltr" | "rtl";
}) {
  return (
    <div className="relative pt-2">
      <div className="absolute right-3 -top-1 px-1 bg-[#0d0d0f] text-[9px] text-white/40 font-semibold uppercase tracking-wider">{label}</div>
      <Input
        dir={dir}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-10 text-sm focus:border-violet-500/40"
      />
    </div>
  );
}

function BtnColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {BTN_COLOR_OPTIONS.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`w-8 h-8 rounded-full ${opt.bg} transition-all shadow-md ${value === opt.value ? `ring-2 ring-offset-2 ring-offset-[#0d0d0f] ${opt.ring} scale-110` : "opacity-60 hover:opacity-100"}`}
          title={opt.label}
          type="button"
        />
      ))}
    </div>
  );
}

function PermChecks({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (key: string) =>
    onChange(value.includes(key) ? value.filter(k => k !== key) : [...value, key]);
  return (
    <div className="flex flex-wrap gap-2">
      {AVAILABLE_PERMS.map(p => (
        <button
          key={p.key}
          type="button"
          onClick={() => toggle(p.key)}
          className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition-all ${
            value.includes(p.key)
              ? "bg-violet-500/20 border-violet-500/40 text-violet-300"
              : "bg-white/[0.02] border-white/[0.06] text-white/30 hover:border-white/20"
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

/* ─── Reception Preview ──────────────────────────────────── */
function ReceptionPreview({ ts, botName, botAvatarUrl }: {
  ts: FormState; botName: string; botAvatarUrl: string | null;
}) {
  const btns = ts.categories.slice(0, 10);
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-[#0f0f11] rounded-2xl p-4 border border-white/[0.07] shadow-2xl">
        <div className="flex items-center gap-2 mb-3">
          {botAvatarUrl ? <img src={botAvatarUrl} className="w-7 h-7 rounded-full" alt={botName} />
            : <div className="w-7 h-7 rounded-full bg-[#5865f2] flex items-center justify-center text-white text-xs font-bold">{botName[0]?.toUpperCase()}</div>}
          <span className="text-white/90 text-[13px] font-bold">{botName}</span>
          <span className="bg-[#5865f2] text-white text-[9px] px-1.5 py-0.5 rounded font-bold">BOT</span>
        </div>
        {ts.messageStyle === "plain" ? (
          <div className="text-white/80 text-[13px] leading-relaxed whitespace-pre-wrap">
            <strong>{ts.receptionEmbedTitle || "🎫 فتح تذكرة دعم"}</strong>
            {"\n"}{ts.receptionEmbedDescription || "اختر نوع التذكرة..."}
          </div>
        ) : (
          <div className="bg-[#2b2d31] border-l-4 border-[#5865f2] rounded-r-xl overflow-hidden">
            {ts.ticketImage && <img src={ts.ticketImage} alt="" className="w-full h-28 object-cover opacity-90" />}
            <div className="px-4 py-3">
              <div className="font-bold text-white text-[14px] mb-1">{ts.receptionEmbedTitle || "🎫 فتح تذكرة دعم"}</div>
              <div className="text-white/60 text-[12px] leading-relaxed">{ts.receptionEmbedDescription || "اختر نوع التذكرة..."}</div>
            </div>
          </div>
        )}
        {ts.openStyle === "buttons" ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {btns.length > 0 ? btns.map(cat => (
              <div key={cat.id} className="bg-[#4e5058] text-white text-[11px] py-1.5 px-3 rounded-md flex items-center gap-1.5 font-medium shadow-sm cursor-default">
                <span>{cat.emoji || "🎫"}</span>
                <span className="truncate max-w-[80px]">{cat.name}</span>
              </div>
            )) : <div className="text-white/20 text-[11px] py-2">أضف فئات لعرضها كأزرار</div>}
          </div>
        ) : (
          <div className="mt-3">
            <div className="bg-[#2b2d31] border border-white/[0.08] rounded-lg px-3 py-2 text-white/40 text-[12px] flex items-center justify-between">
              <span>{btns.length > 0 ? "🎫 اختر نوع التذكرة..." : "أضف فئات لعرضها في القائمة"}</span>
              <span>▼</span>
            </div>
          </div>
        )}
      </div>
      <div className="bg-[#0f0f11] rounded-2xl p-4 border border-white/[0.07] shadow-2xl">
        <div className="text-[10px] text-white/30 uppercase tracking-widest mb-3 font-bold">Preview — Ticket Open Message</div>
        <div className="flex items-center gap-2 mb-3">
          {botAvatarUrl ? <img src={botAvatarUrl} className="w-7 h-7 rounded-full" alt={botName} />
            : <div className="w-7 h-7 rounded-full bg-[#5865f2] flex items-center justify-center text-white text-xs font-bold">{botName[0]?.toUpperCase()}</div>}
          <span className="text-white/90 text-[13px] font-bold">{botName}</span>
          <span className="bg-[#5865f2] text-white text-[9px] px-1.5 py-0.5 rounded font-bold">BOT</span>
        </div>
        {ts.messageStyle === "embed" && (
          <div className="bg-[#2b2d31] border-l-4 border-[#5865f2] rounded-r-xl px-4 py-3 text-[13px] mb-3">
            <div className="font-bold text-white mb-1">{ts.openedEmbedTitle || "🎫 Ticket — Category"}</div>
            <div className="text-white/60 text-[12px]">{ts.openedEmbedDescription || "مرحباً! اشرح مشكلتك..."}</div>
          </div>
        )}
        <div className="flex gap-2">
          <div className="text-white text-[11px] py-1.5 px-4 rounded-md font-medium shadow-sm"
            style={{ background: BTN_BG[ts.claimButtonColor || "Primary"] ?? BTN_BG.Primary }}>
            {ts.claimButtonLabel || "✋ Claim"}
          </div>
          <div className="text-white text-[11px] py-1.5 px-4 rounded-md font-medium shadow-sm"
            style={{ background: BTN_BG[ts.closeButtonColor || "Danger"] ?? BTN_BG.Danger }}>
            {ts.closeButtonLabel || "🔒 Close"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Per-Category Editor ─────────────────────────────────── */
function CategoryEditor({
  cat, idx, roles, channels, onChange, onDelete,
}: {
  cat: TicketCategory;
  idx: number;
  roles: GuildRole[];
  channels: Array<{ id: string; name: string; type: number }>;
  onChange: (updates: Partial<TicketCategory>) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [addStaff, setAddStaff] = useState("");
  const [addPing, setAddPing] = useState("");

  const staffRoleIds = cat.staffRoleIds ?? [];
  const pingRoleIds = cat.pingRoleIds ?? [];
  const userPerms = cat.userPermissions ?? [];
  const staffPerms = cat.staffPermissions ?? [];

  const folders = channels.filter(c => c.type === 4);
  const textChannels = channels.filter(c => c.type === 0);

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-white/[0.03] transition-all"
        onClick={() => setOpen(o => !o)}>
        <div className="flex items-center gap-3">
          <span className="text-2xl">{cat.emoji || "🎫"}</span>
          <div>
            <div className="font-bold text-white text-sm">{cat.name}</div>
            <div className="text-[10px] text-white/25 uppercase tracking-wider">Category #{idx + 1}
              {staffRoleIds.length > 0 && <span className="ml-2 text-indigo-400/70">· {staffRoleIds.length} staff role{staffRoleIds.length > 1 ? "s" : ""}</span>}
              {cat.categoryId && <span className="ml-2 text-green-400/70">· folder set</span>}
              {cat.channelNameFormat && <span className="ml-2 text-amber-400/70">· custom name</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon"
            className="h-7 w-7 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
            onClick={e => { e.stopPropagation(); onDelete(); }}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
          <ChevronDown className={`w-4 h-4 text-white/30 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </div>
      </div>

      {/* Expanded settings */}
      {open && (
        <div className="border-t border-white/[0.05] divide-y divide-white/[0.04]">

          {/* ── Section 1: Channel Settings ── */}
          <div className="px-5 py-4 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <Folder className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Channel Settings</span>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">Discord Category (Folder)</div>
              <ChannelSelect
                channels={folders}
                value={cat.categoryId ?? ""}
                onChange={v => onChange({ categoryId: v || undefined })}
                placeholder="Inherit from global setting..."
              />
              <p className="text-[10px] text-white/25">الفئة/Folder التي تنفتح فيها تذاكر هذا النوع (يرث الإعداد العام إذا تُرك فارغاً)</p>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">Channel Name Format</div>
              <Input
                dir="ltr"
                placeholder="e.g., ticket-{username} or support-{displayName}"
                value={cat.channelNameFormat ?? ""}
                onChange={e => onChange({ channelNameFormat: e.target.value || undefined })}
                className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-xs focus:border-indigo-500/40"
              />
              <div className="flex flex-wrap gap-1.5">
                {["{username}", "{displayName}", "{id}", "{category}"].map(v => (
                  <button key={v} type="button"
                    onClick={() => onChange({ channelNameFormat: (cat.channelNameFormat ?? "ticket-") + v })}
                    className="text-[9px] bg-white/[0.04] border border-white/[0.07] rounded px-2 py-1 text-white/40 hover:text-white/70 hover:border-white/20 font-mono transition-all">
                    {v}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-white/25">متغيرات: username, displayName, id, category — مثال: <code className="bg-black/30 px-1 rounded">ticket-{"{username}"}</code></p>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">موضوع القناة (Topic)</div>
              <Input
                placeholder={`Ticket channel topic for "${cat.name}"...`}
                value={cat.topic ?? ""}
                onChange={e => onChange({ topic: e.target.value || undefined })}
                className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-xs focus:border-indigo-500/40"
              />
            </div>
          </div>

          {/* ── Section 2: Staff & Permissions ── */}
          <div className="px-5 py-4 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Staff & Permissions</span>
            </div>

            {/* Staff roles */}
            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">رتب الستاف (يمكنهم الاستلام والإغلاق)</div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {staffRoleIds.map(rid => {
                  const role = roles.find(r => r.id === rid);
                  return (
                    <div key={rid} className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2 py-1">
                      <span className="text-emerald-400 text-[11px] font-bold">{role?.name ?? rid}</span>
                      <button type="button" onClick={() => onChange({ staffRoleIds: staffRoleIds.filter(x => x !== rid) })}
                        className="text-white/30 hover:text-red-400 ml-1">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <RoleSelect
                    roles={roles.filter(r => !staffRoleIds.includes(r.id))}
                    value={addStaff}
                    onChange={setAddStaff}
                    placeholder="Add staff role..."
                  />
                </div>
                <Button type="button" size="icon"
                  className="bg-emerald-600/80 hover:bg-emerald-600 rounded-xl h-10 w-10"
                  onClick={() => { if (addStaff && !staffRoleIds.includes(addStaff)) { onChange({ staffRoleIds: [...staffRoleIds, addStaff] }); setAddStaff(""); } }}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-[10px] text-white/25">فارغ = يرث رتبة الستاف العامة من الإعدادات</p>
            </div>

            {/* User permissions */}
            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">صلاحيات فاتح التذكرة</div>
              <PermChecks value={userPerms} onChange={v => onChange({ userPermissions: v.length ? v : undefined })} />
              <p className="text-[10px] text-white/25">فارغ = الافتراضي (View, Send, Read History, Attach Files, Embed Links)</p>
            </div>

            {/* Staff permissions */}
            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">صلاحيات الستاف في التذكرة</div>
              <PermChecks value={staffPerms} onChange={v => onChange({ staffPermissions: v.length ? v : undefined })} />
              <p className="text-[10px] text-white/25">فارغ = الافتراضي (View, Send, Read History, Attach Files, Embed Links, Manage Messages)</p>
            </div>
          </div>

          {/* ── Section 3: Ping / Message ── */}
          <div className="px-5 py-4 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Ping & Message</span>
            </div>

            {/* Ping user toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div>
                <div className="text-sm font-semibold text-white/80">منشن فاتح التذكرة</div>
                <div className="text-[11px] text-white/30">يُذكر الشخص في أول رسالة التذكرة</div>
              </div>
              <button type="button"
                onClick={() => onChange({ pingUser: !(cat.pingUser !== false) })}
                className={`w-12 h-6 rounded-full border transition-all relative ${cat.pingUser !== false ? "bg-amber-500/30 border-amber-500/50" : "bg-white/[0.05] border-white/[0.08]"}`}>
                <div className={`w-4 h-4 rounded-full absolute top-0.5 transition-all ${cat.pingUser !== false ? "bg-amber-400 left-7" : "bg-white/30 left-1"}`} />
              </button>
            </div>

            {/* Ping roles */}
            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">رتب يتم منشنتها عند فتح التذكرة</div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {pingRoleIds.map(rid => {
                  const role = roles.find(r => r.id === rid);
                  return (
                    <div key={rid} className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2 py-1">
                      <span className="text-amber-400 text-[11px] font-bold">{role?.name ?? rid}</span>
                      <button type="button" onClick={() => onChange({ pingRoleIds: pingRoleIds.filter(x => x !== rid) })}
                        className="text-white/30 hover:text-red-400 ml-1">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <RoleSelect
                    roles={roles.filter(r => !pingRoleIds.includes(r.id))}
                    value={addPing}
                    onChange={setAddPing}
                    placeholder="Add role to ping..."
                  />
                </div>
                <Button type="button" size="icon"
                  className="bg-amber-600/80 hover:bg-amber-600 rounded-xl h-10 w-10"
                  onClick={() => { if (addPing && !pingRoleIds.includes(addPing)) { onChange({ pingRoleIds: [...pingRoleIds, addPing] }); setAddPing(""); } }}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-[10px] text-white/25">فارغ = يستخدم رتب الستاف المحددة أعلاه (أو الإعداد العام)</p>
            </div>

            {/* Ticket message */}
            <div className="space-y-3 pt-1">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">رسالة فتح التذكرة لهذه الفئة</div>
              <FloatField
                label="العنوان"
                value={cat.openedEmbedTitle ?? ""}
                onChange={v => onChange({ openedEmbedTitle: v || undefined })}
                placeholder={`e.g., 🎫 ${cat.name} Ticket`}
              />
              <div className="relative pt-2">
                <div className="absolute right-3 -top-1 px-1 bg-[#0d0d0f] text-[9px] text-white/40 font-semibold uppercase tracking-wider">الوصف</div>
                <Textarea
                  placeholder="مرحباً! اشرح مشكلتك وسيتواصل معك فريق الدعم قريباً."
                  value={cat.openedEmbedDescription ?? ""}
                  onChange={e => onChange({ openedEmbedDescription: e.target.value || undefined })}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 text-sm focus:border-amber-500/40 resize-none min-h-[70px]"
                />
              </div>
              <p className="text-[10px] text-white/25">فارغ = يستخدم الرسالة العامة من تبويب "Ticket Message"</p>
            </div>

            {/* Log channel */}
            <div className="space-y-2">
              <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">قناة السجل لهذه الفئة</div>
              <ChannelSelect
                channels={textChannels}
                value={cat.logChannelId ?? ""}
                onChange={v => onChange({ logChannelId: v || undefined })}
                placeholder="Inherit from global log channel..."
              />
              <p className="text-[10px] text-white/25">فارغ = يرث قناة السجل العامة</p>
            </div>
          </div>

          {/* ── Section 4: Buttons ── */}
          <div className="px-5 py-4 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <MousePointerClick className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Buttons لهذه الفئة</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Claim button */}
              <div className="space-y-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-blue-400" />
                  <span className="text-[10px] font-bold text-white/40 uppercase">Claim</span>
                </div>
                <Input
                  placeholder="Inherit global..."
                  value={cat.claimButtonLabel ?? ""}
                  onChange={e => onChange({ claimButtonLabel: e.target.value || undefined })}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-xs focus:border-blue-500/40"
                />
                <BtnColorPicker
                  value={cat.claimButtonColor ?? ""}
                  onChange={v => onChange({ claimButtonColor: v === cat.claimButtonColor ? undefined : v })}
                />
                {cat.claimButtonLabel && (
                  <div className="inline-flex items-center text-white text-[11px] py-1 px-3 rounded-md font-medium"
                    style={{ background: BTN_BG[cat.claimButtonColor ?? "Primary"] }}>
                    {cat.claimButtonLabel}
                  </div>
                )}
              </div>

              {/* Close button */}
              <div className="space-y-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="text-[10px] font-bold text-white/40 uppercase">Close</span>
                </div>
                <Input
                  placeholder="Inherit global..."
                  value={cat.closeButtonLabel ?? ""}
                  onChange={e => onChange({ closeButtonLabel: e.target.value || undefined })}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-xs focus:border-red-500/40"
                />
                <BtnColorPicker
                  value={cat.closeButtonColor ?? ""}
                  onChange={v => onChange({ closeButtonColor: v === cat.closeButtonColor ? undefined : v })}
                />
                {cat.closeButtonLabel && (
                  <div className="inline-flex items-center text-white text-[11px] py-1 px-3 rounded-md font-medium"
                    style={{ background: BTN_BG[cat.closeButtonColor ?? "Danger"] }}>
                    {cat.closeButtonLabel}
                  </div>
                )}
              </div>
            </div>
            <p className="text-[10px] text-white/25">فارغ = يرث الإعدادات العامة من تبويب "Buttons"</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════════ */
export default function TicketsPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const { data, isLoading, error } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "tickets");
  const [activeTab, setActiveTab] = useState<TabId>("settings");
  const [newBlocked, setNewBlocked] = useState("");
  const [newCat, setNewCat] = useState({ name: "", emoji: "🎫" });
  const [sendStatus, setSendStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [sendError, setSendError] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>({
    staffRoleId: "", logChannelId: "", categoryId: "", receptionChannelId: "",
    messageStyle: "embed", openStyle: "select_menu",
    ticketImage: "", receptionEmbedTitle: "", receptionEmbedDescription: "",
    openedEmbedTitle: "", openedEmbedDescription: "",
    claimButtonLabel: "", claimButtonColor: "Primary",
    closeButtonLabel: "", closeButtonColor: "Danger",
    categories: [], blockedUsers: [],
  });

  useEffect(() => {
    if (!data) return;
    const ts = data.ticketSettings ?? {};
    setForm({
      staffRoleId: ts.staffRoleId ?? "",
      logChannelId: ts.logChannelId ?? "",
      categoryId: ts.categoryId ?? "",
      receptionChannelId: ts.receptionChannelId ?? "",
      messageStyle: ts.messageStyle ?? "embed",
      openStyle: ts.openStyle ?? "select_menu",
      ticketImage: ts.ticketImage ?? "",
      receptionEmbedTitle: ts.receptionEmbedTitle ?? "",
      receptionEmbedDescription: ts.receptionEmbedDescription ?? "",
      openedEmbedTitle: ts.openedEmbedTitle ?? "",
      openedEmbedDescription: ts.openedEmbedDescription ?? "",
      claimButtonLabel: ts.claimButtonLabel ?? "",
      claimButtonColor: ts.claimButtonColor ?? "Primary",
      closeButtonLabel: ts.closeButtonLabel ?? "",
      closeButtonColor: ts.closeButtonColor ?? "Danger",
      categories: ((ts.categories ?? []) as any[]).map((cat: any) => ({
        id: cat.id as string,
        name: cat.name as string,
        emoji: (cat.emoji as string | undefined) ?? "",
        staffRoleIds: (cat.staffRoleIds as string[] | undefined) ?? [],
        pingUser: cat.pingUser !== false,
        pingRoleIds: (cat.pingRoleIds as string[] | undefined) ?? [],
        userPermissions: (cat.userPermissions as string[] | undefined) ?? [],
        staffPermissions: (cat.staffPermissions as string[] | undefined) ?? [],
        claimButtonLabel: (cat.claimButtonLabel as string | undefined) ?? "",
        claimButtonColor: (cat.claimButtonColor as string | undefined) ?? "",
        closeButtonLabel: (cat.closeButtonLabel as string | undefined) ?? "",
        closeButtonColor: (cat.closeButtonColor as string | undefined) ?? "",
        openedEmbedTitle: (cat.openedEmbedTitle as string | undefined) ?? "",
        openedEmbedDescription: (cat.openedEmbedDescription as string | undefined) ?? "",
        logChannelId: (cat.logChannelId as string | undefined) ?? "",
        categoryId: (cat.categoryId as string | undefined) ?? "",
        channelNameFormat: (cat.channelNameFormat as string | undefined) ?? "",
        topic: (cat.topic as string | undefined) ?? ((ts.categoryTopics ?? {}) as Record<string, string>)[cat.name] ?? "",
      })) as TicketCategory[],
      blockedUsers: ts.blockedUsers ?? [],
    });
  }, [data]);

  if (isLoading) return (
    <div className="max-w-4xl mx-auto p-8 space-y-4">
      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl bg-white/[0.04]" />)}
    </div>
  );
  if (error || !data) return (
    <div className="max-w-4xl mx-auto p-8 text-center">
      <div className="text-red-400 font-bold">Failed to load ticket settings</div>
    </div>
  );

  const channels = data._guild?.channels ?? [];
  const roles = data._guild?.roles ?? [];
  const claimPoints = data.ticketSettings?.claimPoints ?? {};
  const sortedPoints = Object.entries(claimPoints as Record<string, number>).sort(([, a], [, b]) => b - a);
  const botName = data._botInfo?.username ?? data.botUsername ?? "البوت";
  const botAvatarUrl = data._botInfo?.avatar
    ? `https://cdn.discordapp.com/avatars/${data._botInfo.id}/${data._botInfo.avatar}.png`
    : data.botAvatarPath ?? null;

  const updateCat = (id: string, updates: Partial<TicketCategory>) =>
    setForm(f => ({ ...f, categories: f.categories.map(c => c.id === id ? { ...c, ...updates } : c) }));

  const cleanCat = (cat: TicketCategory) => ({
    id: cat.id,
    name: cat.name,
    emoji: cat.emoji || undefined,
    categoryId: cat.categoryId || undefined,
    staffRoleIds: cat.staffRoleIds?.length ? cat.staffRoleIds : undefined,
    channelNameFormat: cat.channelNameFormat || undefined,
    pingUser: cat.pingUser !== false ? undefined : false,
    pingRoleIds: cat.pingRoleIds?.length ? cat.pingRoleIds : undefined,
    userPermissions: cat.userPermissions?.length ? cat.userPermissions : undefined,
    staffPermissions: cat.staffPermissions?.length ? cat.staffPermissions : undefined,
    claimButtonLabel: cat.claimButtonLabel || undefined,
    claimButtonColor: cat.claimButtonColor || undefined,
    closeButtonLabel: cat.closeButtonLabel || undefined,
    closeButtonColor: cat.closeButtonColor || undefined,
    openedEmbedTitle: cat.openedEmbedTitle || undefined,
    openedEmbedDescription: cat.openedEmbedDescription || undefined,
    logChannelId: cat.logChannelId || undefined,
    topic: cat.topic || undefined,
  });

  const handleSave = () => {
    mutate.mutate({
      ticketSettings: {
        staffRoleId: form.staffRoleId || null,
        logChannelId: form.logChannelId || null,
        categoryId: form.categoryId || null,
        receptionChannelId: form.receptionChannelId || null,
        messageStyle: form.messageStyle,
        openStyle: form.openStyle,
        ticketImage: form.ticketImage || null,
        receptionEmbedTitle: form.receptionEmbedTitle || null,
        receptionEmbedDescription: form.receptionEmbedDescription || null,
        openedEmbedTitle: form.openedEmbedTitle || null,
        openedEmbedDescription: form.openedEmbedDescription || null,
        claimButtonLabel: form.claimButtonLabel || null,
        claimButtonColor: form.claimButtonColor || null,
        closeButtonLabel: form.closeButtonLabel || null,
        closeButtonColor: form.closeButtonColor || null,
        categories: form.categories.map(cleanCat),
        blockedUsers: form.blockedUsers,
      },
    });
  };

  const handleSendReception = async () => {
    setSendStatus("loading");
    setSendError("");
    try {
      await apiFetch(`/api/guilds/${guildId}/send-reception-message`, { method: "POST" });
      setSendStatus("ok");
      setTimeout(() => setSendStatus("idle"), 3000);
    } catch (e: any) {
      setSendStatus("error");
      setSendError(e?.message ?? "حدث خطأ");
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImg(true);
    try {
      const buf = await file.arrayBuffer();
      const csrfToken = document.cookie.match(/csrf_token=([^;]+)/)?.[1] ?? "";
      const authHeader = `Bearer ${localStorage.getItem("auth_token") ?? ""}`;
      const res = await fetch(`/api/guilds/${guildId}/ticket-image-upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-CSRF-Token": csrfToken,
          Authorization: authHeader,
        },
        body: buf,
      });
      const json = await res.json();
      if (json.url) setForm(f => ({ ...f, ticketImage: json.url }));
    } catch { }
    setUploadingImg(false);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <Ticket className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Ticket System</h1>
            <p className="text-white/40 text-xs">إدارة شاملة لنظام دعم التذاكر · أمر الإرسال: <code className="bg-white/5 px-1 rounded">!tsend</code></p>
          </div>
        </div>
        <Button onClick={handleSave} disabled={mutate.isPending}
          className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl h-10 px-5 font-bold shadow-lg shadow-indigo-500/20 transition-all gap-2">
          <Save className="w-4 h-4" />
          {mutate.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {mutate.isSuccess && (
        <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-green-400 text-sm flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4" /> Saved successfully
        </div>
      )}
      {mutate.isError && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> Save failed. Try again.
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap bg-white/[0.02] border border-white/[0.06] rounded-2xl p-1.5 animate-fade-in-up">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all flex-1 justify-center min-w-0 ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.04]"
              }`}>
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="xl:grid xl:grid-cols-3 xl:gap-6">
        <div className="xl:col-span-2 space-y-6">

          {/* ── Settings ──────────────────────────────────────────── */}
          {activeTab === "settings" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-indigo-400" />
                    General Settings
                  </CardTitle>
                  <CardDescription className="text-white/40">الإعدادات الافتراضية — تُطبق على جميع الفئات ما لم يُحدد غيرها لكل فئة</CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6 space-y-5">
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">رتبة الستاف الافتراضية</div>
                    <RoleSelect roles={roles} value={form.staffRoleId}
                      onChange={v => setForm(f => ({ ...f, staffRoleId: v }))}
                      placeholder="Select default staff role..." />
                    <p className="text-[11px] text-white/25">الرتبة الافتراضية التي تستطيع Claim وClose التذاكر — يمكن تخصيصها لكل فئة</p>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">قناة السجل الافتراضية</div>
                    <ChannelSelect channels={channels.filter((c: any) => c.type === 0)} value={form.logChannelId}
                      onChange={v => setForm(f => ({ ...f, logChannelId: v }))}
                      placeholder="Select default log channel..." />
                    <p className="text-[11px] text-white/25">تُرسل هنا سجلات التذاكر — يمكن تخصيصها لكل فئة</p>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Discord Category (Folder) الافتراضية</div>
                    <ChannelSelect channels={channels.filter((c: any) => c.type === 4)} value={form.categoryId}
                      onChange={v => setForm(f => ({ ...f, categoryId: v }))}
                      placeholder="Select default folder..." />
                    <p className="text-[11px] text-white/25">الفئة/Folder الافتراضية التي تُنشأ فيها قنوات التذاكر — يمكن تخصيصها لكل فئة</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Message Style</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(["embed", "plain"] as const).map(v => (
                        <button key={v} onClick={() => setForm(f => ({ ...f, messageStyle: v }))}
                          className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                            form.messageStyle === v
                              ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-400"
                              : "bg-white/[0.02] border-white/[0.06] text-white/40 hover:border-white/20"
                          }`}>
                          {v === "embed" ? <Hash className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                          <span className="text-[11px] font-bold">{v === "embed" ? "Embed" : "Plain Text"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Reception ────────────────────────────────────────── */}
          {activeTab === "reception" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <Inbox className="w-5 h-5 text-violet-400" />
                    Reception Channel
                  </CardTitle>
                  <CardDescription className="text-white/40">رسالة الاستقبال التي يضغط عليها الأعضاء لفتح تذكرة · أرسلها بالأمر <code className="bg-white/5 px-1 rounded">!tsend</code></CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6 space-y-5">
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Reception Channel</div>
                    <ChannelSelect channels={channels.filter((c: any) => c.type === 0)} value={form.receptionChannelId}
                      onChange={v => setForm(f => ({ ...f, receptionChannelId: v }))}
                      placeholder="Select Reception Channel..." />
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">أسلوب الفتح</div>
                    <div className="grid grid-cols-2 gap-2">
                      {([{ v: "select_menu", label: "قائمة منسدلة", icon: "☰" }, { v: "buttons", label: "أزرار", icon: "⬜" }] as const).map(opt => (
                        <button key={opt.v} onClick={() => setForm(f => ({ ...f, openStyle: opt.v }))}
                          className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                            form.openStyle === opt.v
                              ? "bg-violet-500/10 border-violet-500/40 text-violet-400"
                              : "bg-white/[0.02] border-white/[0.06] text-white/40 hover:border-white/20"
                          }`}>
                          <span className="text-2xl">{opt.icon}</span>
                          <span className="text-[11px] font-bold">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">محتوى رسالة Reception</div>
                    <FloatField label="العنوان" value={form.receptionEmbedTitle}
                      onChange={v => setForm(f => ({ ...f, receptionEmbedTitle: v }))}
                      placeholder="e.g., 🎫 فتح تذكرة دعم" />
                    <div className="relative pt-2">
                      <div className="absolute right-3 -top-1 px-1 bg-[#0d0d0f] text-[9px] text-white/40 font-semibold uppercase tracking-wider">الوصف</div>
                      <Textarea placeholder="e.g., اختر نوع التذكرة من الأسفل وسيتواصل معك فريق الدعم قريباً."
                        value={form.receptionEmbedDescription}
                        onChange={e => setForm(f => ({ ...f, receptionEmbedDescription: e.target.value }))}
                        className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 text-sm focus:border-violet-500/40 resize-none min-h-[80px]" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">صورة التذكرة (اختياري)</div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Image className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                        <Input placeholder="Image URL..." value={form.ticketImage}
                          onChange={e => setForm(f => ({ ...f, ticketImage: e.target.value }))}
                          className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-10 pr-10 text-xs focus:border-violet-500/40" dir="ltr" />
                      </div>
                      <input ref={fileRef} type="file" accept="image/*" className="hidden"
                        onChange={e => { if (e.target.files?.[0]) handleImageUpload(e.target.files[0]); }} />
                      <Button variant="outline" size="icon" disabled={uploadingImg}
                        onClick={() => fileRef.current?.click()}
                        className="border-white/[0.08] bg-white/[0.03] rounded-xl hover:bg-white/[0.08] h-10 w-10" title="Upload Image">
                        {uploadingImg ? <RefreshCw className="w-4 h-4 animate-spin text-white/50" /> : <Upload className="w-4 h-4 text-white/50" />}
                      </Button>
                      {form.ticketImage && (
                        <Button variant="ghost" size="icon"
                          onClick={() => setForm(f => ({ ...f, ticketImage: "" }))}
                          className="text-red-400/60 hover:text-red-400 hover:bg-red-400/10 rounded-xl h-10 w-10">
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    {form.ticketImage && (
                      <div className="mt-2 rounded-xl overflow-hidden border border-white/[0.06] max-w-xs">
                        <img src={form.ticketImage} alt="ticket" className="w-full h-28 object-cover" />
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-white/[0.05]">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-white">Send Reception Message</div>
                        <div className="text-xs text-white/30 mt-0.5">أو استخدم أمر البوت <code className="bg-white/5 px-1 rounded">!tsend</code></div>
                      </div>
                      <Button onClick={handleSendReception}
                        disabled={sendStatus === "loading" || !form.receptionChannelId || form.categories.length === 0}
                        className={`rounded-xl h-10 px-5 font-bold transition-all gap-2 ${
                          sendStatus === "ok" ? "bg-green-600 hover:bg-green-500" :
                          sendStatus === "error" ? "bg-red-600 hover:bg-red-500" :
                          "bg-violet-600 hover:bg-violet-500"
                        }`}>
                        {sendStatus === "loading" ? <RefreshCw className="w-4 h-4 animate-spin" /> :
                         sendStatus === "ok" ? <CheckCircle2 className="w-4 h-4" /> :
                         sendStatus === "error" ? <AlertCircle className="w-4 h-4" /> :
                         <Send className="w-4 h-4" />}
                        {sendStatus === "loading" ? "جاري الإرسال..." :
                         sendStatus === "ok" ? "تم الإرسال!" :
                         sendStatus === "error" ? "فشل الإرسال" : "Send"}
                      </Button>
                    </div>
                    {sendStatus === "error" && sendError && (
                      <div className="mt-2 text-xs text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{sendError}</div>
                    )}
                    {!form.receptionChannelId && (
                      <p className="mt-2 text-[11px] text-yellow-400/70">حدد Reception Channel أولاً ثم Save Changes</p>
                    )}
                    {form.receptionChannelId && form.categories.length === 0 && (
                      <p className="mt-2 text-[11px] text-yellow-400/70">أضف فئة واحدة على الأقل من تبويب Categories ثم Save Changes</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Ticket Message ───────────────────────────────────── */}
          {activeTab === "messages" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-400" />
                    رسالة فتح التذكرة (الافتراضية)
                  </CardTitle>
                  <CardDescription className="text-white/40">تُرسل داخل قناة التذكرة عند إنشائها — يمكن تخصيصها لكل فئة من تبويب Categories</CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6 space-y-4">
                  <FloatField label="عنوان الرسالة" value={form.openedEmbedTitle}
                    onChange={v => setForm(f => ({ ...f, openedEmbedTitle: v }))}
                    placeholder="e.g., 🎫 تذكرة — فئة الدعم" />
                  <div className="relative pt-2">
                    <div className="absolute right-3 -top-1 px-1 bg-[#0d0d0f] text-[9px] text-white/40 font-semibold uppercase tracking-wider">الوصف</div>
                    <Textarea placeholder="مرحباً! اشرح مشكلتك وسيتواصل معك فريق الدعم قريباً."
                      value={form.openedEmbedDescription}
                      onChange={e => setForm(f => ({ ...f, openedEmbedDescription: e.target.value }))}
                      className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 text-sm focus:border-blue-500/40 resize-none min-h-[100px]" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Buttons ──────────────────────────────────────────── */}
          {activeTab === "buttons" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <MousePointerClick className="w-5 h-5 text-amber-400" />
                    تخصيص Buttons (الافتراضية)
                  </CardTitle>
                  <CardDescription className="text-white/40">تظهر داخل قناة التذكرة — يمكن تخصيصها لكل فئة من تبويب Categories</CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6 space-y-6">
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-400" />
                      <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">زر الاستلام (Claim)</span>
                    </div>
                    <FloatField label="نص الزر" value={form.claimButtonLabel}
                      onChange={v => setForm(f => ({ ...f, claimButtonLabel: v }))} placeholder="e.g., ✋ Claim" />
                    <div className="space-y-2">
                      <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">لون الزر</div>
                      <BtnColorPicker value={form.claimButtonColor} onChange={v => setForm(f => ({ ...f, claimButtonColor: v }))} />
                    </div>
                    <div className="inline-flex items-center gap-2 text-white text-[12px] py-1.5 px-4 rounded-md font-medium shadow-sm"
                      style={{ background: BTN_BG[form.claimButtonColor] ?? BTN_BG.Primary }}>
                      {form.claimButtonLabel || "✋ Claim"}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">زر الإغلاق (Close)</span>
                    </div>
                    <FloatField label="نص الزر" value={form.closeButtonLabel}
                      onChange={v => setForm(f => ({ ...f, closeButtonLabel: v }))} placeholder="e.g., 🔒 Close" />
                    <div className="space-y-2">
                      <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider">لون الزر</div>
                      <BtnColorPicker value={form.closeButtonColor} onChange={v => setForm(f => ({ ...f, closeButtonColor: v }))} />
                    </div>
                    <div className="inline-flex items-center gap-2 text-white text-[12px] py-1.5 px-4 rounded-md font-medium shadow-sm"
                      style={{ background: BTN_BG[form.closeButtonColor] ?? BTN_BG.Danger }}>
                      {form.closeButtonLabel || "🔒 Close"}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/10 text-[12px] text-white/50">
                    <strong className="text-amber-400">صلاحيات الأزرار:</strong> الستاف المحدد، من لديه صلاحية Administrator، مالك السيرفر، أو المضافون في قائمة Owners يستطيعون Claim. فاتح التذكرة + الستاف يستطيعون Close.
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Categories ───────────────────────────────────────── */}
          {activeTab === "categories" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <Folder className="w-5 h-5 text-indigo-400" />
                    فئات التذاكر ({form.categories.length})
                  </CardTitle>
                  <CardDescription className="text-white/40">لكل فئة إعداداتها المستقلة — اضغط على الفئة لفتح إعداداتها</CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6 space-y-5">
                  {/* Add new */}
                  <div className="flex gap-2">
                    <div className="relative w-20">
                      <Input placeholder="🎫" value={newCat.emoji}
                        onChange={e => setNewCat(n => ({ ...n, emoji: e.target.value }))}
                        className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-10 text-center text-lg focus:border-indigo-500/40" maxLength={2} />
                    </div>
                    <div className="flex-1">
                      <Input placeholder="Category name... (e.g., Tech Support)" value={newCat.name}
                        onChange={e => setNewCat(n => ({ ...n, name: e.target.value }))}
                        className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-10 text-sm focus:border-indigo-500/40"
                        onKeyDown={e => {
                          if (e.key === "Enter" && newCat.name.trim()) {
                            if (!form.categories.find(c => c.name === newCat.name.trim())) {
                              setForm(f => ({ ...f, categories: [...f.categories, { id: uid(), name: newCat.name.trim(), emoji: newCat.emoji || "🎫", staffRoleIds: [], pingUser: true, pingRoleIds: [], userPermissions: [], staffPermissions: [] }] }));
                              setNewCat({ name: "", emoji: "🎫" });
                            }
                          }
                        }} />
                    </div>
                    <Button onClick={() => {
                      if (newCat.name.trim() && !form.categories.find(c => c.name === newCat.name.trim())) {
                        setForm(f => ({ ...f, categories: [...f.categories, { id: uid(), name: newCat.name.trim(), emoji: newCat.emoji || "🎫", staffRoleIds: [], pingUser: true, pingRoleIds: [], userPermissions: [], staffPermissions: [] }] }));
                        setNewCat({ name: "", emoji: "🎫" });
                      }
                    }} className="bg-indigo-600 hover:bg-indigo-500 rounded-xl h-10 w-10 p-0 shadow-lg">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Categories list */}
                  <div className="space-y-2">
                    {form.categories.map((cat, idx) => (
                      <CategoryEditor
                        key={cat.id}
                        cat={cat}
                        idx={idx}
                        roles={roles}
                        channels={channels}
                        onChange={updates => updateCat(cat.id, updates)}
                        onDelete={() => setForm(f => ({ ...f, categories: f.categories.filter(c => c.id !== cat.id) }))}
                      />
                    ))}
                    {!form.categories.length && (
                      <div className="text-center py-14 bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                        <Folder className="w-12 h-12 mx-auto mb-4 opacity-10 text-indigo-400" />
                        <p className="text-white/40 text-sm font-medium">لا توجد فئات بعد</p>
                        <p className="text-white/20 text-xs mt-1">أضف فئات ليتمكن الأعضاء من اختيار نوع التذكرة</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Blocked ──────────────────────────────────────────── */}
          {activeTab === "blocked" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <Lock className="w-5 h-5 text-red-400" />
                    Blocked من النظام
                  </CardTitle>
                  <CardDescription className="text-white/40">لن يتمكن هؤلاء المستخدمون من فتح أي تذاكر</CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6 space-y-5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Users className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                      <Input placeholder="User ID (e.g., 123456789012345678)..." value={newBlocked}
                        onChange={e => setNewBlocked(e.target.value)}
                        className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 pr-10 focus:border-red-500/40" dir="ltr"
                        onKeyDown={e => {
                          if (e.key === "Enter" && newBlocked.trim()) {
                            setForm(f => ({ ...f, blockedUsers: [...new Set([...f.blockedUsers, newBlocked.trim()])] }));
                            setNewBlocked("");
                          }
                        }} />
                    </div>
                    <Button onClick={() => { if (newBlocked.trim()) { setForm(f => ({ ...f, blockedUsers: [...new Set([...f.blockedUsers, newBlocked.trim()])] })); setNewBlocked(""); } }}
                      className="bg-red-600/80 hover:bg-red-600 rounded-xl h-11 px-4">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {form.blockedUsers.map(u => (
                      <div key={u} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] transition-all group">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
                            <Lock className="w-4 h-4 text-red-400/70" />
                          </div>
                          <span className="text-sm font-mono text-white/70">{u}</span>
                        </div>
                        <Button variant="ghost" size="icon"
                          className="h-8 w-8 text-white/20 hover:text-red-400 hover:bg-red-400/10 opacity-0 group-hover:opacity-100 rounded-lg"
                          onClick={() => setForm(f => ({ ...f, blockedUsers: f.blockedUsers.filter(x => x !== u) }))}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ))}
                    {!form.blockedUsers.length && (
                      <div className="col-span-full py-12 text-center bg-white/[0.01] rounded-2xl border border-dashed border-white/[0.08]">
                        <Users className="w-10 h-10 mx-auto mb-3 opacity-10 text-white/40" />
                        <p className="text-white/30 text-sm">لا يوجد مستخدمون محظورون</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Points ───────────────────────────────────────────── */}
          {activeTab === "points" && (
            <div className="space-y-5 animate-fade-in-up">
              <Card className="bg-white/[0.02] border-white/[0.06] rounded-2xl overflow-hidden">
                <CardHeader className="pt-6 px-6 pb-4 border-b border-white/[0.05]">
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-yellow-400" />
                    لوحة شرف الستاف
                  </CardTitle>
                  <CardDescription className="text-white/40">نقاط الستاف المكتسبة من Claim التذاكر — بيانات حقيقية من السيرفر</CardDescription>
                </CardHeader>
                <CardContent className="px-6 py-6">
                  {sortedPoints.length > 0 ? (
                    <div className="space-y-3">
                      {sortedPoints.map(([userId, pts], i) => {
                        const medals = ["🥇", "🥈", "🥉"];
                        return (
                          <div key={userId} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] transition-all">
                            <div className="flex items-center gap-3">
                              <span className="text-xl">{medals[i] ?? `#${i + 1}`}</span>
                              <div>
                                <div className="text-sm font-bold text-white/80 font-mono">{userId}</div>
                                <div className="text-[10px] text-white/30">Staff Member</div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-black text-yellow-400">{pts}</div>
                              <div className="text-[10px] text-white/30">نقطة</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-16 text-center">
                      <Trophy className="w-14 h-14 mx-auto mb-4 opacity-10 text-yellow-400" />
                      <p className="text-white/30 text-sm font-medium">لا توجد نقاط بعد</p>
                      <p className="text-white/20 text-xs mt-1">ستظهر هنا نقاط الستاف عند Claim التذاكر</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* ── Preview panel (right column on XL) ── */}
        <div className="hidden xl:block space-y-4 animate-fade-in-up">
          <div className="sticky top-6">
            <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-3 flex items-center gap-2">
              <ChevronRight className="w-3 h-3" /> Live Preview
            </div>
            <ReceptionPreview ts={form} botName={botName} botAvatarUrl={botAvatarUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}
