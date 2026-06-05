import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildModLog, saveGuildModLog, addModEntry } from "../../data.js";
import { getMember, generateId, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("warn", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  const argStart = message.mentions.members?.first() ? 1 : args[0] ? 1 : 0;
  const reason = args.slice(argStart).join(" ") || "لم يتم تحديد سبب";
  const attachments = [...message.attachments.values()].map(a => a.url);
  const id = generateId();

  const modLog = getGuildModLog(guildId);
  modLog.warnings.push({ id, userId: target.id, username: target.user.username, moderatorId: message.author.id, moderatorName: message.author.username, reason, timestamp: new Date().toISOString(), guildId, attachments });
  saveGuildModLog(guildId, modLog);
  addModEntry(target.id, { id, type: "warn", guildId, moderatorId: message.author.id, moderatorName: message.author.username, reason, timestamp: new Date().toISOString(), attachments });

  const warnCount = modLog.warnings.filter(w => w.userId === target!.id).length;

  logToChannel(guildId, "warn-log", createEmbed(guildId, {
    title: "⚠️ تحذير عضو",
    fields: [
      { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
      { name: "المشرف", value: `${message.author.tag}`, inline: true },
      { name: "عدد التحذيرات", value: `${warnCount}`, inline: true },
      { name: "السبب", value: reason, inline: false },
    ],
    thumbnail: target.user.displayAvatarURL({ size: 64 }),
    color: Colors.Yellow,
    timestamp: true,
  })).catch(() => null);

  await replySuccess(message, `تم تحذير **${target.user.username}** (تحذير رقم ${warnCount})\nالسبب: ${reason}`);
});
