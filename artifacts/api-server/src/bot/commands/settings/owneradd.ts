import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("owneradd", async (message, args) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id) {
    return replyError(message, "هذا الأمر للمالك الأصلي فقط.");
  }
  const target = message.mentions.users.first() ?? (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);
  if (!target) return replyError(message, "حدد المستخدم.");
  const gd = getGuildData(guildId);
  const owners = [...(gd.owners ?? [])];
  if (!owners.includes(target.id)) owners.push(target.id);
  updateGuildData(guildId, { owners });
  await sendSuccess(message, `تم إضافة **${target.username}** كمالك مساعد.`);
});
