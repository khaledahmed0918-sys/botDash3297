import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, getGuildModLog, saveGuildModLog, addModEntry, getUserData, saveUserData } from "../../data.js";
import { getMember, canModerate, parseDuration, formatDuration, generateId, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";
import { muteTimers, releaseMute } from "./_shared.js";

commands.set("mute", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");
  if (!canModerate(message.member!, target)) return replyError(message, "لا تستطيع تنفيذ هذا على هذا العضو.");

  const gd = getGuildData(guildId);
  if (!gd.muteRoleId) return replyError(message, "لم يتم تحديد رتبة الميوت. استخدم muterole.");

  const muteRole = message.guild.roles.cache.get(gd.muteRoleId);
  if (!muteRole) return replyError(message, "رتبة الميوت غير موجودة.");

  const argStart = message.mentions.members?.first() ? 1 : args[0] ? 1 : 0;
  const durationStr = args[argStart];
  const durationMs = durationStr ? parseDuration(durationStr) : null;
  const reason = args.slice(durationMs ? argStart + 1 : argStart).join(" ") || "لم يتم تحديد سبب";
  const attachments = [...message.attachments.values()].map(a => a.url);

  await target.roles.add(muteRole, reason);

  const modLog = getGuildModLog(guildId);
  const id = generateId();
  modLog.mutes.push({ userId: target.id, username: target.user.username, moderatorId: message.author.id, moderatorName: message.author.username, duration: durationMs ? formatDuration(durationMs) : undefined, reason, timestamp: new Date().toISOString(), guildId, attachments });
  saveGuildModLog(guildId, modLog);
  addModEntry(target.id, { id, type: "mute", guildId, moderatorId: message.author.id, moderatorName: message.author.username, reason, timestamp: new Date().toISOString(), duration: durationMs ? formatDuration(durationMs) : undefined, attachments });

  if (durationMs) {
    const muteEndAt = new Date(Date.now() + durationMs).toISOString();
    const userData = getUserData(target.id);
    userData.muteUntil = muteEndAt;
    userData.muteGuildId = guildId;
    saveUserData(target.id, userData);
    const timer = setTimeout(() => releaseMute(guildId, target!.id).catch(() => null), durationMs);
    muteTimers.set(`${guildId}:${target.id}`, timer);
  }

  const logEmbed = createEmbed(guildId, {
    title: "🔇 ميوت عضو",
    fields: [
      { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
      { name: "المشرف", value: `${message.author.tag}`, inline: true },
      { name: "المدة", value: durationMs ? formatDuration(durationMs) : "دائم", inline: true },
      { name: "السبب", value: reason, inline: false },
    ],
    thumbnail: target.user.displayAvatarURL({ size: 64 }),
    color: Colors.Grey,
    timestamp: true,
  });

  if (gd.muteLogChannelId) {
    const logCh = message.guild.channels.cache.get(gd.muteLogChannelId);
    if (logCh?.isTextBased()) await logCh.send({ embeds: [logEmbed] }).catch(() => null);
  }
  logToChannel(guildId, "mutes", logEmbed).catch(() => null);

  await replySuccess(message, `تم ميوت **${target.user.username}**${durationMs ? ` لمدة ${formatDuration(durationMs)}` : ""}\nالسبب: ${reason}`);
});
