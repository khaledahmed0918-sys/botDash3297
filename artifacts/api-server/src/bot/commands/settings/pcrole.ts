import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("pcrole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  let role = message.mentions.roles.first() ?? (args[0] ? await getRole(message.guild, args.join(" ")) : null);
  if (!role) {
    role = await message.guild.roles.create({ name: "PC", permissions: [PermissionFlagsBits.AttachFiles] });
  } else {
    await role.setPermissions([...role.permissions.toArray(), "AttachFiles"] as any);
  }
  updateGuildData(guildId, { imageRoleId: role.id });
  await replySuccess(message, `تم تحديد رتبة الصور (PC): **${role.name}**.`);
});
