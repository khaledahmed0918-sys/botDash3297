import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("setnick", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageNicknames)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  const argStart = message.mentions.members?.first() ? 1 : args[0] ? 1 : 0;
  const nick = args.slice(argStart).join(" ") || null;

  try {
    await target.setNickname(nick);
    await replySuccess(message, nick ? `تم تغيير نيك **${target.user.username}** إلى **${nick}**.` : `تم إزالة نيك **${target.user.username}**.`);
  } catch {
    await replyError(message, "فشل تغيير النيك.");
  }
});
