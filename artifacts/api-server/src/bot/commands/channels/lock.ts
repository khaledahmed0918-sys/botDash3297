import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("lock", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  try {
    await (message.channel as any).permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
    await sendSuccess(message, `🔒 تم إغلاق <#${message.channel.id}>.`);
  } catch {
    await replyError(message, "فشل إغلاق القناة.");
  }
});
