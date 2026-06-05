import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { sendCustom } from "../../utils/reply.js";

commands.set("ptick", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const claimPoints = gd.ticketSettings?.claimPoints ?? {};
  if (!Object.keys(claimPoints).length) {
    return sendCustom(message, { title: "نقاط الدعم", description: "لا توجد نقاط." });
  }

  const sorted = Object.entries(claimPoints).sort((a, b) => b[1] - a[1]);
  const lines = sorted.map(([id, pts], i) => `**${i + 1}.** <@${id}> — **${pts}** نقطة`).join("\n");

  await sendCustom(message, {
    title: "🏆 نقاط الدعم",
    description: lines.slice(0, 4000),
  });
});
