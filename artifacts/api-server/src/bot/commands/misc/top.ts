import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { replyCustom, replyInfo } from "../../utils/reply.js";

commands.set("top", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const msgCounts = gd.messageCounts ?? {};

  if (!Object.keys(msgCounts).length) {
    return replyInfo(message, "لا توجد بيانات نشاط بعد.\nسيبدأ التتبع تلقائياً من الآن.");
  }

  const sorted = Object.entries(msgCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const lines = sorted.map(([id, count], i) => `**${i + 1}.** <@${id}> — ${count.toLocaleString("ar-SA")} رسالة`).join("\n");

  await replyCustom(message, {
    title: "📊 ليدربورد الأكثر نشاطاً",
    description: lines,
  });
});
