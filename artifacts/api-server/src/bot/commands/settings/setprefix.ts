import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("setprefix", async (message, args) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id && !message.member!.permissions.has(PermissionFlagsBits.Administrator)) {
    return replyError(message, "هذا الأمر للمالك فقط.");
  }
  const prefix = args[0];
  if (!prefix) return replyError(message, "اكتب البريفيكس الجديد.");
  updateGuildData(guildId, { prefix });
  await replySuccess(message, `تم تغيير البريفيكس إلى: \`${prefix}\``);
});
