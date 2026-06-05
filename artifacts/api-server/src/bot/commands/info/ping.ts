import { commands } from "../../client.js";
import { replyCustom, editCustom } from "../../utils/reply.js";

commands.set("ping", async (message) => {
  const guildId = message.guild.id;
  const sent = await replyCustom(message, { title: "🏓 Ping...", description: "جاري القياس..." });
  const latency = sent.createdTimestamp - message.createdTimestamp;
  const ws = message.client.ws.ping;
  await editCustom(sent, guildId, {
    title: "🏓 Pong!",
    fields: [
      { name: "⏱️ استجابة البوت", value: `${latency}ms`, inline: true },
      { name: "💓 WebSocket", value: `${ws}ms`, inline: true },
    ],
  });
});
