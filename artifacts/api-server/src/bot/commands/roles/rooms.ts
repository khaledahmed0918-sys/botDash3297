import { commands } from "../../client.js";
import { replyCustom } from "../../utils/reply.js";
import { ChannelType } from "discord.js";

commands.set("rooms", async (message) => {
  const voiceChannels = message.guild.channels.cache.filter(c => c.type === ChannelType.GuildVoice);

  const lines = voiceChannels.map(ch => {
    if (!ch.isVoiceBased()) return null;
    const members = ch.members.map(m => m.user.username).join(", ") || "فارغ";
    const count = ch.members.size;
    return `**${ch.name}** (${count}) — ${members.slice(0, 100)}`;
  }).filter(Boolean);

  await replyCustom(message, {
    title: `الرومات الصوتية (${voiceChannels.size})`,
    description: lines.join("\n").slice(0, 4000) || "لا توجد رومات.",
  });
});
