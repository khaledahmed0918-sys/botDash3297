import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildModLog, saveGuildModLog, addModEntry } from "../../data.js";
import { getMember, canModerate, generateId, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("kick", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.KickMembers)) {
    return replyError(message, "ليس لديك صلاحية الطرد.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  if (!canModerate(message.member!, target)) {
    return replyError(message, "لا تستطيع طرد هذا العضو — رتبته أعلى.");
  }

  const argStart = message.mentions.members?.first() ? 1 : args[0] ? 1 : 0;
  const reason = args.slice(argStart).join(" ") || "لم يتم تحديد سبب";
  const attachments = [...message.attachments.values()].map(a => a.url);

  try {
    await target.kick(reason);
    const modLog = getGuildModLog(guildId);
    modLog.kicks.push({
      userId: target.id, username: target.user.username,
      moderatorId: message.author.id, moderatorName: message.author.username,
      reason, timestamp: new Date().toISOString(), guildId, attachments,
    });
    saveGuildModLog(guildId, modLog);
    addModEntry(target.id, { id: generateId(), type: "kick", guildId, moderatorId: message.author.id, moderatorName: message.author.username, reason, timestamp: new Date().toISOString(), attachments });

    logToChannel(guildId, "kick", createEmbed(guildId, {
      title: "👢 طرد عضو",
      fields: [
        { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
        { name: "المشرف", value: `${message.author.tag}`, inline: true },
        { name: "السبب", value: reason, inline: false },
      ],
      thumbnail: target.user.displayAvatarURL({ size: 64 }),
      color: Colors.Orange,
      timestamp: true,
    })).catch(() => null);

    await replySuccess(message, `تم طرد **${target.user.username}**\nالسبب: ${reason}`);
  } catch {
    await replyError(message, "فشل الطرد.");
  }
});
