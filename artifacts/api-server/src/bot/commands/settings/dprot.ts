import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("dprot", async (message, args) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id && !message.member!.permissions.has(PermissionFlagsBits.Administrator)) {
    return replyError(message, "هذا الأمر للمالك فقط.");
  }
  const target = message.mentions.users.first() ?? (args[0] ? await message.client.users.fetch(args[0].replace(/[<@!>]/g, "")).catch(() => null) : null);
  if (!target) return replyError(message, "حدد المستخدم.");

  const gd = getGuildData(guildId);
  updateGuildData(guildId, { protectionExempt: (gd.protectionExempt ?? []).filter(id => id !== target.id) });
  await replySuccess(message, `تم إزالة **${target.username}** من قائمة استثناء الحماية.`);
});
