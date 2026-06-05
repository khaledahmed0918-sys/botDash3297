import { commands } from "../../client.js";
import { replyError, replyCustom, editCustom } from "../../utils/reply.js";
import { ChannelType } from "discord.js";

commands.set("chwee", async (message, args) => {
  const guildId = message.guild.id;
  const dateStr = args[0];
  if (!dateStr || !/^\d{2}\/\d{2}\/\d{2}$/.test(dateStr)) {
    return replyError(message, "الاستخدام: chwee YY/MM/DD");
  }
  const [yy, mm, dd] = dateStr.split("/").map(Number);
  const targetDate = new Date(2000 + yy, mm - 1, dd);
  const nextDate = new Date(targetDate.getTime() + 86400000);

  if (isNaN(targetDate.getTime())) return replyError(message, "تاريخ غير صالح.");

  const reply = await replyCustom(message, { title: "⏳ جاري العد...", description: "قد يستغرق هذا بعض الوقت." });

  let totalCount = 0;
  const textChannels = message.guild.channels.cache.filter(c => c.type === ChannelType.GuildText);

  for (const [, ch] of textChannels) {
    try {
      if (!ch.isTextBased()) continue;
      let lastId: string | undefined;
      let done = false;
      while (!done) {
        const msgs = await ch.messages.fetch({ limit: 100, before: lastId });
        if (!msgs.size) break;
        for (const msg of msgs.values()) {
          const t = msg.createdTimestamp;
          if (t < targetDate.getTime()) { done = true; break; }
          if (t < nextDate.getTime()) totalCount++;
        }
        lastId = msgs.last()?.id;
        if (msgs.size < 100) break;
      }
    } catch { /* ignore */ }
  }

  await editCustom(reply, guildId, {
    title: `عدد الرسائل بتاريخ ${dateStr}`,
    description: `**${totalCount.toLocaleString("ar-SA")}** رسالة`,
  });
});
