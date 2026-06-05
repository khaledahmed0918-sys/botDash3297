import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { sendReceptionMessage } from "../../events/guildEvents.js";
import { replyError } from "../../utils/reply.js";
import { successEmbed } from "../../utils/embed.js";

commands.set("tsend", async (message) => {
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية استخدام هذا الأمر.");
  }
  const result = await sendReceptionMessage(message.guild.id, message.client as any);
  if (!result.ok) {
    return replyError(message, result.error ?? "فشل إرسال رسالة التذاكر.");
  }
  await message.reply({ embeds: [successEmbed(message.guild.id, "✅ تم إرسال رسالة فتح التذكرة بنجاح في قناة الاستقبال.")] });
});
