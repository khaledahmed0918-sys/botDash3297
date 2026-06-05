import { StringSelectMenuBuilder, ActionRowBuilder, EmbedBuilder, ComponentType } from "discord.js";
import { commands } from "../../client.js";

const CATEGORIES: Record<string, { emoji: string; desc: string; cmds: [string, string][] }> = {
  "معلومات": {
    emoji: "ℹ️",
    desc: "أوامر عرض معلومات السيرفر والأعضاء",
    cmds: [
      ["ping", "قياس سرعة الاستجابة"],
      ["user / profile @عضو", "معلومات عضو وملفه"],
      ["avatar @عضو", "عرض صورة عضو"],
      ["serverinfo", "معلومات السيرفر"],
      ["check @رتبة", "عدد أعضاء الرتبة"],
      ["checkvc #قناة", "عدد أعضاء القناة الصوتية"],
      ["first #قناة", "أول رسالة في قناة"],
      ["inrole @رتبة", "قائمة أعضاء رتبة"],
      ["inadmi", "قائمة المشرفين"],
    ],
  },
  "إدارة": {
    emoji: "🔨",
    desc: "أوامر الإشراف وإدارة الأعضاء",
    cmds: [
      ["ban @عضو [سبب]", "حظر عضو"],
      ["unban [معرف]", "رفع الحظر"],
      ["kick @عضو [سبب]", "طرد عضو"],
      ["timeout @عضو [مدة] [سبب]", "تقييد عضو مؤقتاً"],
      ["mute @عضو [مدة] [سبب]", "كتم عضو"],
      ["unmute @عضو", "رفع كتم"],
      ["warn @عضو [سبب]", "تحذير عضو"],
      ["warns @عضو", "عرض تحذيرات عضو"],
      ["removewarn [معرف]", "حذف تحذير"],
      ["prison @عضو [مدة] [سبب]", "سجن عضو"],
      ["unprison @عضو", "إطلاق سراح عضو"],
      ["clear [عدد]", "حذف رسائل"],
    ],
  },
  "ألوان": {
    emoji: "🎨",
    desc: "نظام ألوان الرتب التفاعلي",
    cmds: [
      ["color [رقم/اسم]", "تغيير لونك"],
      ["colors", "قائمة الألوان المتاحة"],
      ["ctcolor", "إزالة لونك الحالي"],
      ["addco @رتبة [hex]", "إضافة لون (أدمن)"],
      ["toggleco", "تفعيل/تعطيل نظام الألوان"],
      ["igcolor @عضو", "إعفاء عضو من الألوان"],
    ],
  },
  "تيكتات": {
    emoji: "🎫",
    desc: "نظام تذاكر الدعم الفني",
    cmds: [
      ["tadmin", "لوحة إدارة التيكتات"],
      ["tsend", "إرسال رسالة الاستقبال للقناة المحددة"],
      ["close", "إغلاق التيكت الحالي مع سجل"],
      ["tclaim", "استلام التيكت وكسب نقطة"],
      ["add @عضو", "إضافة عضو للتيكت"],
      ["remove @عضو", "إزالة عضو من التيكت"],
      ["tblock @عضو", "حظر عضو من التيكتات"],
      ["tblocked", "قائمة المحظورين"],
      ["ptick @عضو", "عرض نقاط تيكتات عضو"],
      ["upoints @عضو [نقاط]", "تعديل نقاط عضو"],
      ["apoints @عضو [نقاط]", "إضافة نقاط لعضو"],
      ["dlpoints @عضو", "مسح نقاط عضو"],
    ],
  },
  "دعوات": {
    emoji: "📨",
    desc: "نظام تتبع دعوات السيرفر",
    cmds: [
      ["invites [@عضو]", "عدد دعوات عضو"],
      ["top-invites", "لوحة صدارة الدعوات"],
    ],
  },
  "نسخ احتياطي": {
    emoji: "💾",
    desc: "نظام النسخ الاحتياطي للسيرفر",
    cmds: [
      ["backup create", "إنشاء نسخة احتياطية"],
      ["backup list", "عرض النسخ الاحتياطية"],
      ["backup restore [معرف]", "استعادة نسخة"],
      ["backup delete [معرف]", "حذف نسخة"],
    ],
  },
  "إعدادات": {
    emoji: "⚙️",
    desc: "أوامر ضبط البوت والسيرفر",
    cmds: [
      ["setprefix [بادئة]", "تغيير بادئة البوت"],
      ["stchannel #قناة", "تحديد قناة الألوان"],
      ["reactrole [msgId] [emoji] @رتبة", "ربط تفاعل برتبة"],
      ["cut [اسم] [أمر]", "إضافة اختصار أمر"],
      ["listcut", "قائمة الاختصارات"],
      ["setlimit [أمر] [عدد] [دقائق]", "تحديد معدل استخدام أمر"],
      ["owneradd @عضو", "إضافة مالك بوت"],
      ["allow [أمر] @رتبة", "السماح لرتبة باستخدام أمر"],
      ["togpro", "تفعيل/تعطيل نظام الحماية"],
      ["channel-wlc #قناة", "تحديد قناة الترحيب"],
    ],
  },
};

commands.set("help", async (message) => {
  const catNames = Object.keys(CATEGORIES);

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`help_sel:${message.id}`)
    .setPlaceholder("📂 اختر قسماً لعرض أوامره...")
    .addOptions(
      catNames.map(name => ({
        label: `${CATEGORIES[name]!.emoji} ${name}`,
        value: name,
        description: CATEGORIES[name]!.desc.slice(0, 100),
      }))
    );

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);

  const mainEmbed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("📚 قائمة الأوامر")
    .setDescription(
      catNames
        .map(name => `${CATEGORIES[name]!.emoji} **${name}** — ${CATEGORIES[name]!.desc}`)
        .join("\n")
    )
    .setFooter({ text: "اختر قسماً من القائمة أدناه لعرض أوامره بالتفصيل" })
    .setTimestamp();

  const reply = await message.reply({ embeds: [mainEmbed], components: [row] });

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.StringSelect,
    time: 120_000,
    filter: i => i.user.id === message.author.id && i.customId === `help_sel:${message.id}`,
  });

  collector.on("collect", async i => {
    const catName = i.values[0]!;
    const cat = CATEGORIES[catName];
    if (!cat) return;

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`${cat.emoji} ${catName}`)
      .setDescription(cat.cmds.map(([cmd, desc]) => `\`${cmd}\` — ${desc}`).join("\n"))
      .setFooter({ text: "استخدم القائمة للتنقل بين الأقسام" })
      .setTimestamp();

    await i.update({ embeds: [embed], components: [row] });
  });

  collector.on("end", () => {
    reply.edit({ components: [] }).catch(() => null);
  });
});
