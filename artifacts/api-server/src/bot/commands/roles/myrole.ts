import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("myrole", async (message, args) => {
  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) target = message.member!;

  const roles = target.roles.cache
    .filter(r => r.id !== message.guild.id)
    .sort((a, b) => b.position - a.position)
    .map(r => `<@&${r.id}>`)
    .join(", ") || "لا يوجد";

  await replyCustom(message, {
    title: `رتب ${target.user.username} (${target.roles.cache.size - 1})`,
    description: roles,
    thumbnail: target.user.displayAvatarURL({ size: 128 }),
  });
});
