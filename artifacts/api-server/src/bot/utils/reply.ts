import type { Message, ColorResolvable } from "discord.js";
import { EmbedBuilder, Colors } from "discord.js";
import { getGuildData } from "../data.js";

export interface ReplyOptions {
  title?: string;
  description?: string;
  color?: ColorResolvable;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  thumbnail?: string;
  image?: string;
  footer?: string;
  timestamp?: boolean;
}

function isEmbedMode(guildId: string): boolean {
  return getGuildData(guildId).embedMode ?? false;
}

function buildEmbed(options: ReplyOptions): EmbedBuilder {
  const embed = new EmbedBuilder();
  if (options.title) embed.setTitle(options.title);
  if (options.description) embed.setDescription(options.description);
  embed.setColor(options.color ?? Colors.Blurple);
  if (options.fields?.length) embed.addFields(options.fields);
  if (options.thumbnail) embed.setThumbnail(options.thumbnail);
  if (options.image) embed.setImage(options.image);
  if (options.footer) embed.setFooter({ text: options.footer });
  if (options.timestamp) embed.setTimestamp();
  return embed;
}

function toPlainText(options: ReplyOptions): string {
  const parts: string[] = [];
  if (options.title) parts.push(`**${options.title}**`);
  if (options.description) parts.push(options.description);
  if (options.image) parts.push(options.image);
  if (options.fields?.length) {
    for (const f of options.fields) {
      parts.push(`**${f.name}:** ${f.value}`);
    }
  }
  if (options.footer) parts.push(`*${options.footer}*`);
  return parts.join("\n") || "\u200b";
}

// ─── reply (direct reply to message) ─────────────────────────────────────────

export async function replySuccess(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return message.reply({ embeds: [buildEmbed({ title: title ?? "✅ تم", description, color: Colors.Green })] });
  }
  return message.reply({ content: `✅ ${description}` });
}

export async function replyError(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return message.reply({ embeds: [buildEmbed({ title: title ?? "❌ خطأ", description, color: Colors.Red })] });
  }
  return message.reply({ content: `❌ ${description}` });
}

export async function replyInfo(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return message.reply({ embeds: [buildEmbed({ title: title ?? "ℹ️ معلومات", description, color: Colors.Blurple })] });
  }
  return message.reply({ content: `ℹ️ ${description}` });
}

export async function replyWarn(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return message.reply({ embeds: [buildEmbed({ title: title ?? "⚠️ تحذير", description, color: Colors.Yellow })] });
  }
  return message.reply({ content: `⚠️ ${description}` });
}

export async function replyCustom(message: Message<true>, options: ReplyOptions): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return message.reply({ embeds: [buildEmbed(options)] });
  }
  return message.reply({ content: toPlainText(options) });
}

// ─── send (channel.send) ──────────────────────────────────────────────────────

export async function sendSuccess(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return (message.channel as any).send({ embeds: [buildEmbed({ title: title ?? "✅ تم", description, color: Colors.Green })] });
  }
  return (message.channel as any).send({ content: `✅ ${description}` });
}

export async function sendError(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return (message.channel as any).send({ embeds: [buildEmbed({ title: title ?? "❌ خطأ", description, color: Colors.Red })] });
  }
  return (message.channel as any).send({ content: `❌ ${description}` });
}

export async function sendInfo(message: Message<true>, description: string, title?: string): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return (message.channel as any).send({ embeds: [buildEmbed({ title: title ?? "ℹ️ معلومات", description, color: Colors.Blurple })] });
  }
  return (message.channel as any).send({ content: `ℹ️ ${description}` });
}

export async function sendCustom(message: Message<true>, options: ReplyOptions): Promise<Message> {
  const guildId = message.guild.id;
  if (isEmbedMode(guildId)) {
    return (message.channel as any).send({ embeds: [buildEmbed(options)] });
  }
  return (message.channel as any).send({ content: toPlainText(options) });
}

// ─── edit (editing a previously sent message) ────────────────────────────────

export async function editSuccess(sent: Message, guildId: string, description: string, title?: string): Promise<Message> {
  if (isEmbedMode(guildId)) {
    return sent.edit({ embeds: [buildEmbed({ title: title ?? "✅ تم", description, color: Colors.Green })], content: null });
  }
  return sent.edit({ content: `✅ ${description}`, embeds: [] });
}

export async function editError(sent: Message, guildId: string, description: string, title?: string): Promise<Message> {
  if (isEmbedMode(guildId)) {
    return sent.edit({ embeds: [buildEmbed({ title: title ?? "❌ خطأ", description, color: Colors.Red })], content: null });
  }
  return sent.edit({ content: `❌ ${description}`, embeds: [] });
}

export async function editInfo(sent: Message, guildId: string, description: string, title?: string): Promise<Message> {
  if (isEmbedMode(guildId)) {
    return sent.edit({ embeds: [buildEmbed({ title: title ?? "ℹ️ معلومات", description, color: Colors.Blurple })], content: null });
  }
  return sent.edit({ content: `ℹ️ ${description}`, embeds: [] });
}

export async function editCustom(sent: Message, guildId: string, options: ReplyOptions): Promise<Message> {
  if (isEmbedMode(guildId)) {
    return sent.edit({ embeds: [buildEmbed(options)], content: null });
  }
  return sent.edit({ content: toPlainText(options), embeds: [] });
}

// ─── Expose buildEmbed and isEmbedMode for commands that need embed always ───
export { buildEmbed, isEmbedMode };

// ─── Legacy ───────────────────────────────────────────────────────────────────
export async function send(message: Message, options: { embeds?: EmbedBuilder[]; content?: string; components?: unknown[]; files?: unknown[] }): Promise<void> {
  await (message.channel as any).send(options);
}

export async function reply(message: Message, options: { embeds?: EmbedBuilder[]; content?: string; components?: unknown[] }): Promise<void> {
  await message.reply(options as any);
}
