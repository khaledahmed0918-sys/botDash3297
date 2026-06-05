import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("cut", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const shortcut = args[0];
  const aliases = args.slice(1);
  if (!shortcut || !aliases.length) {
    return replyError(message, "الاستخدام: cut اسم_الأمر اسم_مختصر1 اسم_مختصر2...");
  }
  const gd = getGuildData(guildId);
  const shortcuts = { ...(gd.shortcuts ?? {}) };
  const existing: string[] = Array.isArray(shortcuts[shortcut]) ? [...(shortcuts[shortcut] as string[])] : [];
  for (const alias of aliases) {
    if (!existing.includes(alias)) existing.push(alias);
  }
  shortcuts[shortcut] = existing;
  updateGuildData(guildId, { shortcuts });
  await replySuccess(message, `تم إضافة الاختصارات لـ \`${shortcut}\`: ${existing.map(a => `\`${a}\``).join(", ")}.`);
});
