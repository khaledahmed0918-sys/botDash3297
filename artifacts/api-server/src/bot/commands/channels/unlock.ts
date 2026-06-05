import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("unlock", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  try {
    await (message.channel as any).permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
    await sendSuccess(message, `🔓 تم فتح <#${message.channel.id}>.`);
  } catch {
    await replyError(message, "فشل فتح القناة.");
  }
});
