import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("setscreen", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  let role = message.mentions.roles.first() ?? (args[0] ? await getRole(message.guild, args[0]) : null);
  if (!role) role = await message.guild.roles.create({ name: "Screen Share", permissions: [PermissionFlagsBits.Stream] });
  updateGuildData(guildId, { screenRoleId: role.id });
  await sendSuccess(message, `تم تحديد رتبة مشاركة الشاشة: **${role.name}**.`);
});
