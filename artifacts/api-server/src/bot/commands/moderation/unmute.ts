import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, getUserData, saveUserData } from "../../data.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";
import { muteTimers } from "./_shared.js";

commands.set("unmute", async (message, args) => {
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

  const gd = getGuildData(guildId);
  if (!gd.muteRoleId) return replyError(message, "لم يتم تحديد رتبة الميوت.");

  const muteRole = message.guild.roles.cache.get(gd.muteRoleId);
  if (!muteRole) return replyError(message, "رتبة الميوت غير موجودة.");

  await target.roles.remove(muteRole);
  const timer = muteTimers.get(`${guildId}:${target.id}`);
  if (timer) { clearTimeout(timer); muteTimers.delete(`${guildId}:${target.id}`); }
  const userData = getUserData(target.id);
  userData.muteUntil = undefined;
  userData.muteGuildId = undefined;
  saveUserData(target.id, userData);

  logToChannel(guildId, "mutes", createEmbed(guildId, {
    title: "🔊 رفع الميوت",
    fields: [
      { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
      { name: "المشرف", value: `${message.author.tag}`, inline: true },
    ],
    thumbnail: target.user.displayAvatarURL({ size: 64 }),
    color: Colors.Green,
    timestamp: true,
  })).catch(() => null);

  await replySuccess(message, `تم رفع الميوت عن **${target.user.username}**.`);
});
