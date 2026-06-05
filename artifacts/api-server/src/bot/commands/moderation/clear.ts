import { PermissionFlagsBits, Colors } from "discord.js";
import { commands } from "../../client.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, sendSuccess, sendError } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("clear", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageMessages)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const targetMember = message.mentions.members?.first();
  const numArg = targetMember ? args[1] : args[0];
  const amount = parseInt(numArg ?? "10");
  if (isNaN(amount) || amount < 1 || amount > 100) {
    return replyError(message, "اكتب عدداً بين 1 و 100.");
  }

  try {
    await message.delete().catch(() => null);
    let deletedCount = 0;

    if (targetMember) {
      const msgs = await message.channel.messages.fetch({ limit: 100 });
      const toDelete = msgs.filter(m => m.author.id === targetMember.id && Date.now() - m.createdTimestamp < 14 * 24 * 60 * 60 * 1000).first(amount);
      const deleted = await message.channel.bulkDelete(toDelete, true);
      deletedCount = deleted.size;
      const notice = await sendSuccess(message, `تم حذف **${deletedCount}** رسالة لـ **${targetMember.user.username}**.`);
      setTimeout(() => notice.delete().catch(() => null), 5000);
    } else {
      const msgs = await message.channel.messages.fetch({ limit: amount });
      const filtered = msgs.filter(m => Date.now() - m.createdTimestamp < 14 * 24 * 60 * 60 * 1000);
      const deleted = await message.channel.bulkDelete(filtered, true);
      deletedCount = deleted.size;
      const notice = await sendSuccess(message, `تم حذف **${deletedCount}** رسالة.`);
      setTimeout(() => notice.delete().catch(() => null), 5000);
    }

    logToChannel(guildId, "clear", createEmbed(guildId, {
      title: "🧹 حذف رسائل",
      fields: [
        { name: "المشرف", value: `${message.author.tag}`, inline: true },
        { name: "القناة", value: `<#${message.channel.id}>`, inline: true },
        { name: "عدد المحذوفات", value: `${deletedCount}`, inline: true },
        ...(targetMember ? [{ name: "خاص بـ", value: `${targetMember.user.tag}`, inline: true }] : []),
      ],
      color: Colors.Blurple,
      timestamp: true,
    })).catch(() => null);
  } catch {
    await sendError(message, "فشل حذف الرسائل — قد تكون أقدم من 14 يوم.");
  }
});
