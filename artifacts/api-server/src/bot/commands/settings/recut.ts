import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("recut", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const shortcut = args[0];
  if (!shortcut) return replyError(message, "الاستخدام: recut اسم_الاختصار");
  const gd = getGuildData(guildId);
  const shortcuts = { ...(gd.shortcuts ?? {}) };
  if (!shortcuts[shortcut]) return replyError(message, "الاختصار غير موجود.");
  delete shortcuts[shortcut];
  updateGuildData(guildId, { shortcuts });
  await replySuccess(message, `تم حذف الاختصار \`${shortcut}\`.`);
});
