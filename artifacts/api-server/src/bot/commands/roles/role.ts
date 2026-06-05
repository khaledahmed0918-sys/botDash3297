import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember, getRole, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("role", async (message, args) => {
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

  const argStart = message.mentions.members?.first() ? 1 : args[0] ? 1 : 0;
  const roleArg = args.slice(argStart).join(" ");
  if (!roleArg) return replyError(message, "حدد الرتبة.");

  const role = message.mentions.roles.first() ?? await getRole(message.guild, roleArg);
  if (!role) return replyError(message, "الرتبة غير موجودة.");

  if (target.roles.cache.has(role.id)) {
    await target.roles.remove(role);
    return replySuccess(message, `تم إزالة رتبة **${role.name}** من **${target.user.username}**.`);
  }
  await target.roles.add(role);
  await replySuccess(message, `تم إعطاء رتبة **${role.name}** لـ **${target.user.username}**.`);
});
