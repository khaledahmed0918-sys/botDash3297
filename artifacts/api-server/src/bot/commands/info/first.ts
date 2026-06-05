import { commands } from "../../client.js";
import { getChannel } from "../../utils/helpers.js";
import { replyError, replyCustom } from "../../utils/reply.js";

commands.set("first", async (message, args) => {
  const ch = args[0] ? await getChannel(message.guild, args[0]) : message.channel;
  if (!ch) return replyError(message, "القناة غير موجودة.");

  try {
    const msgs = await ch.messages.fetch({ limit: 1, after: "0" });
    const first = msgs.first();
    if (!first) return replyError(message, "لا توجد رسائل في هذه القناة.");

    await replyCustom(message, {
      title: `أول رسالة في #${ch.name}`,
      description: `[انتقل للرسالة](${first.url})\n\n${first.content?.slice(0, 500) || "*لا يوجد نص*"}`,
      fields: [
        { name: "✍️ المرسل", value: first.author.username, inline: true },
        { name: "📅 التاريخ", value: new Date(first.createdTimestamp).toLocaleString("ar-SA"), inline: true },
      ],
    });
  } catch {
    await replyError(message, "فشل جلب الرسائل.");
  }
});
