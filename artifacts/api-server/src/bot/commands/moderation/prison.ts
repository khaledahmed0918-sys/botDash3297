import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData, getGuildModLog, saveGuildModLog, getUserData, saveUserData } from "../../data.js";
import { getMember, parseDuration, formatDuration, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, sendSuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";
import { prisonTimers, releasePrison } from "./_shared.js";

commands.set("prison", async (message, args) => {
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

  let gd = getGuildData(guildId);
  let prisonRole = gd.prisonRoleId ? message.guild.roles.cache.get(gd.prisonRoleId) : null;
  if (!prisonRole) {
    prisonRole = await message.guild.roles.create({ name: "Prisoner", color: 0x808080, permissions: [] });
    gd = updateGuildData(guildId, { prisonRoleId: prisonRole.id });
  }

  const argStart = message.mentions.members?.first() ? 1 : args[0] ? 1 : 0;
  const durationStr = args[argStart];
  const durationMs = durationStr ? parseDuration(durationStr) : null;
  const reason = args.slice(durationMs ? argStart + 1 : argStart).join(" ") || "لم يتم تحديد سبب";

  const userData = getUserData(target.id);
  userData.savedRoles = target.roles.cache.filter(r => r.id !== message.guild.id && r.id !== prisonRole!.id).map(r => r.id);
  userData.prisonReason = reason;
  userData.prisonGuildId = guildId;
  if (durationMs) userData.prisonUntil = new Date(Date.now() + durationMs).toISOString();
  saveUserData(target.id, userData);

  for (const [, role] of target.roles.cache) {
    if (role.id !== message.guild.id && role.id !== prisonRole!.id) {
      await target.roles.remove(role).catch(() => null);
    }
  }
  await target.roles.add(prisonRole);

  const modLog = getGuildModLog(guildId);
  modLog.prisons.push({ userId: target.id, username: target.user.username, moderatorId: message.author.id, moderatorName: message.author.username, duration: durationMs ? formatDuration(durationMs) : undefined, reason, timestamp: new Date().toISOString(), guildId });
  saveGuildModLog(guildId, modLog);

  const logEmbed = createEmbed(guildId, {
    title: "🔒 سجن عضو",
    fields: [
      { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
      { name: "المشرف", value: `${message.author.tag}`, inline: true },
      { name: "المدة", value: durationMs ? formatDuration(durationMs) : "حتى الرفع اليدوي", inline: true },
      { name: "السبب", value: reason, inline: false },
    ],
    thumbnail: target.user.displayAvatarURL({ size: 64 }),
    color: Colors.Grey,
    timestamp: true,
  });

  if (gd.prisonLogChannelId) {
    const logCh = message.guild.channels.cache.get(gd.prisonLogChannelId);
    if (logCh?.isTextBased()) await logCh.send({ embeds: [logEmbed] }).catch(() => null);
  }
  logToChannel(guildId, "jail-log", logEmbed).catch(() => null);

  if (durationMs) {
    const timer = setTimeout(() => releasePrison(guildId, target!.id).catch(() => null), durationMs);
    prisonTimers.set(`${guildId}:${target.id}`, timer);
  }

  await sendSuccess(message, `تم سجن **${target.user.username}** — ${reason}${durationMs ? ` لمدة ${formatDuration(durationMs)}` : " حتى الرفع اليدوي"}`);
});
