import { commands } from "../../client.js";
import { getGuildModLog } from "../../data.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("allwarnings", async (message) => {
  const guildId = message.guild.id;
  const modLog = getGuildModLog(guildId);
  const warns = modLog.warnings;

  if (!warns.length) {
    return replyCustom(message, { title: "كل التحذيرات", description: "لا توجد تحذيرات." });
  }

  const byUser: Record<string, { username: string; count: number }> = {};
  for (const w of warns) {
    if (!byUser[w.userId]) byUser[w.userId] = { username: w.username, count: 0 };
    byUser[w.userId].count++;
  }

  const sorted = Object.entries(byUser).sort((a, b) => b[1].count - a[1].count);
  const lines = sorted.map(([id, d]) => `<@${id}> **${d.username}** — ${d.count} تحذير`).join("\n");

  await replyCustom(message, {
    title: `كل التحذيرات (${warns.length} إجمالي)`,
    description: lines.slice(0, 4000),
  });
});
