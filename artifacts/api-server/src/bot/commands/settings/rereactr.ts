import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("rereactr", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const messageId = args[0];
  if (!messageId) return replyError(message, "الاستخدام: rereactr معرف_رسالة");
  const gd = getGuildData(guildId);
  const reactRoles = { ...(gd.reactRoles ?? {}) };
  delete reactRoles[messageId];
  updateGuildData(guildId, { reactRoles });
  await replySuccess(message, `تم إزالة ربط الرتب من الرسالة \`${messageId}\`.`);
});
