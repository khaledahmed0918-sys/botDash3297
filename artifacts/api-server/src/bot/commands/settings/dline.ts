import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("dline", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const emoji = args[0];
  if (!emoji) return replyError(message, "الاستخدام: dline ايموجي");
  const gd = getGuildData(guildId);
  const autoReactEmojis = (gd.autoReactEmojis ?? []).filter(e => e !== emoji);
  updateGuildData(guildId, { autoReactEmojis });
  await replySuccess(message, `تم إزالة ايموجي: ${emoji}`);
});
