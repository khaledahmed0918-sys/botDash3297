import { PermissionFlagsBits, ChannelType } from "discord.js";
import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("move", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.MoveMembers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  const argStart = message.mentions.members?.first() ? 1 : 0;
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyError(message, "حدد العضو.");

  if (!target.voice.channel) return replyError(message, "العضو ليس في روم صوتي.");

  const channelArg = args[argStart] || args[1];
  if (!channelArg) return replyError(message, "حدد الروم الصوتي.");

  const cleaned = channelArg.replace(/[<#>]/g, "");
  const vc = message.guild.channels.cache.get(cleaned) ??
    message.guild.channels.cache.find(c => c.name.toLowerCase() === channelArg.toLowerCase() && c.type === ChannelType.GuildVoice);

  if (!vc || (vc.type !== ChannelType.GuildVoice && vc.type !== ChannelType.GuildStageVoice)) {
    return replyError(message, "الروم الصوتي غير موجود.");
  }

  try {
    await target.voice.setChannel(vc as any);
    await replySuccess(message, `تم نقل **${target.user.username}** إلى **${vc.name}**.`);
  } catch {
    await replyError(message, "فشل النقل.");
  }
});
