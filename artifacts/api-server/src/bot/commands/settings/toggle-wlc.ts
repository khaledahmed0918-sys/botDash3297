import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("toggle-wlc", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const gd = getGuildData(guildId);
  const on = args[0]?.toLowerCase() === "on" ? true : args[0]?.toLowerCase() === "off" ? false : !(gd.welcomeEnabled ?? false);
  updateGuildData(guildId, { welcomeEnabled: on });
  await replySuccess(message, `تم ${on ? "تفعيل" : "إيقاف"} رسالة الترحيب.`);
});
