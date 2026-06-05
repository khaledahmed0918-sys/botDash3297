import { commands } from "../../client.js";
import { getInviteData } from "../../data.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("top-invites", async (message) => {
  const guildId = message.guild.id;
  const invData = getInviteData(guildId);

  const sorted = Object.entries(invData.invites)
    .map(([id, d]) => ({ id, total: (d.count ?? 0) + (d.bonus ?? 0), count: d.count ?? 0, bonus: d.bonus ?? 0 }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  if (!sorted.length) {
    return replyCustom(message, { title: "أفضل المدعوين", description: "لا توجد دعوات." });
  }

  const lines = sorted.map((e, i) => `**${i + 1}.** <@${e.id}> — ${e.total} دعوة (${e.count} حقيقية + ${e.bonus} بونس)`).join("\n");

  await replyCustom(message, {
    title: "🏆 أكثر الأعضاء دعوةً",
    description: lines,
  });
});
