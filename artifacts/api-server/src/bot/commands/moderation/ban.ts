import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildModLog, saveGuildModLog, addModEntry } from "../../data.js";
import { getMember, canModerate, generateId, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("ban", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.BanMembers)) {
    return replyError(message, "ليس لديك صلاحية البان.");
  }

  let userId = message.mentions.users.first()?.id;
  if (!userId) {
    const replied = await fetchRepliedMessage(message);
    if (replied) userId = replied.author.id;
  }
  if (!userId && args[0]) userId = args[0].replace(/[<@!>]/g, "");
  if (!userId) return replyError(message, "حدد العضو.");

  const member = await getMember(message.guild, userId);
  if (member) {
    if (!canModerate(message.member!, member)) {
      return replyError(message, "لا تستطيع حظر هذا العضو — رتبته أعلى.");
    }
  }

  const argStart = message.mentions.users.first() ? 1 : args[0] ? 1 : 0;
  const reason = args.slice(argStart).join(" ") || "لم يتم تحديد سبب";
  const attachments = [...message.attachments.values()].map(a => a.url);

  try {
    const user = await message.client.users.fetch(userId);
    await message.guild.members.ban(userId, { reason });

    const modLog = getGuildModLog(guildId);
    modLog.bans.push({
      userId,
      username: user.username,
      moderatorId: message.author.id,
      moderatorName: message.author.username,
      reason,
      timestamp: new Date().toISOString(),
      guildId,
      attachments,
    });
    saveGuildModLog(guildId, modLog);
    addModEntry(userId, { id: generateId(), type: "ban", guildId, moderatorId: message.author.id, moderatorName: message.author.username, reason, timestamp: new Date().toISOString(), attachments });

    logToChannel(guildId, "ban", createEmbed(guildId, {
      title: "🔨 حظر عضو",
      fields: [
        { name: "العضو", value: `${user.tag} (${userId})`, inline: true },
        { name: "المشرف", value: `${message.author.tag}`, inline: true },
        { name: "السبب", value: reason, inline: false },
      ],
      thumbnail: user.displayAvatarURL({ size: 64 }),
      color: Colors.DarkRed,
      timestamp: true,
    })).catch(() => null);

    await replySuccess(message, `تم حظر **${user.username}**\nالسبب: ${reason}`);
  } catch {
    await replyError(message, "فشل تنفيذ الحظر.");
  }
});
