import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("sethere", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  let role = message.mentions.roles.first() ?? (args[0] ? await getRole(message.guild, args[0]) : null);
  if (!role) role = await message.guild.roles.create({ name: "Here", permissions: [PermissionFlagsBits.MentionEveryone] });
  else await role.setPermissions([...role.permissions.toArray(), "MentionEveryone"] as any);
  updateGuildData(guildId, { hereRoleId: role.id });
  await sendSuccess(message, `تم تحديد رتبة الهير: **${role.name}**.`);
});
