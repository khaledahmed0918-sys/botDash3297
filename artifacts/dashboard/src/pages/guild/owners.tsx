import { useState, useEffect, useCallback } from "react";
import { useFullGuildData, useGuildMutate, useCurrentUser } from "@/lib/guild-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Crown, Plus, X, ShieldAlert, UserPlus, Save, LayoutGrid, Loader2, Lock, User } from "lucide-react";

interface MemberInfo {
  id: string;
  username: string | null;
  displayName: string | null;
  nickname: string | null;
  avatar: string | null;
  guildAvatar: string | null;
  bot: boolean;
}

function getAvatarUrl(info: MemberInfo | null, userId: string, guildId: string): string {
  if (info?.guildAvatar) {
    return `https://cdn.discordapp.com/guilds/${guildId}/users/${userId}/avatars/${info.guildAvatar}.png?size=128`;
  }
  if (info?.avatar) {
    return `https://cdn.discordapp.com/avatars/${userId}/${info.avatar}.png?size=128`;
  }
  const fallbackIndex = parseInt(userId.slice(-4), 16) % 5;
  return `https://cdn.discordapp.com/embed/avatars/${fallbackIndex}.png`;
}

/** Primary display name: nickname > displayName > username */
function primaryName(info: MemberInfo | null): string | null {
  return info?.nickname || info?.displayName || info?.username || null;
}

/** Secondary label shown below primary */
function secondaryLabel(info: MemberInfo | null): string | null {
  if (!info?.username) return null;
  const primary = primaryName(info);
  if (primary !== info.username) return `@${info.username}`;
  return null;
}

export default function OwnersPage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const { data: currentUser } = useCurrentUser();
  const mutate = useGuildMutate(guildId, "owners");

  const [owners, setOwners] = useState<string[]>([]);
  const [newOwner, setNewOwner] = useState("");
  const [memberCache, setMemberCache] = useState<Record<string, MemberInfo>>({});
  const [fetchingMember, setFetchingMember] = useState(false);
  const [previewMember, setPreviewMember] = useState<MemberInfo | null>(null);

  useEffect(() => { if (data) setOwners(data.owners ?? []); }, [data]);

  const isOwner = !data?._subscriptionOwnerId || data._subscriptionOwnerId === currentUser?.userId;

  const fetchMemberInfo = useCallback(async (userId: string): Promise<MemberInfo | null> => {
    if (!userId.trim() || !/^\d{17,20}$/.test(userId.trim())) return null;
    const uid = userId.trim();
    if (memberCache[uid]) return memberCache[uid];
    try {
      const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
      const csrf = csrfMatch ? decodeURIComponent(csrfMatch[1]!) : "";
      const res = await fetch(`/api/guilds/${guildId}/member/${uid}`, {
        credentials: "include",
        headers: { "X-CSRF-Token": csrf },
      });
      const info: MemberInfo = await res.json();
      setMemberCache(c => ({ ...c, [uid]: info }));
      return info;
    } catch { return null; }
  }, [guildId, memberCache]);

  useEffect(() => {
    for (const id of owners) {
      if (!memberCache[id]) fetchMemberInfo(id).catch(() => {});
    }
  }, [owners]);

  const handleNewOwnerChange = async (val: string) => {
    setNewOwner(val);
    if (/^\d{17,20}$/.test(val.trim())) {
      setFetchingMember(true);
      const info = await fetchMemberInfo(val.trim());
      setPreviewMember(info);
      setFetchingMember(false);
    } else {
      setPreviewMember(null);
    }
  };

  const add = () => {
    if (!isOwner) return;
    const uid = newOwner.trim();
    if (uid && !owners.includes(uid)) {
      setOwners(o => [...o, uid]);
      setNewOwner("");
      setPreviewMember(null);
    }
  };

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-4 mb-2">
        <Skeleton className="w-12 h-12 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </div>
      </div>
      <Skeleton className="h-64 w-full rounded-2xl bg-white/[0.03] border border-white/[0.06]" />
    </div>
  );

  return (
    <div className="p-6 space-y-8 page-enter max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-yellow-600/20 border border-amber-500/30 flex items-center justify-center shadow-lg">
            <Crown className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Bot Owners</h1>
            <p className="text-sm text-white/50">إدارة المستخدمين الذين يملكون صلاحيات التحكم الكاملة في البوت</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {!isOwner && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
              <Lock className="w-3.5 h-3.5" />
              <span>View Only</span>
            </div>
          )}
          <Button
            onClick={() => mutate.mutate({ owners })}
            disabled={mutate.isPending || !isOwner}
            className="bg-gradient-to-r from-amber-600 to-yellow-600 text-white rounded-xl shadow-[0_4px_15px_rgba(245,158,11,0.3)] hover:from-amber-500 hover:to-yellow-500 active:scale-95 transition-all h-10 px-8 gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {mutate.isPending ? "Saving..." : <><Save className="w-4 h-4" /> Save List</>}
          </Button>
        </div>
      </div>

      {/* Non-owner banner */}
      {!isOwner && (
        <div className="flex items-start gap-4 p-4 rounded-2xl bg-rose-500/5 border border-rose-500/15 animate-fade-in">
          <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 shrink-0 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-rose-200/80">Limited Permission</p>
            <p className="text-xs text-white/40 mt-1 leading-relaxed">
              فقط صاحب الاشتراك يمكنه Add أو إزالة المسؤولين. يمكنك مشاهدة القائمة الحالية فقط.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Management Card */}
        <div className="md:col-span-8 space-y-6">
          <Card className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl">
            <CardHeader className="pb-4 pt-6 px-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white/[0.05]">
                    <LayoutGrid className="w-5 h-5 text-amber-400" />
                  </div>
                  <CardTitle className="text-lg font-bold text-white">Current Admins</CardTitle>
                </div>
                <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20">{owners.length} مسؤول</Badge>
              </div>
              <CardDescription className="text-white/40 pt-1">هؤلاء المستخدمون يملكون صلاحية الوصول لجميع أوامر البوت الحساسة</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6 space-y-6">
              {/* Add Input — disabled for non-owners */}
              <div className={`space-y-2 transition-opacity duration-300 ${!isOwner ? "opacity-40 pointer-events-none select-none" : ""}`}>
                <div className="flex gap-3">
                  <div className="relative flex-1 group">
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-amber-400 transition-colors">
                      {isOwner ? <UserPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <Input
                      placeholder={isOwner ? "Enter User ID..." : "View Only..."}
                      value={newOwner}
                      onChange={e => handleNewOwnerChange(e.target.value)}
                      className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-11 pr-10 focus:border-amber-500/50 transition-all font-mono placeholder:font-sans placeholder:text-white/20"
                      dir="ltr"
                      disabled={!isOwner}
                      onKeyDown={e => { if (e.key === "Enter") add(); }}
                    />
                  </div>
                  <Button
                    onClick={add}
                    disabled={!isOwner}
                    className="h-11 px-5 bg-white/[0.05] border border-white/[0.08] text-white hover:bg-white/[0.1] hover:border-amber-500/30 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                {/* Preview card while typing */}
                {isOwner && (fetchingMember || previewMember) && newOwner.trim() && (
                  <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-amber-500/[0.07] border border-amber-500/20 animate-fade-in">
                    {fetchingMember ? (
                      <Loader2 className="w-9 h-9 text-amber-400/50 animate-spin flex-shrink-0" />
                    ) : (
                      <div className="relative flex-shrink-0">
                        <img
                          src={getAvatarUrl(previewMember, newOwner.trim(), guildId)}
                          alt=""
                          className="w-9 h-9 rounded-full border border-amber-500/30"
                          onError={e => { (e.target as HTMLImageElement).src = `https://cdn.discordapp.com/embed/avatars/0.png`; }}
                        />
                        {previewMember?.bot && (
                          <div className="absolute -bottom-1 -right-1 bg-[#5865f2] rounded-full w-4 h-4 flex items-center justify-center border border-[#0c0c14]">
                            <span className="text-[7px] text-white font-black leading-none">B</span>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {previewMember?.username ? (
                        <>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-white/95 truncate">
                              {primaryName(previewMember)}
                            </p>
                            {previewMember.nickname && (
                              <Badge className="text-[9px] bg-amber-500/10 text-amber-300 border-amber-500/20 h-4 px-1.5">
                                نيك نيم
                              </Badge>
                            )}
                          </div>
                          {secondaryLabel(previewMember) && (
                            <p className="text-[11px] text-white/35 font-mono">{secondaryLabel(previewMember)}</p>
                          )}
                          <p className="text-[10px] text-white/25 font-mono mt-0.5">{newOwner.trim()}</p>
                        </>
                      ) : fetchingMember ? (
                        <p className="text-xs text-white/40">Searching...</p>
                      ) : (
                        <p className="text-xs text-white/40 font-mono">{newOwner.trim()}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Owner List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {owners.map((id, i) => {
                  const info = memberCache[id] ?? null;
                  const avatarSrc = getAvatarUrl(info, id, guildId);
                  const pName = primaryName(info);
                  const sLabel = secondaryLabel(info);
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] group hover:bg-white/[0.05] hover:border-amber-500/20 transition-all animate-fade-in-up"
                      style={{ animationDelay: `${i * 50}ms` }}
                    >
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        <img
                          src={avatarSrc}
                          alt="avatar"
                          className="w-10 h-10 rounded-full border border-white/10 object-cover"
                          onError={e => { (e.target as HTMLImageElement).src = `https://cdn.discordapp.com/embed/avatars/0.png`; }}
                        />
                        <div className="absolute -bottom-1 -right-1 bg-[#0c0c14] rounded-full p-0.5 border border-white/10">
                          <Crown className="w-2.5 h-2.5 text-amber-500" />
                        </div>
                        {info?.bot && (
                          <div className="absolute -top-1 -left-1 bg-[#5865f2] rounded-full w-4 h-4 flex items-center justify-center border border-[#0c0c14]">
                            <span className="text-[7px] text-white font-black leading-none">B</span>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        {pName ? (
                          <>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-semibold text-white/90 truncate">{pName}</p>
                              {info?.nickname && (
                                <Badge className="text-[8px] bg-amber-500/10 text-amber-300 border-amber-500/15 h-3.5 px-1 leading-none">
                                  نيك نيم
                                </Badge>
                              )}
                            </div>
                            {sLabel && (
                              <p className="text-[10px] text-white/30 font-mono truncate">{sLabel}</p>
                            )}
                            <p className="text-[10px] text-white/20 font-mono truncate">{id}</p>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <User className="w-3 h-3 text-white/20 flex-shrink-0" />
                              <p className="text-xs font-mono text-white/50 truncate">{id}</p>
                            </div>
                            <p className="text-[10px] text-white/20">No information found</p>
                          </>
                        )}
                      </div>

                      {/* Remove button — only for owners */}
                      {isOwner && (
                        <button
                          onClick={() => setOwners(o => o.filter(x => x !== id))}
                          className="p-1.5 rounded-lg text-white/20 hover:text-rose-400 hover:bg-rose-500/10 transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {!owners.length && (
                  <div className="col-span-full py-10 flex flex-col items-center justify-center text-center space-y-3 opacity-20">
                    <Crown className="w-12 h-12" />
                    <p className="text-sm font-medium">No admins added currently</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Info */}
        <div className="md:col-span-4 space-y-6">
          <Card className="bg-amber-500/5 border border-amber-500/10 rounded-2xl p-5 overflow-hidden relative">
            <div className="absolute -right-4 -bottom-4 opacity-5 rotate-12">
              <ShieldAlert className="w-32 h-32 text-amber-500" />
            </div>
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                <h3 className="text-sm font-bold text-amber-200/80 uppercase tracking-wider">Security Alert</h3>
              </div>
              <p className="text-xs text-white/50 leading-relaxed">
                Bot Owners المضافون هنا يملكون صلاحيات متقدمة جداً تسمح لهم بتجاوز أنظمة الحماية واستخدام أوامر الإدارة الحساسة.
              </p>
              <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                <p className="text-[10px] text-white/30 leading-relaxed italic">
                  * تأكد من صحة الـ User ID المضاف.<br />
                  * لا تضف أي شخص لا تثق به ثقة تامة.
                </p>
              </div>
            </div>
          </Card>

          <Card className="bg-white/[0.01] border border-white/[0.05] rounded-2xl p-5">
            <div className="space-y-3">
              <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Additional Information</p>
              <div className="flex items-center gap-3 text-xs text-white/40">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                <span>الصلاحيات تُطبق في هذا السيرفر فقط.</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-white/40">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                <span>يمكن لصاحب الاشتراك فقط تعديل القائمة.</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-white/40">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                <span>أدخل User ID الرقمي فقط (17-20 رقماً).</span>
              </div>
              {!isOwner && (
                <div className="mt-3 pt-3 border-t border-white/[0.05] flex items-center gap-2 text-rose-400/70">
                  <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="text-[10px]">أنت لست صاحب الاشتراك.</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
