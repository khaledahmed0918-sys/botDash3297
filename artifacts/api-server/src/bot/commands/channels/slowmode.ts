import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("slowmode", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const seconds = parseInt(args[0] ?? "0");
  if (isNaN(seconds) || seconds < 0 || seconds > 21600) {
    return replyError(message, "اكتب عدداً بين 0 و 21600 ثانية.");
  }
  try {
    await (message.channel as any).setRateLimitPerUser(seconds);
    await replySuccess(message, seconds === 0 ? "تم إيقاف السلو مود." : `تم تحديد السلو مود: **${seconds}** ثانية.`);
  } catch {
    await replyError(message, "فشل تعيين السلو مود.");
  }
});
