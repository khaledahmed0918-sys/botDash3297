import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("srole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const roleArg = args.join(" ");
  const role = message.mentions.roles.first() ?? (roleArg ? await getRole(message.guild, roleArg) : null);
  if (!role) return replyError(message, "الاستخدام: srole @رتبة");

  const gd = getGuildData(guildId);
  const autoRoles = [...(gd.autoRoles ?? [])];
  if (autoRoles.includes(role.id)) {
    autoRoles.splice(autoRoles.indexOf(role.id), 1);
    updateGuildData(guildId, { autoRoles });
    return replySuccess(message, `تم إزالة **${role.name}** من رتب الانضمام التلقائي.`);
  }
  autoRoles.push(role.id);
  updateGuildData(guildId, { autoRoles });
  await replySuccess(message, `تم إضافة **${role.name}** لرتب الانضمام التلقائي.`);
});
