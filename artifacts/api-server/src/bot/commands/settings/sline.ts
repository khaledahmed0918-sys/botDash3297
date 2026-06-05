import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("sline", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const emoji = args[0];
  if (!emoji) return replyError(message, "الاستخدام: sline ايموجي");
  const gd = getGuildData(guildId);
  const autoReactEmojis = [...(gd.autoReactEmojis ?? [])];
  if (!autoReactEmojis.includes(emoji)) {
    autoReactEmojis.push(emoji);
    updateGuildData(guildId, { autoReactEmojis });
    await replySuccess(message, `تم إضافة ايموجي الرد التلقائي: ${emoji}`);
  } else {
    await replyError(message, "الايموجي موجود بالفعل.");
  }
});
