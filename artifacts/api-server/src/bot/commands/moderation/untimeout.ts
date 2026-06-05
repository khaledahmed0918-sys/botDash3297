import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replySuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("untimeout", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  try {
    await target.timeout(null);

    logToChannel(guildId, "time-out", createEmbed(guildId, {
      title: "⏱️ رفع التايم اوت",
      fields: [
        { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
        { name: "المشرف", value: `${message.author.tag}`, inline: true },
      ],
      thumbnail: target.user.displayAvatarURL({ size: 64 }),
      color: Colors.Green,
      timestamp: true,
    })).catch(() => null);

    await replySuccess(message, `تم رفع التايم اوت عن **${target.user.username}**.`);
  } catch {
    await replyError(message, "فشل رفع التايم اوت.");
  }
});
