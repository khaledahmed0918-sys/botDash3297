import { PermissionFlagsBits, EmbedBuilder } from "discord.js";
import { commands } from "../../client.js";
import {
  getSubscriptionsData,
  addSubscription,
  updateSubscription,
  removeSubscription,
  getSubscriptionByGuild,
  getSubscriptionsByOwner,
} from "../../data.js";
import { replyError } from "../../utils/reply.js";

const BOT_OWNER_IDS: string[] = (process.env["BOT_OWNER_IDS"] ?? "").split(",").filter(Boolean);

function isBotOwnerOrAdmin(userId: string): boolean {
  return BOT_OWNER_IDS.includes(userId);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" });
}

function daysLeft(endDate: string): number {
  return Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
}

const SUB_TYPE_LABELS: Record<string, string> = {
  system: "🤖 System",
  levels: "📊 Levels",
  games: "🎮 Games",
  music: "🎵 Music",
  economy: "💰 Economy",
};

commands.set("subscription", async (message, args) => {
  const guildId = message.guild!.id;
  const isOwner = isBotOwnerOrAdmin(message.author.id);
  const hasPermission = isOwner || BOT_OWNER_IDS.length === 0;

  const subCommand = args[0]?.toLowerCase();

  if (!subCommand || subCommand === "help") {
    const helpEmbed = new EmbedBuilder()
      .setTitle("📋 أوامر الاشتراكات")
      .setColor(0x5865F2)
      .addFields(
        { name: "🔍 subscription info [guildId]", value: "معلومات الاشتراك للسيرفر الحالي أو سيرفر معين", inline: false },
        { name: "📋 subscription list [ownerId]", value: "قائمة اشتراكات مالك معين أو جميع الاشتراكات", inline: false },
        { name: "➕ subscription add <guildId> <type> <days> [ownerId] [ownerName]", value: "إضافة اشتراك جديد (مالكو البوت فقط)", inline: false },
        { name: "🔄 subscription renew <id> <days>", value: "تجديد اشتراك موجود (مالكو البوت فقط)", inline: false },
        { name: "❌ subscription remove <id>", value: "حذف اشتراك (مالكو البوت فقط)", inline: false },
        { name: "✅ subscription activate <id>", value: "تفعيل اشتراك معطل (مالكو البوت فقط)", inline: false },
        { name: "⛔ subscription deactivate <id>", value: "إيقاف اشتراك (مالكو البوت فقط)", inline: false },
      )
      .setFooter({ text: "أمثلة على أنواع البوت: system | levels | games | music | economy" })
      .setTimestamp();
    return message.reply({ embeds: [helpEmbed] });
  }

  if (subCommand === "info") {
    const targetGuildId = args[1] ?? guildId;
    const sub = getSubscriptionByGuild(targetGuildId);
    if (!sub) {
      const embed = new EmbedBuilder()
        .setTitle("❌ لا يوجد اشتراك")
        .setColor(0xff4444)
        .setDescription(`لا يوجد اشتراك نشط للسيرفر \`${targetGuildId}\``)
        .setTimestamp();
      return message.reply({ embeds: [embed] });
    }
    const days = daysLeft(sub.endDate);
    const color = days > 7 ? 0x00ff00 : days > 0 ? 0xffff00 : 0xff4444;
    const embed = new EmbedBuilder()
      .setTitle("📋 معلومات الاشتراك")
      .setColor(color)
      .addFields(
        { name: "🆔 معرف الاشتراك", value: `\`${sub.id}\``, inline: true },
        { name: "📋 نوع الاشتراك", value: SUB_TYPE_LABELS[sub.type] ?? sub.type, inline: true },
        { name: "✅ الحالة", value: days > 0 ? "🟢 نشط" : "🔴 منتهي", inline: true },
        { name: "👤 مسجل لـ", value: sub.ownerName ?? sub.ownerId, inline: true },
        { name: "🏠 السيرفر", value: sub.guildName ?? sub.guildId ?? "—", inline: true },
        { name: "⏳ الأيام المتبقية", value: `${days} يوم`, inline: true },
        { name: "📅 تاريخ الانتهاء", value: formatDate(sub.endDate), inline: true },
        { name: "📆 تاريخ البداية", value: formatDate(sub.startDate), inline: true },
        { name: "\u200b", value: "\u200b", inline: true },
        ...(sub.features?.length ? [{ name: "⭐ الميزات", value: sub.features.map((f: string) => `• ${f}`).join("\n"), inline: false }] : []),
        ...(sub.notes ? [{ name: "📝 ملاحظات", value: sub.notes, inline: false }] : []),
      )
      .setTimestamp();
    return message.reply({ embeds: [embed] });
  }

  if (subCommand === "list") {
    const ownerId = args[1];
    const allSubs = ownerId ? getSubscriptionsByOwner(ownerId) : getSubscriptionsData().subscriptions;
    if (allSubs.length === 0) {
      return message.reply({ embeds: [new EmbedBuilder().setTitle("📋 لا توجد اشتراكات").setColor(0xff4444).setDescription("لا توجد اشتراكات مسجلة").setTimestamp()] });
    }
    const chunkSize = 10;
    const chunks: typeof allSubs[] = [];
    for (let i = 0; i < allSubs.length; i += chunkSize) chunks.push(allSubs.slice(i, i + chunkSize));
    const embeds = chunks.map((chunk, idx) => {
      const embed = new EmbedBuilder()
        .setTitle(`📋 قائمة الاشتراكات ${chunks.length > 1 ? `(${idx + 1}/${chunks.length})` : ""}`)
        .setColor(0x5865F2).setTimestamp();
      chunk.forEach(sub => {
        const days = daysLeft(sub.endDate);
        const status = !sub.active ? "⛔" : days === 0 ? "🔴" : days <= 7 ? "🟡" : "🟢";
        embed.addFields({ name: `${status} ${sub.guildName ?? sub.guildId}`, value: `**ID:** \`${sub.id}\` | **النوع:** ${SUB_TYPE_LABELS[sub.type] ?? sub.type} | **المالك:** ${sub.ownerName ?? sub.ownerId} | **الأيام:** ${days}`, inline: false });
      });
      return embed;
    });
    return message.reply({ embeds: embeds.slice(0, 10) });
  }

  if (subCommand === "add") {
    if (!hasPermission) return replyError(message, "هذا الأمر لمالكي البوت فقط.");
    const targetGuildId = args[1];
    const type = args[2];
    const days = parseInt(args[3] ?? "30");
    const ownerId = args[4] ?? message.author.id;
    const ownerName = args.slice(5).join(" ") || message.author.username;
    if (!targetGuildId || !type) return replyError(message, "الاستخدام: `subscription add <guildId> <type> <days> [ownerId] [ownerName]`");
    if (!/^[a-z0-9_-]{1,32}$/i.test(type)) return replyError(message, "نوع البوت يجب أن يحتوي فقط على أحرف إنجليزية وأرقام وشرطة");
    if (isNaN(days) || days <= 0) return replyError(message, "يرجى إدخال عدد أيام صحيح (أكبر من 0)");
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);
    let guildName: string | undefined;
    try { const g = message.client.guilds.cache.get(targetGuildId); if (g) guildName = g.name; } catch {}
    const sub = addSubscription({ guildId: targetGuildId, guildName, ownerId, ownerName, type: type as any, startDate: new Date().toISOString(), endDate: endDate.toISOString(), active: true });
    const embed = new EmbedBuilder().setTitle("✅ تم إضافة الاشتراك").setColor(0x00ff00)
      .addFields(
        { name: "🆔 معرف الاشتراك", value: `\`${sub.id}\``, inline: true },
        { name: "📋 النوع", value: SUB_TYPE_LABELS[sub.type] ?? sub.type, inline: true },
        { name: "⏳ المدة", value: `${days} يوم`, inline: true },
        { name: "🏠 السيرفر", value: guildName ?? targetGuildId, inline: true },
        { name: "👤 المالك", value: `${ownerName} (\`${ownerId}\`)`, inline: true },
        { name: "📅 ينتهي في", value: formatDate(endDate.toISOString()), inline: true },
      ).setTimestamp();
    return message.reply({ embeds: [embed] });
  }

  if (subCommand === "renew") {
    if (!hasPermission) return replyError(message, "هذا الأمر لمالكي البوت فقط.");
    const subId = args[1];
    const days = parseInt(args[2] ?? "30");
    if (!subId) return replyError(message, "الاستخدام: `subscription renew <id> <days>`");
    if (isNaN(days) || days <= 0) return replyError(message, "يرجى إدخال عدد أيام صحيح");
    const data = getSubscriptionsData();
    const sub = data.subscriptions.find(s => s.id === subId);
    if (!sub) return replyError(message, `لم يتم العثور على اشتراك بالمعرف \`${subId}\``);
    const currentEnd = new Date(sub.endDate);
    const now = new Date();
    const baseDate = currentEnd > now ? currentEnd : now;
    baseDate.setDate(baseDate.getDate() + days);
    const updated = updateSubscription(subId, { endDate: baseDate.toISOString(), active: true });
    const embed = new EmbedBuilder().setTitle("🔄 تم تجديد الاشتراك").setColor(0x00ff00)
      .addFields(
        { name: "🆔 معرف الاشتراك", value: `\`${subId}\``, inline: true },
        { name: "🏠 السيرفر", value: sub.guildName ?? sub.guildId ?? "—", inline: true },
        { name: "➕ أيام مضافة", value: `${days} يوم`, inline: true },
        { name: "📅 ينتهي في", value: formatDate(updated?.endDate ?? ""), inline: true },
        { name: "⏳ الأيام المتبقية", value: `${daysLeft(updated?.endDate ?? "")} يوم`, inline: true },
      ).setTimestamp();
    return message.reply({ embeds: [embed] });
  }

  if (subCommand === "remove") {
    if (!hasPermission) return replyError(message, "هذا الأمر لمالكي البوت فقط.");
    const subId = args[1];
    if (!subId) return replyError(message, "الاستخدام: `subscription remove <id>`");
    const data = getSubscriptionsData();
    const sub = data.subscriptions.find(s => s.id === subId);
    if (!sub) return replyError(message, `لم يتم العثور على اشتراك بالمعرف \`${subId}\``);
    const removed = removeSubscription(subId);
    if (!removed) return replyError(message, "فشل في حذف الاشتراك");
    const embed = new EmbedBuilder().setTitle("❌ تم حذف الاشتراك").setColor(0xff4444)
      .addFields({ name: "🆔 المعرف", value: `\`${subId}\``, inline: true }, { name: "🏠 السيرفر", value: sub.guildName ?? sub.guildId ?? "—", inline: true })
      .setTimestamp();
    return message.reply({ embeds: [embed] });
  }

  if (subCommand === "activate") {
    if (!hasPermission) return replyError(message, "هذا الأمر لمالكي البوت فقط.");
    const subId = args[1];
    if (!subId) return replyError(message, "الاستخدام: `subscription activate <id>`");
    const updated = updateSubscription(subId, { active: true });
    if (!updated) return replyError(message, "لم يتم العثور على الاشتراك");
    return message.reply({ embeds: [new EmbedBuilder().setTitle("✅ تم تفعيل الاشتراك").setColor(0x00ff00).setDescription(`الاشتراك \`${subId}\` تم تفعيله.`).setTimestamp()] });
  }

  if (subCommand === "deactivate") {
    if (!hasPermission) return replyError(message, "هذا الأمر لمالكي البوت فقط.");
    const subId = args[1];
    if (!subId) return replyError(message, "الاستخدام: `subscription deactivate <id>`");
    const updated = updateSubscription(subId, { active: false });
    if (!updated) return replyError(message, "لم يتم العثور على الاشتراك");
    return message.reply({ embeds: [new EmbedBuilder().setTitle("⛔ تم إيقاف الاشتراك").setColor(0xff4444).setDescription(`الاشتراك \`${subId}\` تم إيقافه.`).setTimestamp()] });
  }

  return replyError(message, "أمر غير معروف. استخدم `subscription help` لرؤية جميع الأوامر.");
});
