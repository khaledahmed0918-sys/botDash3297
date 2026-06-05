import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replyInfo } from "../../utils/reply.js";

commands.set("t", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const gd = getGuildData(guildId);
  if (!gd.welcomeEnabled) {
    return replyInfo(message, "رسالة الترحيب غير مفعلة.\nفعّلها أولاً: `toggle-wlc on`");
  }

  const testMsg = (gd.welcomeMessage ?? `مرحباً بك **${message.author.username}** في **${message.guild.name}**!`)
    .replace("{user}", `<@${message.author.id}>`)
    .replace("{username}", message.author.username)
    .replace("{server}", message.guild.name)
    .replace("{count}", String(message.guild.memberCount));

  const embed = createEmbed(guildId, {
    title: "🧪 اختبار رسالة الترحيب",
    description: testMsg,
    thumbnail: message.author.displayAvatarURL({ size: 256 }),
    fields: [
      { name: "قناة الترحيب", value: gd.welcomeChannelId ? `<#${gd.welcomeChannelId}>` : "غير محدد", inline: true },
      { name: "صورة الترحيب", value: gd.welcomeImageEnabled ? "✅ مفعلة" : "❌ معطلة", inline: true },
    ],
  });
  if (gd.welcomeImageUrl) embed.setImage(gd.welcomeImageUrl);
  await message.channel.send({ embeds: [embed] });
});
