import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("ownerremove", async (message, args) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id) {
    return replyError(message, "هذا الأمر للمالك الأصلي فقط.");
  }
  const target = message.mentions.users.first() ?? (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);
  if (!target) return replyError(message, "حدد المستخدم.");
  const gd = getGuildData(guildId);
  updateGuildData(guildId, { owners: (gd.owners ?? []).filter(id => id !== target.id) });
  await sendSuccess(message, `تم إزالة **${target.username}** من المالكين المساعدين.`);
});
