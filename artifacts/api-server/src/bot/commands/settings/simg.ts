import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getChannel } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("simg", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const channelArg = args[0];
  const imageUrl = args[1];
  if (!channelArg || !imageUrl) return replyError(message, "الاستخدام: simg #قناة رابط_الصورة");
  const isValidUrl = /^https?:\/\/.+\.(png|jpg|jpeg|gif|webp)(\?.*)?$/i.test(imageUrl);
  if (!isValidUrl) return replyError(message, "الرابط غير صالح. يجب أن يكون رابط صورة مباشر (png/jpg/gif/webp).");
  const channel = message.mentions.channels.first() ?? await getChannel(message.guild, channelArg);
  if (!channel) return replyError(message, "القناة غير موجودة.");
  const gd = getGuildData(guildId);
  const autoLines = { ...(gd.autoLines ?? {}), [channel.id]: imageUrl };
  updateGuildData(guildId, { autoLines });
  await replySuccess(message, `تم تعيين صورة تلقائية في <#${channel.id}> ✅`);
});
