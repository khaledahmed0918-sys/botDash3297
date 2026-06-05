import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { replyError, replyCustom, replyInfo } from "../../utils/reply.js";

commands.set("listimg", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const gd = getGuildData(guildId);
  const autoLines = gd.autoLines ?? {};
  const entries = Object.entries(autoLines);
  if (!entries.length) return replyInfo(message, "لا توجد صور تلقائية مضافة.");
  const lines = entries.map(([id, url]) => `<#${id}> — [رابط](${url})`).join("\n");
  await replyCustom(message, { title: "📷 الصور التلقائية", description: lines });
});
