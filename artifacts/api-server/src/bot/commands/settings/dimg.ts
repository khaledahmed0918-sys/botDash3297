import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getChannel } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("dimg", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  if (!args[0]) return replyError(message, "الاستخدام: dimg #قناة");
  const channel = message.mentions.channels.first() ?? await getChannel(message.guild, args[0]);
  if (!channel) return replyError(message, "القناة غير موجودة.");
  const gd = getGuildData(guildId);
  const autoLines = { ...(gd.autoLines ?? {}) };
  if (!autoLines[channel.id]) return replyError(message, "لا توجد صورة تلقائية في هذه القناة.");
  delete autoLines[channel.id];
  updateGuildData(guildId, { autoLines });
  await replySuccess(message, `تم إزالة الصورة التلقائية من <#${channel.id}> ✅`);
});
