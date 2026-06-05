import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("remove", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const target = message.mentions.members?.first() ?? (args[0] ? await getMember(message.guild, args[0]) : null);
  if (!target) return replyError(message, "حدد العضو.");

  try {
    await (message.channel as any).permissionOverwrites.delete(target);
    await sendSuccess(message, `تم إزالة ${target.user.username} من التيكت.`);
  } catch {
    await replyError(message, "فشل إزالة العضو.");
  }
});
