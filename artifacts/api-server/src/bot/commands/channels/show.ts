import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getChannel } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("show", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const ch = args[0] ? await getChannel(message.guild, args[0]) : message.channel;
  if (!ch) return replyError(message, "القناة غير موجودة.");

  try {
    await (ch as any).permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: null });
    await replySuccess(message, `👁️ تم إظهار <#${ch.id}>.`);
  } catch {
    await replyError(message, "فشل إظهار القناة.");
  }
});
