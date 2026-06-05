import { type Message, type GuildMember, type User, PermissionFlagsBits, type Guild, type Role, type GuildTextBasedChannel } from "discord.js";
import { nanoid } from "nanoid";

export function generateId(): string {
  return nanoid(10);
}

export function parseDuration(timeStr: string): number | null {
  const match = timeStr.match(/^(\d+)(s|m|h|d|w|mo|y)$/i);
  if (!match) return null;
  const value = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    mo: 30 * 24 * 60 * 60 * 1000,
    y: 365 * 24 * 60 * 60 * 1000,
  };
  return value * (multipliers[unit] ?? 0);
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(days / 365)}y`;
}

export function formatTimeRemaining(until: string): string {
  const remaining = new Date(until).getTime() - Date.now();
  if (remaining <= 0) return "expired";
  return formatDuration(remaining);
}

export async function getMember(guild: Guild, identifier: string): Promise<GuildMember | undefined> {
  const cleaned = identifier.replace(/[<@!>]/g, "");
  try {
    return await guild.members.fetch(cleaned);
  } catch {
    return undefined;
  }
}

export async function getUser(guild: Guild, identifier: string): Promise<User | undefined> {
  const member = await getMember(guild, identifier);
  if (member) return member.user;
  const cleaned = identifier.replace(/[<@!>]/g, "");
  try {
    return await guild.client.users.fetch(cleaned);
  } catch {
    return undefined;
  }
}

export function getHighestRole(member: GuildMember): Role {
  return member.roles.highest;
}

export function canModerate(moderator: GuildMember, target: GuildMember): boolean {
  if (target.id === moderator.guild.ownerId) return false;
  return moderator.roles.highest.position > target.roles.highest.position;
}

export function hasPermission(member: GuildMember, perm: bigint): boolean {
  return member.permissions.has(perm) || member.permissions.has(PermissionFlagsBits.Administrator);
}

export function isOwnerOrAdmin(member: GuildMember, botOwnerId?: string): boolean {
  return member.id === member.guild.ownerId ||
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    (botOwnerId ? member.id === botOwnerId : false);
}

export async function getChannel(guild: Guild, identifier: string): Promise<GuildTextBasedChannel | null> {
  const cleaned = identifier.replace(/[<#>]/g, "");
  const channel = guild.channels.cache.get(cleaned) ?? await guild.channels.fetch(cleaned).catch(() => null);
  if (channel && channel.isTextBased()) return channel as GuildTextBasedChannel;
  return null;
}

export async function getRole(guild: Guild, identifier: string): Promise<Role | null> {
  const cleaned = identifier.replace(/[<@&>]/g, "");
  const byId = guild.roles.cache.get(cleaned) ?? await guild.roles.fetch(cleaned).catch(() => null);
  if (byId) return byId;
  const byName = guild.roles.cache.find(r => r.name.toLowerCase() === identifier.toLowerCase());
  return byName ?? null;
}

export function parseColor(hex: string): number {
  const cleaned = hex.replace("#", "");
  const val = parseInt(cleaned, 16);
  if (isNaN(val)) return 0;
  return val;
}

export function colorToHex(color: number): string {
  return `#${color.toString(16).padStart(6, "0").toUpperCase()}`;
}

export function getRepliedMessage(message: Message): Message | undefined {
  return message.reference?.messageId ? message.channel.messages.cache.get(message.reference.messageId) : undefined;
}

export async function fetchRepliedMessage(message: Message): Promise<Message | null> {
  if (!message.reference?.messageId) return null;
  try {
    return await message.channel.messages.fetch(message.reference.messageId);
  } catch {
    return null;
  }
}

export function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleString("ar-SA");
}
