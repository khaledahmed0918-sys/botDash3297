import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage, formatDate } from "../../utils/helpers.js";
import { replyCustom } from "../../utils/reply.js";
import { getGuildModLog, getUserData } from "../../data.js";

commands.set("check", async (message, args) => {
  const guildId = message.guild.id;
  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) return replyCustom(message, { title: "خطأ", description: "حدد العضو." });

  const modLog = getGuildModLog(guildId);
  const warnCount = modLog.warnings.filter(w => w.userId === target!.id).length;
  const banRecord = modLog.bans.find(b => b.userId === target!.id);
  const kickCount = modLog.kicks.filter(k => k.userId === target!.id).length;
  const timeoutCount = modLog.timeouts.filter(t => t.userId === target!.id).length;
  const muteCount = modLog.mutes.filter(m => m.userId === target!.id).length;
  const userData = getUserData(target.id);

  await replyCustom(message, {
    title: `ملف ${target.user.username}`,
    thumbnail: target.user.displayAvatarURL({ size: 256 }),
    fields: [
      { name: "🆔 الآيدي", value: target.id, inline: true },
      { name: "📅 الانضمام", value: target.joinedAt ? formatDate(target.joinedAt) : "غير معروف", inline: true },
      { name: "⚠️ تحذيرات", value: `${warnCount}`, inline: true },
      { name: "🔨 كيكات", value: `${kickCount}`, inline: true },
      { name: "⏱️ تايم اوت", value: `${timeoutCount}`, inline: true },
      { name: "🔇 ميوت", value: `${muteCount}`, inline: true },
      { name: "🔒 مسجون", value: userData.prisonGuildId === guildId ? "نعم" : "لا", inline: true },
      { name: "🔨 محظور سابقاً", value: banRecord ? "نعم" : "لا", inline: true },
    ],
  });
});
