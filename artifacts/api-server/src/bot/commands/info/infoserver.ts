import { commands } from "../../client.js";
import { formatDate } from "../../utils/helpers.js";
import { ChannelType } from "discord.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("infoserver", async (message) => {
  const guild = message.guild;

  const textChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildText).size;
  const voiceChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildVoice).size;
  const categories = guild.channels.cache.filter(c => c.type === ChannelType.GuildCategory).size;
  const bots = guild.members.cache.filter(m => m.user.bot).size;

  await replyCustom(message, {
    title: `معلومات ${guild.name}`,
    thumbnail: guild.iconURL({ size: 256 }) ?? undefined,
    fields: [
      { name: "🆔 الآيدي", value: guild.id, inline: true },
      { name: "👑 المالك", value: `<@${guild.ownerId}>`, inline: true },
      { name: "📅 تاريخ الإنشاء", value: formatDate(guild.createdAt), inline: true },
      { name: "👥 الأعضاء", value: `${guild.memberCount}`, inline: true },
      { name: "🤖 البوتات", value: `${bots}`, inline: true },
      { name: "🎭 الرتب", value: `${guild.roles.cache.size}`, inline: true },
      { name: "💬 نصي", value: `${textChannels}`, inline: true },
      { name: "🔊 صوتي", value: `${voiceChannels}`, inline: true },
      { name: "📁 كاتيقوري", value: `${categories}`, inline: true },
      { name: "😀 ايموجي", value: `${guild.emojis.cache.size}`, inline: true },
      { name: "🚀 بوست", value: `${guild.premiumSubscriptionCount ?? 0}`, inline: true },
      { name: "✅ التحقق", value: guild.verificationLevel.toString(), inline: true },
    ],
    timestamp: true,
  });
});
