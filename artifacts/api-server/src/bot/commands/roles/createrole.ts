import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { parseColor } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("createrole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const name = args[0];
  if (!name) return replyError(message, "الاستخدام: createrole اسم_الرتبة [#لون]");

  const colorArg = args[1];
  const color = colorArg ? parseColor(colorArg) : 0;

  try {
    const role = await message.guild.roles.create({ name, color, reason: `بواسطة ${message.author.username}` });
    await replySuccess(message, `تم إنشاء رتبة **${role.name}** (${role.id}).`);
  } catch {
    await replyError(message, "فشل إنشاء الرتبة.");
  }
});
