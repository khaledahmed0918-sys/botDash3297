import { PermissionFlagsBits, ChannelType } from "discord.js";
import { commands } from "../../client.js";
import { getBackupData, saveBackupData, generateBackupId } from "../../data.js";
import { replyError, replyInfo, editSuccess, editError } from "../../utils/reply.js";

commands.set("backup", async (message) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id && !message.member!.permissions.has(PermissionFlagsBits.Administrator)) {
    return replyError(message, "هذا الأمر للمالك فقط.");
  }

  const msg = await replyInfo(message, "⏳ جاري إنشاء النسخة الاحتياطية...");
  const guild = message.guild;

  try {
    const backup = {
      id: generateBackupId(),
      guildId: guild.id,
      guildName: guild.name,
      icon: guild.iconURL() ?? undefined,
      timestamp: new Date().toISOString(),
      roles: guild.roles.cache
        .filter(r => r.id !== guild.id && !r.managed)
        .sort((a, b) => b.position - a.position)
        .map(r => ({ id: r.id, name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, position: r.position, permissions: r.permissions.bitfield.toString() })),
      channels: guild.channels.cache.map(c => ({
        id: c.id, name: c.name, type: c.type,
        parentId: "parentId" in c ? (c.parentId ?? undefined) : undefined,
        position: "position" in c ? c.position : 0,
        topic: "topic" in c ? (c.topic ?? undefined) : undefined,
        nsfw: "nsfw" in c ? c.nsfw : undefined,
        rateLimitPerUser: "rateLimitPerUser" in c ? (c.rateLimitPerUser ?? undefined) : undefined,
      })),
      emojis: guild.emojis.cache.map(e => ({ id: e.id, name: e.name, animated: e.animated, url: e.imageURL() })),
      createdAt: new Date().toISOString(),
    };

    const backups = getBackupData();
    backups[backup.id] = backup;
    saveBackupData(backups);

    await editSuccess(msg, guildId, `✅ تم إنشاء النسخة الاحتياطية!\n**ID:** \`${backup.id}\`\n**الرتب:** ${backup.roles.length}\n**القنوات:** ${backup.channels.length}`);
  } catch {
    await editError(msg, guildId, "فشل إنشاء النسخة الاحتياطية.");
  }
});
