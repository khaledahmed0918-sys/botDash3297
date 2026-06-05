import { useState, useEffect } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleSelect } from "@/components/selects";
import { ShieldCheck, Plus, X, Users, Sparkles, Save, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export default function RolesConfigPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "roles-config");

  const [form, setForm] = useState({
    muteRoleId: "", prisonRoleId: "", staffRoleId: "",
    hereRoleId: "", imageRoleId: "", screenRoleId: "",
    autoRoles: [] as string[],
    colorExempt: [] as string[],
  });

  useEffect(() => {
    if (data) setForm({
      muteRoleId: data.muteRoleId ?? "",
      prisonRoleId: data.prisonRoleId ?? "",
      staffRoleId: data.staffRoleId ?? "",
      hereRoleId: data.hereRoleId ?? "",
      imageRoleId: data.imageRoleId ?? "",
      screenRoleId: data.screenRoleId ?? "",
      autoRoles: data.autoRoles ?? [],
      colorExempt: data.colorExempt ?? [],
    });
  }, [data]);

  const roles = data?._guild?.roles ?? [];
  const getRoleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
  const getRoleColor = (id: string) => { const r = roles.find(x => x.id === id); return r?.color ? `#${r.color.toString(16).padStart(6, "0")}` : "#94a3b8"; };

  const ROLE_FIELDS = [
    { key: "muteRoleId", label: "Mute Role", desc: "تُعطى عند كتم العضو", icon: <X className="w-4 h-4 text-rose-400" /> },
    { key: "prisonRoleId", label: "Prison Role", desc: "تُعطى عند سجن العضو", icon: <Shield className="w-4 h-4 text-amber-400" /> },
    { key: "staffRoleId", label: "Staff Role", desc: "رتبة فريق الإشراف", icon: <ShieldCheck className="w-4 h-4 text-emerald-400" /> },
    { key: "hereRoleId", label: "Here Role", desc: "رتبة نداء @here", icon: <Users className="w-4 h-4 text-cyan-400" /> },
    { key: "imageRoleId", label: "Image Role", desc: "رتبة إرسال الصور", icon: <Sparkles className="w-4 h-4 text-pink-400" /> },
    { key: "screenRoleId", label: "Screen Role", desc: "رتبة مشاركة الشاشة", icon: <Users className="w-4 h-4 text-violet-400" /> },
  ];

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-4 mb-2">
        <Skeleton className="w-12 h-12 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl bg-white/[0.03] border border-white/[0.06]" />
        ))}
      </div>
    </div>
  );

  const save = () => {
    const payload: Record<string, any> = { autoRoles: form.autoRoles, colorExempt: form.colorExempt };
    for (const f of ROLE_FIELDS) payload[f.key] = (form as any)[f.key] || null;
    mutate.mutate(payload);
  };

  return (
    <div className="p-6 space-y-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center glow-violet/20 shadow-lg animate-float">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Role Settings</h1>
            <p className="text-sm text-white/50">اربط رتب السيرفر بأنظمة البوت المختلفة للتحكم التلقائي</p>
          </div>
        </div>
        <Button 
          onClick={save} 
          disabled={mutate.isPending}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-[0_4px_15px_rgba(139,92,246,0.35)] hover:from-violet-500 hover:to-indigo-500 active:scale-95 transition-all h-10 px-8 gap-2"
        >
          {mutate.isPending ? "Saving..." : <><Save className="w-4 h-4" /> Save Changes</>}
        </Button>
      </div>

      {/* Main Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ROLE_FIELDS.map((field, i) => (
          <Card key={field.key} className="bg-white/[0.02] border border-white/[0.06] rounded-2xl transition-all duration-300 card-hover overflow-hidden animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 rounded-lg bg-white/[0.05]">
                  {field.icon}
                </div>
                <CardTitle className="text-[14px] font-bold text-white/90 uppercase tracking-wide">{field.label}</CardTitle>
              </div>
              <CardDescription className="text-[11px] text-white/40 leading-relaxed">{field.desc}</CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <RoleSelect
                value={(form as any)[field.key]}
                onChange={v => setForm(f => ({ ...f, [field.key]: v }))}
                roles={roles.filter(r => r.name !== "@everyone")}
                noneLabel="No Role (Clear)"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
        {/* Auto-Roles */}
        <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-300">
          <CardHeader className="pb-4 pt-6 px-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-white">Auto-Join Roles</CardTitle>
                <CardDescription className="text-xs text-white/40">رتب تُعطى تلقائياً عند انضمام عضو جديد</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-6 pb-6 space-y-5">
            <RoleSelect
              value=""
              onChange={v => { if (v && !form.autoRoles.includes(v)) setForm(f => ({ ...f, autoRoles: [...f.autoRoles, v] })); }}
              roles={roles.filter(r => r.name !== "@everyone" && !form.autoRoles.includes(r.id))}
              placeholder="Add a new role..."
              allowNone={false}
            />
            <div className="flex flex-wrap gap-2.5 min-h-[40px] p-1">
              {form.autoRoles.map(id => (
                <Badge key={id} className="bg-white/[0.05] border-white/[0.1] text-white/80 hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-400 transition-all gap-2 px-3 py-1.5 rounded-lg cursor-pointer group" onClick={() => setForm(f => ({ ...f, autoRoles: f.autoRoles.filter(x => x !== id) }))}>
                  <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: getRoleColor(id) }} />
                  <span className="text-xs font-medium">{getRoleName(id)}</span>
                  <X className="w-3 h-3 opacity-30 group-hover:opacity-100" />
                </Badge>
              ))}
              {!form.autoRoles.length && <p className="text-xs text-white/20 italic py-2">No auto-join roles added</p>}
            </div>
          </CardContent>
        </Card>

        {/* Color-Exempt Roles */}
        <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-400">
          <CardHeader className="pb-4 pt-6 px-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-pink-400" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-white">Color Exemptions</CardTitle>
                <CardDescription className="text-xs text-white/40">رتب معفاة من نظام تغيير الألوان التلقائي</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-6 pb-6 space-y-5">
            <RoleSelect
              value=""
              onChange={v => { if (v && !form.colorExempt.includes(v)) setForm(f => ({ ...f, colorExempt: [...f.colorExempt, v] })); }}
              roles={roles.filter(r => r.name !== "@everyone" && !form.colorExempt.includes(r.id))}
              placeholder="Add role for exemption..."
              allowNone={false}
            />
            <div className="flex flex-wrap gap-2.5 min-h-[40px] p-1">
              {form.colorExempt.map(id => (
                <Badge key={id} className="bg-white/[0.05] border-white/[0.1] text-white/80 hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-400 transition-all gap-2 px-3 py-1.5 rounded-lg cursor-pointer group" onClick={() => setForm(f => ({ ...f, colorExempt: f.colorExempt.filter(x => x !== id) }))}>
                  <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: getRoleColor(id) }} />
                  <span className="text-xs font-medium">{getRoleName(id)}</span>
                  <X className="w-3 h-3 opacity-30 group-hover:opacity-100" />
                </Badge>
              ))}
              {!form.colorExempt.length && <p className="text-xs text-white/20 italic py-2">No exempt roles added</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
