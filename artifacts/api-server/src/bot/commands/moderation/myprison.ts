import { commands } from "../../client.js";
import { getUserData } from "../../data.js";
import { getMember } from "../../utils/helpers.js";
import { replyCustom, replyInfo } from "../../utils/reply.js";

commands.set("myprison", async (message, args) => {
  const guildId = message.guild.id;
  const userId = message.mentions.users.first()?.id ?? args[0]?.replace(/[<@!>]/g, "") ?? message.author.id;
  const userData = getUserData(userId);

  if (!userData.prisonGuildId || userData.prisonGuildId !== guildId) {
    return replyInfo(message, "هذا العضو ليس مسجوناً.");
  }

  const target = await getMember(message.guild, userId);
  const savedRoleNames = userData.savedRoles
    ?.map(id => message.guild.roles.cache.get(id)?.name ?? id)
    .join(", ") || "لا يوجد";

  const remaining = userData.prisonUntil
    ? (() => {
        const ms = new Date(userData.prisonUntil).getTime() - Date.now();
        if (ms <= 0) return "منتهية";
        const s = Math.floor(ms / 1000);
        if (s < 60) return `${s} ثانية`;
        const m = Math.floor(s / 60);
        if (m < 60) return `${m} دقيقة`;
        const h = Math.floor(m / 60);
        if (h < 24) return `${h} ساعة`;
        return `${Math.floor(h / 24)} يوم`;
      })()
    : "حتى الرفع اليدوي";

  await replyCustom(message, {
    title: `معلومات سجن ${target?.user.username ?? userId}`,
    thumbnail: target?.user.displayAvatarURL({ size: 128 }),
    fields: [
      { name: "السبب", value: userData.prisonReason ?? "غير محدد", inline: false },
      { name: "المدة المتبقية", value: remaining, inline: true },
      { name: "الرتب المحفوظة", value: savedRoleNames, inline: false },
    ],
    color: 0x808080,
  });
});
