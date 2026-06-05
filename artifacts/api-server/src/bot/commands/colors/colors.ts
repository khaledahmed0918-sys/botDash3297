import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { sendCustom, sendInfo } from "../../utils/reply.js";

commands.set("colors", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const colors = gd.colors ?? [];
  if (!colors.length) return sendInfo(message, "لا توجد ألوان محددة.");
  await sendCustom(message, {
    title: `الألوان المتاحة (${colors.length})`,
    description: colors.map((c, i) => `**${i + 1}.** ${c.name}`).join("\n"),
    image: gd.colorImage ?? undefined,
  });
});
