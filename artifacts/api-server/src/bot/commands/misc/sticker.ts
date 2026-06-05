import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { replyError, sendSuccess } from "../../utils/reply.js";

commands.set("sticker", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageEmojisAndStickers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const attachment = message.attachments.first();
  if (!attachment) return replyError(message, "أرفق صورة لإنشاء ستيكر.");
  const name = args.join(" ") || "sticker";
  try {
    const sticker = await message.guild.stickers.create({ file: attachment.url, name, tags: "👍" });
    await sendSuccess(message, `تم إنشاء ستيكر **${sticker.name}**.`);
  } catch {
    await replyError(message, "فشل إنشاء الستيكر.");
  }
});
