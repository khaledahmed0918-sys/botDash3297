import { EmbedBuilder, type ColorResolvable, Colors } from "discord.js";
import { getGuildData } from "../data.js";

export function createEmbed(guildId: string | null, options: {
  title?: string;
  description?: string;
  color?: ColorResolvable;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  thumbnail?: string;
  image?: string;
  footer?: string;
  timestamp?: boolean;
}): EmbedBuilder {
  const embed = new EmbedBuilder();

  if (options.title) embed.setTitle(options.title);
  if (options.description) embed.setDescription(options.description);
  embed.setColor(options.color ?? Colors.Blurple);
  if (options.fields) embed.addFields(options.fields);
  if (options.thumbnail) embed.setThumbnail(options.thumbnail);
  if (options.image) embed.setImage(options.image);
  if (options.footer) embed.setFooter({ text: options.footer });
  if (options.timestamp) embed.setTimestamp();

  return embed;
}

export function successEmbed(guildId: string, description: string, title?: string) {
  return createEmbed(guildId, { title: title ?? "✅ تم", description, color: Colors.Green });
}

export function errorEmbed(guildId: string, description: string, title?: string) {
  return createEmbed(guildId, { title: title ?? "❌ خطأ", description, color: Colors.Red });
}

export function infoEmbed(guildId: string, description: string, title?: string) {
  return createEmbed(guildId, { title: title ?? "ℹ️ معلومات", description, color: Colors.Blurple });
}

export function warnEmbed(guildId: string, description: string, title?: string) {
  return createEmbed(guildId, { title: title ?? "⚠️ تحذير", description, color: Colors.Yellow });
}
