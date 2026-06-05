import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getChannel } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("imgsys", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const channel = message.mentions.channels.first() ?? (args[0] ? await getChannel(message.guild, args[0]) : message.channel as any);
  if (!channel) return replyError(message, "القناة غير موجودة.");
  const gd = getGuildData(guildId);
  const imgOnlyChannels = [...(gd.imageOnlyChannels ?? [])];
  if (imgOnlyChannels.includes(channel.id)) {
    updateGuildData(guildId, { imageOnlyChannels: imgOnlyChannels.filter(id => id !== channel.id) });
    return replySuccess(message, `تم إلغاء قناة الصور فقط: <#${channel.id}>.`);
  }
  imgOnlyChannels.push(channel.id);
  updateGuildData(guildId, { imageOnlyChannels: imgOnlyChannels });
  await replySuccess(message, `تم تحديد <#${channel.id}> كقناة صور فقط.`);
});
