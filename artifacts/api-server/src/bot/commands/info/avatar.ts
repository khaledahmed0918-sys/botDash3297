import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";

commands.set("avatar", async (message, args) => {
  const guildId = message.guild.id;
  let target = message.mentions.users.first();
  if (!target && args[0]) {
    const m = await getMember(message.guild, args[0]);
    target = m?.user ?? undefined;
  }
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = replied.author;
  }
  if (!target) target = message.author;

  const url = target.displayAvatarURL({ size: 1024, extension: "png" });
  await message.reply({ embeds: [createEmbed(guildId, {
    title: `صورة ${target.username}`,
    image: url,
    description: `[رابط مباشر](${url})`,
  })] });
});
