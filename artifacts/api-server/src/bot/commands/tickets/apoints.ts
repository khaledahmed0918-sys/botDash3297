import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getMember } from "../../utils/helpers.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("apoints", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const target = message.mentions.members?.first() ?? (args[0] ? await getMember(message.guild, args[0]) : null);
  const pointsArg = message.mentions.members?.first() ? args[1] : args[1] ?? args[0];
  if (!target) return replyError(message, "حدد العضو.");
  const points = parseInt(pointsArg ?? "1");
  if (isNaN(points)) return replyError(message, "حدد عدد النقاط.");

  const gd = getGuildData(guildId);
  const ts = { ...(gd.ticketSettings ?? {}) };
  const claimPoints = { ...(ts.claimPoints ?? {}) };
  claimPoints[target.id] = (claimPoints[target.id] ?? 0) + points;
  ts.claimPoints = claimPoints;
  updateGuildData(guildId, { ticketSettings: ts });
  await sendSuccess(message, `تم إضافة **${points}** نقطة لـ **${target.user.username}**. المجموع: **${claimPoints[target.id]}**.`);
});
