import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replyInfo, editSuccess } from "../../utils/reply.js";

commands.set("roleall", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const roleArg = args.join(" ");
  if (!roleArg) return replyError(message, "حدد الرتبة.");

  const role = message.mentions.roles.first() ?? await getRole(message.guild, roleArg);
  if (!role) return replyError(message, "الرتبة غير موجودة.");

  const msg = await replyInfo(message, `⏳ جاري إعطاء رتبة **${role.name}** لجميع الأعضاء...`);
  const members = await message.guild.members.fetch();
  let count = 0;
  for (const [, m] of members) {
    if (!m.user.bot && !m.roles.cache.has(role.id)) {
      await m.roles.add(role).catch(() => null);
      count++;
    }
  }
  await editSuccess(msg, guildId, `تم إعطاء رتبة **${role.name}** لـ **${count}** عضو.`);
});
