import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getMember } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("dlpoints", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const target = message.mentions.members?.first() ?? (args[0] ? await getMember(message.guild, args[0]) : null);
  if (!target) return replyError(message, "حدد العضو.");

  const gd = getGuildData(guildId);
  const ts = { ...(gd.ticketSettings ?? {}) };
  const claimPoints = { ...(ts.claimPoints ?? {}) };
  claimPoints[target.id] = 0;
  ts.claimPoints = claimPoints;
  updateGuildData(guildId, { ticketSettings: ts });
  await sendSuccess(message, `تم حذف نقاط **${target.user.username}**.`);
});
