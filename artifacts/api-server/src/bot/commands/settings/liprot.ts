import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("liprot", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const exempt = gd.protectionExempt ?? [];
  await replyCustom(message, {
    title: "قائمة استثناء الحماية",
    description: exempt.length ? exempt.map(id => `<@${id}>`).join(", ") : "لا يوجد",
  });
});
