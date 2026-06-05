import { commands } from "../../client.js";
import { getChannel, formatDate } from "../../utils/helpers.js";
import { replyCustom } from "../../utils/reply.js";
import { ChannelType } from "discord.js";

commands.set("inchannel", async (message, args) => {
  let ch: any = args[0] ? await getChannel(message.guild, args[0]) : message.channel;
  if (!ch) ch = message.channel;

  const typeMap: Record<number, string> = {
    [ChannelType.GuildText]: "نصي",
    [ChannelType.GuildVoice]: "صوتي",
    [ChannelType.GuildCategory]: "كاتيقوري",
    [ChannelType.GuildAnnouncement]: "إعلانات",
    [ChannelType.GuildForum]: "فوروم",
    [ChannelType.GuildStageVoice]: "ستيج",
  };

  await replyCustom(message, {
    title: `معلومات #${ch.name}`,
    fields: [
      { name: "🆔 الآيدي", value: ch.id, inline: true },
      { name: "📋 النوع", value: typeMap[ch.type] ?? "غير معروف", inline: true },
      { name: "📅 تاريخ الإنشاء", value: formatDate(ch.createdAt), inline: true },
      { name: "📁 الكاتيقوري", value: ch.parent?.name ?? "لا يوجد", inline: true },
      { name: "👥 الأعضاء", value: `${ch.members?.size ?? 0}`, inline: true },
      { name: "📌 المنشور", value: ch.topic ?? "لا يوجد", inline: false },
    ],
  });
});
