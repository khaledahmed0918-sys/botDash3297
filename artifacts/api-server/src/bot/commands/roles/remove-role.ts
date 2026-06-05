import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember, getRole, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("remove-role", async (message, args) => {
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
  const role = message.mentions.roles.first() ?? (roleArg ? await getRole(message.guild, roleArg) : null);
  if (!role) return replyError(message, "حدد الرتبة.");

  await target.roles.remove(role).catch(() => null);
  await replySuccess(message, `تم إزالة رتبة **${role.name}** من **${target.user.username}**.`);
});
