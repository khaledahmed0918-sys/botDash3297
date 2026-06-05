import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("word", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const w = args.join(" ").toLowerCase();
  if (!w) return replyError(message, "اكتب الكلمة المحظورة.");
  const gd = getGuildData(guildId);
  const words = [...(gd.bannedWords ?? [])];
  if (words.includes(w)) {
    words.splice(words.indexOf(w), 1);
    updateGuildData(guildId, { bannedWords: words });
    return replySuccess(message, `تم إزالة الكلمة المحظورة: **${w}**.`);
  }
  words.push(w);
  updateGuildData(guildId, { bannedWords: words });
  await replySuccess(message, `تم إضافة الكلمة المحظورة: **${w}**.`);
});
