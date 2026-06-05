import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { replyCustom } from "../../utils/reply.js";

commands.set("adminlist", async (message) => {
  const admins = message.guild.members.cache.filter(m =>
    !m.user.bot && m.permissions.has(PermissionFlagsBits.Administrator)
  );
  const mods = message.guild.members.cache.filter(m =>
    !m.user.bot && !m.permissions.has(PermissionFlagsBits.Administrator) &&
    (m.permissions.has(PermissionFlagsBits.BanMembers) || m.permissions.has(PermissionFlagsBits.KickMembers))
  );

  const adminList = admins.map(m => `<@${m.id}>`).join(", ") || "لا يوجد";
  const modList = mods.map(m => `<@${m.id}>`).join(", ") || "لا يوجد";

  await replyCustom(message, {
    title: "قائمة الأدمن والمشرفين",
    fields: [
      { name: `🛡️ الأدمن (${admins.size})`, value: adminList, inline: false },
      { name: `⚔️ المشرفون (${mods.size})`, value: modList, inline: false },
    ],
  });
});
