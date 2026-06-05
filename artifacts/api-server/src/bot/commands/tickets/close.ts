import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError } from "../../utils/reply.js";

commands.set("close", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const gd = getGuildData(guildId);
  const openTickets = { ...(gd.ticketSettings?.openTickets ?? {}) };
  // Check if current channel is a tracked open ticket
  const ticketChannelId = message.channel.id;
  if (!openTickets[ticketChannelId]) {
    return replyError(message, "هذه القناة ليست تيكتاً.");
  }

  try {
    delete openTickets[ticketChannelId];
    updateGuildData(guildId, { ticketSettings: { ...(gd.ticketSettings ?? {}), openTickets } });
    await message.channel.delete(`إغلاق التيكت بواسطة ${message.author.username}`);
  } catch {
    await replyError(message, "فشل إغلاق التيكت.");
  }
});
