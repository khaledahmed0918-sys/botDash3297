import { commands } from "../../client.js";
import { createEmbed } from "../../utils/embed.js";
import { replyInfo } from "../../utils/reply.js";

commands.set("bannerserver", async (message) => {
  const guild = message.guild;
  const guildId = guild.id;
  const url = guild.bannerURL({ size: 1024 });
  if (!url) return replyInfo(message, "السيرفر ليس لديه بانر.");
  await message.reply({ embeds: [createEmbed(guildId, {
    title: `بانر ${guild.name}`,
    image: url,
    description: `[رابط مباشر](${url})`,
  })] });
});
