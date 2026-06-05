import { Colors } from "discord.js";
import { commands } from "../../client.js";
import { getGuildModLog } from "../../data.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyError, replyCustom } from "../../utils/reply.js";

commands.set("warns", async (message, args) => {
  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) target = message.member!;

  const guildId = message.guild.id;
  const modLog = getGuildModLog(guildId);
  const warns = modLog.warnings.filter(w => w.userId === target!.id);

  if (!warns.length) {
    return replyCustom(message, {
      title: `⚠️ تحذيرات ${target.user.username}`,
      description: "✅ لا توجد تحذيرات لهذا العضو.",
      color: Colors.Green,
      thumbnail: target.user.displayAvatarURL({ size: 128 }),
    });
  }

  const lines = warns.map((w, i) => {
    const date = new Date(w.timestamp).toLocaleDateString("ar-SA");
    const attachStr = w.attachments && w.attachments.length > 0
      ? `\n   📎 مرفقات: ${w.attachments.length} (${w.attachments.join(", ")})`
      : "";
    return `**${i + 1}.** \`${w.id}\`\n   **السبب:** ${w.reason}\n   **المشرف:** ${w.moderatorName} | 📅 ${date}${attachStr}`;
  }).join("\n\n");

  await replyCustom(message, {
    title: `⚠️ تحذيرات ${target.user.username} — ${warns.length} تحذير`,
    description: lines.slice(0, 4000),
    color: Colors.Yellow,
    thumbnail: target.user.displayAvatarURL({ size: 128 }),
    footer: `معرف العضو: ${target.id}`,
    timestamp: true,
  });
});
