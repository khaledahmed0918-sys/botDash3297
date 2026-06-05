import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { getMember } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("here", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const gd = getGuildData(guildId);
  if (!gd.hereRoleId) return replyError(message, "لم يتم تحديد رتبة الهير. استخدم sethere.");
  const target = message.mentions.members?.first() ?? (args[0] ? await getMember(message.guild, args[0]) : null);
  if (!target) return replyError(message, "حدد العضو.");
  const role = message.guild.roles.cache.get(gd.hereRoleId);
  if (!role) return replyError(message, "الرتبة غير موجودة.");
  if (target.roles.cache.has(role.id)) {
    await target.roles.remove(role);
    return sendSuccess(message, `تم إزالة رتبة الهير من **${target.user.username}**.`);
  }
  await target.roles.add(role);
  await sendSuccess(message, `تم إعطاء رتبة الهير لـ **${target.user.username}**.`);
});
