import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { sendInfo } from "../../utils/reply.js";

commands.set("ownerlist", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const owners = gd.owners ?? [];
  const list = [message.guild.ownerId, ...owners].map(id => `<@${id}>`).join("\n") || "لا يوجد";
  await sendInfo(message, `المالكون:\n${list}`);
});
