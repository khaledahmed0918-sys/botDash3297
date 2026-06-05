import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("img-wlc", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const attachment = message.attachments.first();
  if (!attachment) return replyError(message, "أرفق صورة الترحيب.");
  updateGuildData(guildId, { welcomeImageUrl: attachment.url, welcomeImageEnabled: true });
  await replySuccess(message, "تم تحديد صورة الترحيب.");
});
