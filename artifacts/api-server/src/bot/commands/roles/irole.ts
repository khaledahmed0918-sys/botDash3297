import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("irole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const roleArg = args.join(" ");
  const role = message.mentions.roles.first() ?? (roleArg ? await getRole(message.guild, roleArg) : null);
  if (!role) return replyError(message, "الاستخدام: irole @رتبة");

  try {
    await role.setMentionable(!role.mentionable);
    await replySuccess(message, `تم ${role.mentionable ? "تفعيل" : "إيقاف"} المنشن لرتبة **${role.name}**.`);
  } catch {
    await replyError(message, "فشل تعديل الرتبة.");
  }
});
