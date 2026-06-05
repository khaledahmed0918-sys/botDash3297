import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("vmute", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.MuteMembers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  if (!target.voice.channel) return replyError(message, "العضو ليس في روم صوتي.");

  await target.voice.setMute(true, "vmute");

  logToChannel(guildId, "voice", createEmbed(guildId, {
    title: "🔇 ميوت صوتي",
    fields: [
      { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
      { name: "المشرف", value: `${message.author.tag}`, inline: true },
      { name: "القناة", value: `<#${target.voice.channel.id}>`, inline: true },
    ],
    color: Colors.Grey,
    timestamp: true,
  })).catch(() => null);

  await replySuccess(message, `تم كتم **${target.user.username}** صوتياً.`);
});
