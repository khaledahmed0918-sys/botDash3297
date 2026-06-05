import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("dsimg", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  updateGuildData(guildId, { autoLines: {} });
  await replySuccess(message, "تم حذف جميع الصور التلقائية من كل القنوات ✅");
});
