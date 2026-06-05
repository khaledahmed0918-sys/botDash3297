import { PermissionFlagsBits, ChannelType } from "discord.js";
import { commands } from "../../client.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("moveme", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.voice.channel) {
    return replyError(message, "أنت لست في روم صوتي.");
  }
  if (!args[0]) return replyError(message, "حدد الروم المراد الانتقال إليه.");

  const cleaned = args[0].replace(/[<#>]/g, "");
  const vc = message.guild.channels.cache.get(cleaned) ??
    message.guild.channels.cache.find(c => c.name.toLowerCase() === args[0].toLowerCase() && c.type === ChannelType.GuildVoice);

  if (!vc || (vc.type !== ChannelType.GuildVoice && vc.type !== ChannelType.GuildStageVoice)) {
    return replyError(message, "الروم غير موجود.");
  }

  try {
    await message.member!.voice.setChannel(vc as any);
    await replySuccess(message, `تم نقلك إلى **${vc.name}**.`);
  } catch {
    await replyError(message, "فشل النقل.");
  }
});
