import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("prisonrole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const role = message.mentions.roles.first() ?? (args[0] ? await getRole(message.guild, args.join(" ")) : null);
  if (!role) return replyError(message, "الاستخدام: prisonrole @رتبة");
  updateGuildData(guildId, { prisonRoleId: role.id });
  await replySuccess(message, `تم تحديد **${role.name}** كرتبة السجن.`);
});
