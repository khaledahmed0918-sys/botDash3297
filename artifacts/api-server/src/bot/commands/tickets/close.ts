import { PermissionFlagsBits, TextChannel } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { replyError } from "../../utils/reply.js";
import { closeTicket } from "../../events/guildEvents.js";

commands.set("close", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const ts = gd.ticketSettings ?? {};
  const openTickets = ts.openTickets ?? {};

  // openTickets is keyed by userId, value is channelId
  const channelId = message.channel.id;
  const ownerId = Object.keys(openTickets).find(uid => openTickets[uid] === channelId);
  if (!ownerId) {
    return replyError(message, "هذه القناة ليست تيكتاً مفتوحاً.");
  }

  // Collect all staff role IDs
  const staffRoleIds: string[] = [];
  if (ts.staffRoleId) staffRoleIds.push(ts.staffRoleId);
  for (const cat of ts.categories ?? []) {
    for (const id of cat.staffRoleIds ?? []) {
      if (!staffRoleIds.includes(id)) staffRoleIds.push(id);
    }
  }

  const member = message.member!;
  const isOpener = ownerId === message.author.id;
  const isStaff = staffRoleIds.some(id => member.roles.cache.has(id));
  const isAdmin =
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild) ||
    member.permissions.has(PermissionFlagsBits.ManageChannels);
  const isOwner =
    message.guild.ownerId === message.author.id ||
    (gd.owners ?? []).includes(message.author.id);

  if (!isOpener && !isStaff && !isAdmin && !isOwner) {
    return replyError(message, "ليس لديك صلاحية إغلاق هذا التيكت.");
  }

  await closeTicket(message.channel as TextChannel, message.author.tag, guildId);
});
