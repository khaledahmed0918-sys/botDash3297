import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { replyError, sendInfo } from "../../utils/reply.js";

commands.set("allowlist", async (message, args) => {
  const guildId = message.guild.id;
  const cmdName = args[0];
  if (!cmdName) return replyError(message, "اكتب اسم الأمر.");

  const gd = getGuildData(guildId);
  const shortcuts = gd.shortcuts ?? {};
  const users = (shortcuts[`_allow_users_${cmdName}`] as string[] | undefined) ?? [];
  const roles = (shortcuts[`_allow_roles_${cmdName}`] as string[] | undefined) ?? [];
  await sendInfo(message, `المسموح لهم باستخدام \`${cmdName}\`:\n**أعضاء:** ${users.map(id => `<@${id}>`).join(", ") || "لا يوجد"}\n**رتب:** ${roles.map(id => `<@&${id}>`).join(", ") || "لا يوجد"}`);
});
