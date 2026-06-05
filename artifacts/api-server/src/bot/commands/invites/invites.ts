import { commands } from "../../client.js";
import { getInviteData } from "../../data.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("invites", async (message, args) => {
  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) target = message.member!;

  const guildId = message.guild.id;
  const invData = getInviteData(guildId);
  const userInvites = invData.invites[target.id] ?? { count: 0, bonus: 0 };
  const total = (userInvites.count ?? 0) + (userInvites.bonus ?? 0);

  await replyCustom(message, {
    title: `دعوات ${target.user.username}`,
    fields: [
      { name: "📨 إجمالي", value: `${total}`, inline: true },
      { name: "✅ حقيقية", value: `${userInvites.count ?? 0}`, inline: true },
      { name: "🎁 بونس", value: `${userInvites.bonus ?? 0}`, inline: true },
    ],
    thumbnail: target.user.displayAvatarURL({ size: 128 }),
  });
});
