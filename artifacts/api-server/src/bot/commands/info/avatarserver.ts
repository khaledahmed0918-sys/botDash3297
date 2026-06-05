import { commands } from "../../client.js";
import { createEmbed } from "../../utils/embed.js";
import { replyInfo } from "../../utils/reply.js";

commands.set("avatarserver", async (message) => {
  const guild = message.guild;
  const guildId = guild.id;
  const url = guild.iconURL({ size: 1024, extension: "png" });
  if (!url) return replyInfo(message, "السيرفر ليس لديه صورة.");
  await message.reply({ embeds: [createEmbed(guildId, {
    title: `صورة ${guild.name}`,
    image: url,
    description: `[رابط مباشر](${url})`,
  })] });
});
