import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("aprot", async (message, args) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id && !message.member!.permissions.has(PermissionFlagsBits.Administrator)) {
    return replyError(message, "هذا الأمر للمالك فقط.");
  }
  const target = message.mentions.users.first() ?? (args[0] ? await message.client.users.fetch(args[0].replace(/[<@!>]/g, "")).catch(() => null) : null);
  if (!target) return replyError(message, "حدد المستخدم.");

  const gd = getGuildData(guildId);
  const exempt = [...(gd.protectionExempt ?? [])];
  if (!exempt.includes(target.id)) {
    exempt.push(target.id);
    updateGuildData(guildId, { protectionExempt: exempt });
    await replySuccess(message, `تم إضافة **${target.username}** لقائمة استثناء الحماية.`);
  } else {
    await replyError(message, "المستخدم موجود بالفعل في قائمة الاستثناء.");
  }
});
