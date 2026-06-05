import { commands } from "../../client.js";
import { fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyInfo } from "../../utils/reply.js";

commands.set("banner", async (message, args) => {
  const guildId = message.guild.id;
  let userId = message.mentions.users.first()?.id;
  if (!userId && args[0]) userId = args[0].replace(/[<@!>]/g, "");
  if (!userId) {
    const replied = await fetchRepliedMessage(message);
    if (replied) userId = replied.author.id;
  }
  if (!userId) userId = message.author.id;

  try {
    const user = await message.client.users.fetch(userId, { force: true });
    const bannerUrl = user.bannerURL({ size: 1024 });
    if (!bannerUrl) {
      return replyInfo(message, "هذا المستخدم ليس لديه بانر.");
    }
    await message.reply({ embeds: [createEmbed(guildId, {
      title: `بانر ${user.username}`,
      image: bannerUrl,
      description: `[رابط مباشر](${bannerUrl})`,
    })] });
  } catch {
    await replyInfo(message, "تعذر جلب بانر هذا المستخدم.");
  }
});
