import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("toggleco", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const on = args[0]?.toLowerCase() === "on";
  updateGuildData(guildId, { colorSystemEnabled: on });
  await sendSuccess(message, `تم ${on ? "تفعيل" : "إيقاف"} نظام الألوان.`);
});
