import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("add", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const target = message.mentions.members?.first() ?? (args[0] ? await getMember(message.guild, args[0]) : null);
  if (!target) return replyError(message, "حدد العضو.");

  try {
    await (message.channel as any).permissionOverwrites.edit(target, { ViewChannel: true, SendMessages: true });
    await sendSuccess(message, `تم إضافة ${target.user.username} للتيكت.`);
  } catch {
    await replyError(message, "فشل إضافة العضو.");
  }
});
