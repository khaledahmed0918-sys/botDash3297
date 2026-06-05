import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { replyError, replySuccess, replyInfo } from "../../utils/reply.js";

const VALID_KEYS = ["nameX", "nameY", "avatarX", "avatarY", "avatarSize", "nameSize", "nameColor"] as const;
type CoordKey = typeof VALID_KEYS[number];

commands.set("edit-wlc", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const gd = getGuildData(guildId);
  const coords = { avatarX: 150, avatarY: 150, avatarSize: 120, nameX: 300, nameY: 130, nameSize: 36, nameColor: "#ffffff", ...(gd.welcomeImageCoords ?? {}) };

  if (!args[0]) {
    return replyInfo(message,
      `**📐 إحداثيات صورة الترحيب الحالية:**\n\n` +
      `🔵 **الأفتار:** X=\`${coords.avatarX}\` Y=\`${coords.avatarY}\` حجم=\`${coords.avatarSize}px\`\n` +
      `🔤 **الاسم:** X=\`${coords.nameX}\` Y=\`${coords.nameY}\` حجم=\`${coords.nameSize}px\` لون=\`${coords.nameColor}\`\n\n` +
      `**الاستخدام:** \`edit-wlc <الحقل> <القيمة>\`\n` +
      `**الحقول:** \`avatarX\` \`avatarY\` \`avatarSize\` \`nameX\` \`nameY\` \`nameSize\` \`nameColor\``
    );
  }

  const key = args[0] as CoordKey;
  if (!VALID_KEYS.includes(key)) return replyError(message, `الحقل **${key}** غير صحيح.\nالحقول المتاحة: ${VALID_KEYS.map(k => `\`${k}\``).join(", ")}`);

  const rawValue = args[1];
  if (!rawValue) return replyError(message, "أدخل القيمة الجديدة.");

  if (key === "nameColor") {
    if (!/^#[0-9a-fA-F]{3,6}$/.test(rawValue)) return replyError(message, "اللون يجب أن يكون بصيغة HEX مثل `#ffffff`");
    updateGuildData(guildId, { welcomeImageCoords: { ...coords, nameColor: rawValue } });
    return replySuccess(message, `تم تحديث **${key}** إلى \`${rawValue}\` ✅`);
  }

  const num = parseInt(rawValue, 10);
  if (isNaN(num)) return replyError(message, "القيمة يجب أن تكون رقماً صحيحاً.");

  const limits: Record<CoordKey, [number, number]> = {
    avatarX: [0, 800], avatarY: [0, 300], avatarSize: [32, 250],
    nameX: [0, 800], nameY: [0, 300], nameSize: [10, 80], nameColor: [0, 0],
  };
  const [min, max] = limits[key];
  if (num < min || num > max) return replyError(message, `القيمة يجب أن تكون بين **${min}** و **${max}**.`);

  const updated = { ...coords, [key]: num };
  updateGuildData(guildId, { welcomeImageCoords: updated });
  await replySuccess(message, `تم تحديث **${key}** إلى \`${num}\` ✅`);
});
