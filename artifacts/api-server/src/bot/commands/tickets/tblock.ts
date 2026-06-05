import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getMember } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("tblock", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const target = message.mentions.members?.first() ?? (args[0] ? await getMember(message.guild, args[0]) : null);
  if (!target) return replyError(message, "حدد العضو.");

  const gd = getGuildData(guildId);
  const ts = { ...(gd.ticketSettings ?? {}) };
  const blocked = [...(ts.blockedUsers ?? [])];
  if (blocked.includes(target.id)) {
    ts.blockedUsers = blocked.filter((id: string) => id !== target.id);
    updateGuildData(guildId, { ticketSettings: ts });
    return sendSuccess(message, `تم إلغاء حظر **${target.user.username}** من التيكتات.`);
  }
  blocked.push(target.id);
  ts.blockedUsers = blocked;
  updateGuildData(guildId, { ticketSettings: ts });
  await sendSuccess(message, `تم حظر **${target.user.username}** من إنشاء التيكتات.`);
});
