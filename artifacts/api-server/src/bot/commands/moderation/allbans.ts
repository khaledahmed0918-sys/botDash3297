import { commands } from "../../client.js";
import { getGuildModLog } from "../../data.js";
import { replyError, sendCustom } from "../../utils/reply.js";

commands.set("allbans", async (message) => {
  const guildId = message.guild.id;
  try {
    const bans = await message.guild.bans.fetch();
    if (!bans.size) return sendCustom(message, { title: "قائمة البانات", description: "لا يوجد محظورون." });

    const modLog = getGuildModLog(guildId);
    const lines = [...bans.values()].map(ban => {
      const record = modLog.bans.find(b => b.userId === ban.user.id);
      const date = record ? new Date(record.timestamp).toLocaleDateString("ar-SA") : "غير معروف";
      const mod = record?.moderatorName ?? "غير معروف";
      return `**${ban.user.username}** — بواسطة: ${mod} | ${date}`;
    });

    const chunkSize = 20;
    for (let i = 0; i < lines.length; i += chunkSize) {
      const chunk = lines.slice(i, i + chunkSize);
      await sendCustom(message, {
        title: i === 0 ? `قائمة البانات (${bans.size})` : "تابع...",
        description: chunk.join("\n"),
      });
    }
  } catch {
    await replyError(message, "فشل جلب البانات.");
  }
});
