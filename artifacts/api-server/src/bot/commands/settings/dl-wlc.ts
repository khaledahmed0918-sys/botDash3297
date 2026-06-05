import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("dl-wlc", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  updateGuildData(guildId, { welcomeImageUrl: undefined, welcomeImageEnabled: false, welcomeImageCoords: undefined });
  await replySuccess(message, "تم حذف إعدادات صورة الترحيب.");
});
