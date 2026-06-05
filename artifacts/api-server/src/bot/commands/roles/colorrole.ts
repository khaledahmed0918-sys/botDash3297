import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getRole, parseColor } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("colorrole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const roleArg = args[0];
  const colorArg = args[1];
  if (!roleArg || !colorArg) return replyError(message, "الاستخدام: colorrole رتبة #لون");

  const role = message.mentions.roles.first() ?? await getRole(message.guild, roleArg);
  if (!role) return replyError(message, "الرتبة غير موجودة.");

  try {
    await role.setColor(parseColor(colorArg));
    await replySuccess(message, `تم تغيير لون **${role.name}** إلى ${colorArg}.`);
  } catch {
    await replyError(message, "فشل تغيير اللون.");
  }
});
