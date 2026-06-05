import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, sendSuccess } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";
import { releasePrison } from "./_shared.js";

commands.set("unprison", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  await releasePrison(guildId, target.id);

  logToChannel(guildId, "jail-log", createEmbed(guildId, {
    title: "🔓 إخلاء سراح عضو",
    fields: [
      { name: "العضو", value: `${target.user.tag} (${target.id})`, inline: true },
      { name: "المشرف", value: `${message.author.tag}`, inline: true },
    ],
    thumbnail: target.user.displayAvatarURL({ size: 64 }),
    color: Colors.Green,
    timestamp: true,
  })).catch(() => null);

  await sendSuccess(message, `تم إخلاء سراح **${target.user.username}**.`);
});
