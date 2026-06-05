import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export interface GuildChannel { id: string; name: string; type: number; parentId?: string | null; position?: number }
export interface GuildRole { id: string; name: string; color: number; position?: number }
export interface GuildEmoji { id: string; name: string; animated: boolean; url: string }
export interface GuildMeta { id: string; name: string; icon: string | null; banner?: string | null; memberCount?: number; ownerId?: string; channels: GuildChannel[]; roles: GuildRole[]; emojis?: GuildEmoji[] }

export interface BotInfo { id: string; username: string; discriminator: string; avatar: string | null; ping: number }

export interface GuildInfo {
  id: string; name: string; icon: string | null; banner: string | null;
  memberCount: number; ownerId: string;
  channels: GuildChannel[]; roles: GuildRole[];
  _botInfo?: BotInfo | null;
}

export interface GuildStats {
  totalWarnings: number; totalBans: number; totalKicks: number;
  totalTimeouts: number; totalMutes: number; totalPrisons: number; totalInvites: number;
}

export interface Warning {
  id: string; userId: string; username: string;
  moderatorId: string; moderatorName: string; reason: string; timestamp: string;
  attachments?: string[];
}

export interface Ban {
  userId: string; username: string; moderatorName: string;
  reason: string | null; timestamp: string | null;
}

export interface ModLog {
  id: string; type: string; userId: string; username: string;
  moderatorId?: string; moderatorName?: string;
  reason?: string | null; duration?: string; timestamp: string;
  attachments?: string[];
}

export interface TicketCategory { id: string; name: string; emoji?: string }

export interface TicketSettings {
  categories?: TicketCategory[];
  staffRoleId?: string;
  logChannelId?: string;
  claimPoints?: Record<string, number>;
  blockedUsers?: string[];
  categoryId?: string;
  ticketImage?: string;
  receptionChannelId?: string;
  categoryTopics?: Record<string, string>;
  messageStyle?: "embed" | "plain";
  openStyle?: "buttons" | "select_menu";
  receptionEmbedTitle?: string;
  receptionEmbedDescription?: string;
  openedEmbedTitle?: string;
  openedEmbedDescription?: string;
  claimButtonLabel?: string;
  claimButtonColor?: string;
  closeButtonLabel?: string;
  closeButtonColor?: string;
}

export interface CurrentUser {
  authenticated: boolean;
  userId: string;
  username: string;
  discriminator: string;
  avatar: string | null;
}

export function useCurrentUser() {
  return useQuery<CurrentUser>({
    queryKey: ["current-user"],
    queryFn: () => apiFetch("/api/auth/me"),
    staleTime: 60_000,
  });
}

export interface FullGuildData {
  prefix?: string;
  muteRoleId?: string;
  prisonRoleId?: string;
  staffRoleId?: string;
  hereRoleId?: string;
  imageRoleId?: string;
  screenRoleId?: string;
  welcomeChannelId?: string;
  welcomeMessage?: string;
  welcomeEnabled?: boolean;
  welcomeImageUrl?: string;
  welcomeImageEnabled?: boolean;
  antispam?: boolean;
  antilink?: boolean;
  antibot?: boolean;
  antigif?: boolean;
  antiservera?: boolean;
  antiservern?: boolean;
  toggleProtection?: boolean;
  embedMode?: boolean;
  colorSystemEnabled?: boolean;
  colorChannelId?: string;
  colorImage?: string;
  colors?: string[];
  colorExempt?: string[];
  commandChannelId?: string;
  autoRoles?: string[];
  bannedWords?: string[];
  reactRoles?: Record<string, Record<string, string[]>>;
  shortcuts?: Record<string, string[]>;
  autoLines?: Record<string, string>;
  autoReactChannels?: string[];
  autoReactEmojis?: string[];
  imageOnlyChannels?: string[];
  protectionExempt?: string[];
  protectionLogChannelId?: string;
  logChannelId?: string;
  muteLogChannelId?: string;
  prisonLogChannelId?: string;
  ticketSettings?: TicketSettings;
  owners?: string[];
  subscriptionId?: string;
  logChannels?: Record<string, string>;
  mergeImageWithMessage?: boolean;
  welcomeImageCoords?: {
    avatarX: number; avatarY: number; avatarSize: number;
    nameX: number; nameY: number; nameSize: number; nameColor: string;
  };
  botActivityText?: string;
  botActivityType?: number;
  botStatus?: string;
  botUsername?: string;
  botAvatarPath?: string | null;
  botBannerPath?: string | null;
  actionLimits?: Record<string, number>;
  _botInfo?: { id: string; username: string; discriminator: string; avatar: string | null; ping: number } | null;
  _guild?: GuildMeta | null;
  _subscriptionOwnerId?: string | null;
}

export async function apiFetch(url: string, opts?: RequestInit) {
  const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  const csrf = csrfMatch ? decodeURIComponent(csrfMatch[1]!) : "";
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf, ...(opts?.headers ?? {}) },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? "Request failed");
  }
  return res.json();
}

export function useGuildQuery<T>(guildId: string, subpath: string) {
  const path = subpath ? `/api/guilds/${guildId}/${subpath}` : `/api/guilds/${guildId}`;
  return useQuery<T>({
    queryKey: ["guild-query", guildId, subpath],
    queryFn: () => apiFetch(path),
    enabled: !!guildId,
  });
}

export function useFullGuildData(guildId: string) {
  return useQuery<FullGuildData>({
    queryKey: ["guild-full", guildId],
    queryFn: () => apiFetch(`/api/guilds/${guildId}/full-data`),
    enabled: !!guildId,
  });
}

export function useGuildMutate(guildId: string, endpoint: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiFetch(`/api/guilds/${guildId}/${endpoint}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guild-full", guildId] });
      toast({ title: "✅ Saved", description: "تم تحديث الإعدادات بنجاح." });
    },
    onError: (e: Error) => {
      toast({ title: "❌ Error", description: e.message, variant: "destructive" });
    },
  });
}
