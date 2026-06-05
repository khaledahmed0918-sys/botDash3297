import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildModLog, saveGuildModLog } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("removewarn", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const warnId = args[0];
  if (!warnId) return replyError(message, "حدد معرف التحذير.");

  const modLog = getGuildModLog(guildId);
  const idx = modLog.warnings.findIndex(w => w.id === warnId);
  if (idx === -1) return replyError(message, "لم يتم العثور على التحذير.");

  const warn = modLog.warnings[idx];
  modLog.warnings.splice(idx, 1);
  saveGuildModLog(guildId, modLog);
  await replySuccess(message, `تم حذف تحذير **${warn.username}** (${warnId}).`);
});
