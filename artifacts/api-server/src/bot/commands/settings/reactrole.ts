import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("reactrole", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const messageId = args[0];
  const emoji = args[1];
  const roleArg = args.slice(2).join(" ");
  if (!messageId || !emoji || !roleArg) return replyError(message, "الاستخدام: reactrole معرف_رسالة ايموجي @رتبة");
  const role = message.mentions.roles.first() ?? await getRole(message.guild, roleArg);
  if (!role) return replyError(message, "الرتبة غير موجودة.");
  const gd = getGuildData(guildId);
  const reactRoles = { ...(gd.reactRoles ?? {}) };
  if (!reactRoles[messageId]) reactRoles[messageId] = {};
  const customMatch = emoji.match(/^<a?:([^:]+):(\d+)>$/);
  const emojiKey = customMatch ? customMatch[2]! : emoji;
  if (!reactRoles[messageId][emojiKey]) reactRoles[messageId][emojiKey] = [];
  if (!reactRoles[messageId][emojiKey].includes(role.id)) reactRoles[messageId][emojiKey].push(role.id);
  updateGuildData(guildId, { reactRoles });
  await replySuccess(message, `تم ربط ${emoji} برتبة **${role.name}** على الرسالة \`${messageId}\`.`);
});
