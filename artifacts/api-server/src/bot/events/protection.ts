import { type Message, PermissionFlagsBits, type GuildTextBasedChannel, Colors } from "discord.js";
import { GuildData, getGuildData, getGuildModLog, saveGuildModLog } from "../data.js";
import { spamTracker } from "../client.js";
import { createEmbed } from "../utils/embed.js";
import { logToChannel } from "../utils/logChannel.js";

const URL_REGEX = /https?:\/\/[^\s]+/i;
const GIF_URL_REGEX = /https?:\/\/[^\s]*\.gif[^\s]*/i;
const TENOR_GIPHY_REGEX = /https?:\/\/(tenor\.com|giphy\.com|media\.tenor\.com|i\.giphy\.com)[^\s]*/i;

async function sendProtectionLog(message: Message, guildData: GuildData, action: string, detail?: string): Promise<void> {
  const guildId = message.guild!.id;

  // Log to protectionLogChannelId (legacy)
  if (guildData.protectionLogChannelId) {
    const logCh = message.guild!.channels.cache.get(guildData.protectionLogChannelId);
    if (logCh?.isTextBased()) {
      await logCh.send({ embeds: [createEmbed(guildId, {
        title: `🛡️ حماية — ${action}`,
        fields: [
          { name: "العضو", value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: "القناة", value: `<#${message.channel.id}>`, inline: true },
          ...(detail ? [{ name: "التفاصيل", value: detail, inline: false }] : []),
        ],
        color: Colors.Orange,
        timestamp: true,
      })] }).catch(() => null);
    }
  }
}

export async function handleAntispam(message: Message, guildData: GuildData): Promise<boolean> {
  const key = `${message.guild!.id}:${message.author.id}`;
  const tracker = spamTracker.get(key);

  if (!tracker) {
    const timer = setTimeout(() => spamTracker.delete(key), 5000);
    spamTracker.set(key, { count: 1, timer });
    return false;
  }

  tracker.count++;
  if (tracker.count >= 5) {
    clearTimeout(tracker.timer);
    spamTracker.delete(key);
    try {
      const member = await message.guild!.members.fetch(message.author.id);
      await member.timeout(10000, "Anti-spam: too many messages");
      await message.reply(`${message.author} تم إعطاؤك تايم اوت 10 ثواني بسبب السبام.`);
      await sendProtectionLog(message, guildData, "Anti-Spam", "تجاوز الحد المسموح من الرسائل");
    } catch { /* ignore */ }
    return true;
  }
  return false;
}

export async function handleAntilink(message: Message, guildData: GuildData): Promise<boolean> {
  const hasGif = GIF_URL_REGEX.test(message.content) || TENOR_GIPHY_REGEX.test(message.content);

  if (hasGif && !guildData.antigif) return false;

  const hasUrl = URL_REGEX.test(message.content);
  if (!hasUrl) return false;

  try {
    await message.delete();
    const member = await message.guild!.members.fetch(message.author.id);
    await member.timeout(3 * 60 * 1000, "Anti-link: sent a link");
    const reply = await (message.channel as GuildTextBasedChannel).send(`${message.author} تم حذف رسالتك وإعطاؤك تايم اوت 3 دقائق بسبب إرسال رابط.`);
    setTimeout(() => reply.delete().catch(() => null), 5000);
    await sendProtectionLog(message, guildData, "Anti-Link", message.content.slice(0, 200));
  } catch { /* ignore */ }
  return true;
}

export async function handleAntigif(message: Message, _guildData: GuildData): Promise<boolean> {
  const hasGif = GIF_URL_REGEX.test(message.content) || TENOR_GIPHY_REGEX.test(message.content);
  if (!hasGif) return false;

  try {
    await message.delete();
    const member = await message.guild!.members.fetch(message.author.id);
    await member.timeout(60 * 1000, "Anti-gif");
    const r = await (message.channel as GuildTextBasedChannel).send(`${message.author} ممنوع إرسال صور متحركة.`);
    setTimeout(() => r.delete().catch(() => null), 5000);
    await sendProtectionLog(message, _guildData, "Anti-GIF");
  } catch { /* ignore */ }
  return true;
}

export async function handleWord(message: Message, guildData: GuildData): Promise<boolean> {
  const words = guildData.bannedWords ?? [];
  const lower = message.content.toLowerCase();
  const found = words.find(w => lower.includes(w.toLowerCase()));
  if (!found) return false;

  try {
    await message.delete();
    const member = await message.guild!.members.fetch(message.author.id);
    await member.timeout(10 * 1000, `Banned word: ${found}`);
    const r = await (message.channel as GuildTextBasedChannel).send(`${message.author} استخدمت كلمة محظورة.`);
    setTimeout(() => r.delete().catch(() => null), 5000);

    // Log to protection channel + black-list-log
    await sendProtectionLog(message, guildData, "كلمة محظورة", `الكلمة: **${found}**`);
    logToChannel(message.guild!.id, "black-list-log", createEmbed(message.guild!.id, {
      title: "🚫 كلمة محظورة",
      fields: [
        { name: "العضو", value: `${message.author.tag} (${message.author.id})`, inline: true },
        { name: "القناة", value: `<#${message.channel.id}>`, inline: true },
        { name: "الكلمة المحظورة", value: found, inline: true },
        { name: "الرسالة الأصلية", value: message.content.slice(0, 512), inline: false },
      ],
      color: Colors.DarkRed,
      timestamp: true,
    })).catch(() => null);
  } catch { /* ignore */ }
  return true;
}

export async function handleAutoReaction(message: Message, guildData: GuildData): Promise<void> {
  const emojis = guildData.autoReactEmojis ?? [];
  if (!emojis.length) return;
  for (const emoji of emojis) {
    try { await message.react(emoji); } catch { /* ignore */ }
  }
}

export async function handleAutoLine(message: Message, guildData: GuildData): Promise<void> {
  const imageUrl = guildData.autoLines?.[message.channel.id];
  if (!imageUrl) return;
  try {
    await (message.channel as GuildTextBasedChannel).send({ files: [imageUrl] });
  } catch { /* ignore */ }
}

export async function handleImageSys(message: Message): Promise<void> {
  const hasMedia = message.attachments.size > 0 || message.embeds.some(e => e.image || e.video);
  if (hasMedia) return;
  if (message.content && message.attachments.size === 0) {
    try {
      await message.delete();
    } catch { /* ignore */ }
  }
}
