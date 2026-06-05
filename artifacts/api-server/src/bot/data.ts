import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";

const DATA_DIR = process.env["DATA_DIR"] || path.join(process.cwd(), "data");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function filePath(name: string) {
  ensureDir(DATA_DIR);
  return path.join(DATA_DIR, name);
}

export function readJson<T>(name: string, defaultValue: T): T {
  const fp = filePath(name);
  if (!fs.existsSync(fp)) return defaultValue;
  try {
    return JSON.parse(fs.readFileSync(fp, "utf-8")) as T;
  } catch {
    return defaultValue;
  }
}

export function writeJson<T>(name: string, data: T): void {
  ensureDir(DATA_DIR);
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2), "utf-8");
}

// ---------- Guild data ----------
export interface GuildData {
  prefix?: string;
  muteRoleId?: string;
  prisonRoleId?: string;
  welcomeChannelId?: string;
  welcomeMessage?: string;
  welcomeEnabled?: boolean;
  welcomeImageUrl?: string;
  welcomeImageEnabled?: boolean;
  welcomeImageCoords?: {
    avatarX: number; avatarY: number; avatarSize: number;
    nameX: number; nameY: number; nameSize: number; nameColor: string;
    nameColorMode?: "solid" | "gradient";
    nameGradientColors?: string[];
    nameGradientAngle?: number;
    textOverlays?: Array<{
      id: string; text: string; x: number; y: number; size: number;
      colorMode: "solid" | "gradient"; color: string;
      gradientColors?: string[]; gradientAngle?: number;
      fontWeight?: "normal" | "bold";
    }>;
  };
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
  colors?: Array<{ roleId: string; name: string; hex: string }>;
  colorExempt?: string[];
  commandChannelId?: string;
  autoRoles?: string[];
  bannedWords?: string[];
  reactRoles?: Record<string, Record<string, string[]>>;
  specialRoles?: Record<string, string>;
  staffRoleId?: string;
  logChannelId?: string;
  hereRoleId?: string;
  imageRoleId?: string;
  screenRoleId?: string;
  prisonLogChannelId?: string;
  muteLogChannelId?: string;
  protectionLogChannelId?: string;
  protectionExempt?: string[];
  shortcuts?: Record<string, any>;
  autoLines?: Record<string, string>;
  autoReactChannels?: string[];
  autoReactEmojis?: string[];
  imageOnlyChannels?: string[];
  messageCounts?: Record<string, number>;
  actionLimits?: Record<string, { limit: number; current: number; resetAt: string | null }>;
  setlimits?: Record<string, { limit: number; current: number; timer?: number }>;
  ticketSettings?: {
    categories?: Array<{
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
    }>;
    ticketCategories?: string[];
    staffRoleId?: string;
    logChannelId?: string;
    claimPoints?: Record<string, number>;
    blockedUsers?: string[];
    categoryId?: string;
    ticketImage?: string;
    receptionChannelId?: string;
    categoryTopics?: Record<string, string>;
    receptionEmbedTitle?: string;
    receptionEmbedDescription?: string;
    openedEmbedTitle?: string;
    openedEmbedDescription?: string;
    openStyle?: "buttons" | "select_menu";
    messageStyle?: "embed" | "plain";
    claimButtonLabel?: string;
    claimButtonColor?: "Primary" | "Secondary" | "Success" | "Danger";
    closeButtonLabel?: string;
    closeButtonColor?: "Primary" | "Secondary" | "Success" | "Danger";
    openTickets?: Record<string, string>;
  };
  owners?: string[];
  subscriptionId?: string;
  logChannels?: Record<string, string>;
  mergeImageWithMessage?: boolean;
  statsText?: string;
  botActivityText?: string;
  botActivityType?: number;
  botStatus?: string;
  botUsername?: string;
  botAvatarPath?: string;
  botBannerPath?: string;
}

export function getGuildData(guildId: string): GuildData {
  return readJson<GuildData>(`guild_${guildId}.json`, {});
}

export function saveGuildData(guildId: string, data: GuildData): void {
  writeJson(`guild_${guildId}.json`, data);
}

export function updateGuildData(guildId: string, updates: Partial<GuildData>): GuildData {
  const current = getGuildData(guildId);
  const updated = { ...current, ...updates };
  saveGuildData(guildId, updated);
  return updated;
}

// ---------- User/member data ----------
export interface ModerationEntry {
  id: string;
  type: "ban" | "kick" | "timeout" | "mute" | "warn" | "prison";
  guildId: string;
  moderatorId: string;
  moderatorName: string;
  reason?: string;
  timestamp: string;
  duration?: string;
  attachments?: string[];
}

export interface UserData {
  modHistory: ModerationEntry[];
  savedRoles?: string[];
  prisonReason?: string;
  prisonUntil?: string;
  prisonGuildId?: string;
  muteUntil?: string;
  muteGuildId?: string;
  inviteCode?: string;
  invitedBy?: string;
  invitedUsers?: string[];
}

export function getUserData(userId: string): UserData {
  return readJson<UserData>(`user_${userId}.json`, { modHistory: [] });
}

export function saveUserData(userId: string, data: UserData): void {
  writeJson(`user_${userId}.json`, data);
}

export function addModEntry(userId: string, entry: ModerationEntry): void {
  const data = getUserData(userId);
  data.modHistory.push(entry);
  saveUserData(userId, data);
}

// ---------- Guild mod log ----------
export interface GuildModLog {
  warnings: Array<{ id: string; userId: string; username: string; moderatorId: string; moderatorName: string; reason: string; timestamp: string; guildId: string; attachments?: string[] }>;
  bans: Array<{ userId: string; username: string; moderatorId: string; moderatorName: string; reason?: string; timestamp: string; guildId: string; attachments?: string[] }>;
  kicks: Array<{ userId: string; username: string; moderatorId: string; moderatorName: string; reason?: string; timestamp: string; guildId: string; attachments?: string[] }>;
  timeouts: Array<{ id: string; userId: string; username: string; moderatorId: string; moderatorName: string; duration: string; reason?: string; timestamp: string; guildId: string; attachments?: string[] }>;
  mutes: Array<{ userId: string; username: string; moderatorId: string; moderatorName: string; duration?: string; reason?: string; timestamp: string; guildId: string; attachments?: string[] }>;
  prisons: Array<{ userId: string; username: string; moderatorId: string; moderatorName: string; duration?: string; reason?: string; timestamp: string; guildId: string }>;
}

export function getGuildModLog(guildId: string): GuildModLog {
  return readJson<GuildModLog>(`modlog_${guildId}.json`, {
    warnings: [], bans: [], kicks: [], timeouts: [], mutes: [], prisons: []
  });
}

export function saveGuildModLog(guildId: string, log: GuildModLog): void {
  writeJson(`modlog_${guildId}.json`, log);
}

// ---------- Invite tracking ----------
export interface InviteData {
  invites: Record<string, { inviterId?: string; uses?: number; joined?: string[]; count?: number; bonus?: number }>;
}

export function getInviteData(guildId: string): InviteData {
  return readJson<InviteData>(`invites_${guildId}.json`, { invites: {} });
}

export function saveInviteData(guildId: string, data: InviteData): void {
  writeJson(`invites_${guildId}.json`, data);
}

// ---------- Backup data ----------
export interface BackupData {
  id: string;
  createdBy: string;
  createdAt: string;
  guildName: string;
  guildIcon?: string;
  guildBanner?: string;
  channels: Array<{ name: string; type: number; parentId?: string; position: number; permissionOverwrites: Array<{ id: string; type: number; allow: string; deny: string }> }>;
  categories: Array<{ name: string; position: number; permissionOverwrites: Array<{ id: string; type: number; allow: string; deny: string }> }>;
  roles: Array<{ name: string; color: number; hoist: boolean; mentionable: boolean; permissions: string; position: number; icon?: string }>;
}

export function getBackups(): BackupData[] {
  return readJson<BackupData[]>("backups.json", []);
}

export function saveBackup(backup: BackupData): void {
  const backups = getBackups();
  backups.push(backup);
  writeJson("backups.json", backups);
}

export function getBackupById(id: string): BackupData | undefined {
  return getBackups().find(b => b.id === id);
}

// ---------- Backup v2 (per-guild snapshots, keyed by ID) ----------
export interface BackupRecord {
  id: string;
  guildId: string;
  guildName: string;
  icon?: string;
  timestamp: string;
  roles: Array<{ id: string; name: string; color: number; hoist: boolean; mentionable: boolean; position: number; permissions: string }>;
  channels: Array<{ id: string; name: string; type: number; parentId?: string; position: number; topic?: string; nsfw?: boolean; rateLimitPerUser?: number }>;
  emojis: Array<{ id: string; name: string | null; animated: boolean | null; url: string | null }>;
  createdAt: string;
}

export function generateBackupId(): string {
  return randomBytes(5).toString("hex").toUpperCase();
}

export function getBackupData(): Record<string, BackupRecord> {
  return readJson<Record<string, BackupRecord>>("backups_v2.json", {});
}

export function saveBackupData(data: Record<string, BackupRecord>): void {
  writeJson("backups_v2.json", data);
}

// ---------- Stats counter ----------
export interface BotStats {
  commandsExecuted: number;
  startedAt: string;
}

export function getBotStats(): BotStats {
  return readJson<BotStats>("bot_stats.json", { commandsExecuted: 0, startedAt: new Date().toISOString() });
}

export function incrementCommand(): void {
  const stats = getBotStats();
  stats.commandsExecuted++;
  writeJson("bot_stats.json", stats);
}

// ---------- Subscription System ----------
export type SubscriptionType = string;

export interface Subscription {
  id: string;
  guildId?: string;
  guildName?: string;
  ownerId: string;
  ownerName?: string;
  type: string;
  startDate: string;
  endDate: string;
  active: boolean;
  features?: string[];
  notes?: string;
  botToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionsData {
  subscriptions: Subscription[];
}

export function getSubscriptionsData(): SubscriptionsData {
  return readJson<SubscriptionsData>("subscriptions.json", { subscriptions: [] });
}

export function saveSubscriptionsData(data: SubscriptionsData): void {
  writeJson("subscriptions.json", data);
}

export function getSubscriptionByGuild(guildId: string): Subscription | null {
  const data = getSubscriptionsData();
  const now = new Date();
  return data.subscriptions.find(s => s.guildId === guildId && s.active && new Date(s.endDate) > now) ?? null;
}

export function getSubscriptionsByOwner(ownerId: string): Subscription[] {
  const data = getSubscriptionsData();
  return data.subscriptions.filter(s => s.ownerId === ownerId);
}

export function addSubscription(sub: Omit<Subscription, "id" | "createdAt" | "updatedAt">): Subscription {
  const data = getSubscriptionsData();
  const newSub: Subscription = {
    ...sub,
    id: randomBytes(6).toString("hex").toUpperCase(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.subscriptions.push(newSub);
  saveSubscriptionsData(data);
  return newSub;
}

export function updateSubscription(id: string, updates: Partial<Subscription>): Subscription | null {
  const data = getSubscriptionsData();
  const idx = data.subscriptions.findIndex(s => s.id === id);
  if (idx === -1) return null;
  const updated = { ...data.subscriptions[idx]!, ...updates, updatedAt: new Date().toISOString() };
  data.subscriptions[idx] = updated;
  saveSubscriptionsData(data);
  return updated;
}

export function removeSubscription(id: string): boolean {
  const data = getSubscriptionsData();
  const before = data.subscriptions.length;
  data.subscriptions = data.subscriptions.filter(s => s.id !== id);
  if (data.subscriptions.length < before) {
    saveSubscriptionsData(data);
    return true;
  }
  return false;
}

// ---------- Bot global owners ----------
export interface BotOwners {
  owners: string[];
}

export function getBotOwners(): BotOwners {
  return readJson<BotOwners>("bot_owners.json", { owners: [] });
}

export function saveBotOwners(data: BotOwners): void {
  writeJson("bot_owners.json", data);
}

export function isBotOwner(userId: string): boolean {
  const data = getBotOwners();
  return data.owners.includes(userId);
}

export function addBotOwner(userId: string): void {
  const data = getBotOwners();
  if (!data.owners.includes(userId)) {
    data.owners.push(userId);
    saveBotOwners(data);
  }
}

export function removeBotOwner(userId: string): void {
  const data = getBotOwners();
  data.owners = data.owners.filter(id => id !== userId);
  saveBotOwners(data);
}
