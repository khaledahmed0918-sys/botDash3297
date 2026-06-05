import {
  PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ComponentType, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle,
} from "discord.js";
import { commands } from "../../client.js";
import { client } from "../../client.js";
import { getGuildData, updateGuildData, getSubscriptionByGuild } from "../../data.js";
import { createEmbed, successEmbed, errorEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";

function buildVipEmbed(guildId: string) {
  const gd = getGuildData(guildId);
  const sub = getSubscriptionByGuild(guildId);
  const now = new Date();
  let daysLeft = 0;
  let color = 0x2b2d31;

  if (sub && sub.active) {
    const end = new Date(sub.endDate);
    daysLeft = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86400000));
    color = daysLeft > 7 ? 0x57f287 : daysLeft > 0 ? 0xfee75c : 0xed4245;
  }

  const embed = new EmbedBuilder()
    .setTitle("معلومات الاشتراك VIP")
    .setColor(color)
    .setThumbnail(client.user?.displayAvatarURL() ?? null)
    .addFields(
      { name: "الاشتراك :", value: sub ? `#${sub.id}` : "لا يوجد اشتراك", inline: true },
      { name: "المدة المتبقية :", value: sub ? `${daysLeft} days` : "—", inline: true },
      { name: "نوع البوت :", value: sub ? (sub.type === "system" ? "System" : sub.type) : "—", inline: true },
      { name: "اسم المتجر :", value: sub?.guildName ?? "—", inline: true },
      { name: "أونر البوت :", value: sub?.ownerName ? `@${sub.ownerName}` : "—", inline: true },
      { name: "\u200b", value: "\u200b", inline: true },
    )
    .setTimestamp();

  return { embed, gd };
}

function buildVipRows() {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("vip_restart").setLabel("Restart Bot").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("vip_set_avatar").setLabel("Set Avatar").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("vip_set_name").setLabel("Set Name").setStyle(ButtonStyle.Secondary),
  );
  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("vip_set_stats").setLabel("Set Stats").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("vip_set_banner").setLabel("Set Banner").setStyle(ButtonStyle.Secondary),
  );
  const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("vip_set_prefix").setLabel("Set Prefix").setStyle(ButtonStyle.Primary),
  );
  return [row1, row2, row3];
}

commands.set("vip", async (message) => {
  const guildId = message.guild!.id;
  if (message.guild!.ownerId !== message.author.id && !message.member!.permissions.has(PermissionFlagsBits.Administrator)) {
    return replyError(message, "هذا الأمر للمالك والمشرفين فقط.");
  }

  const { embed } = buildVipEmbed(guildId);
  const rows = buildVipRows();
  const msg = await message.reply({ embeds: [embed], components: rows });

  const collector = msg.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 300000,
    filter: i => i.user.id === message.author.id,
  });

  collector.on("collect", async (interaction) => {
    const id = interaction.customId;

    if (id === "vip_restart") {
      await interaction.reply({ embeds: [createEmbed(guildId, { title: "🔄 إعادة التشغيل", description: "جاري إعادة تشغيل البوت...", color: 0xfee75c })], ephemeral: true });
      setTimeout(() => process.exit(0), 1500);
      return;
    }

    if (id === "vip_set_avatar") {
      const modal = new ModalBuilder().setCustomId("vip_modal_avatar").setTitle("Set Avatar");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("avatar_url").setLabel("رابط الصورة (URL)").setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder("https://example.com/avatar.png"),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 120000 }).catch(() => null);
      if (!submit) return;
      const url = submit.fields.getTextInputValue("avatar_url");
      try {
        await client.user?.setAvatar(url);
        await submit.reply({ embeds: [successEmbed(guildId, "تم تغيير الأفتار بنجاح.")], ephemeral: true });
      } catch {
        await submit.reply({ embeds: [errorEmbed(guildId, "تعذر تغيير الأفتار. تأكد من صحة الرابط.")], ephemeral: true });
      }
      return;
    }

    if (id === "vip_set_name") {
      const modal = new ModalBuilder().setCustomId("vip_modal_name").setTitle("Set Name");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("bot_name").setLabel("اسم البوت الجديد").setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder("اسم البوت..."),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 120000 }).catch(() => null);
      if (!submit) return;
      const name = submit.fields.getTextInputValue("bot_name");
      try {
        await client.user?.setUsername(name);
        await submit.reply({ embeds: [successEmbed(guildId, `تم تغيير اسم البوت إلى **${name}** بنجاح.`)], ephemeral: true });
      } catch {
        await submit.reply({ embeds: [errorEmbed(guildId, "تعذر تغيير الاسم. قد تكون وصلت الحد اليومي.")], ephemeral: true });
      }
      return;
    }

    if (id === "vip_set_stats") {
      const modal = new ModalBuilder().setCustomId("vip_modal_stats").setTitle("Set Stats");
      modal.addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder().setCustomId("stats_text").setLabel("معلومات الإحصائيات").setStyle(TextInputStyle.Paragraph).setRequired(true).setPlaceholder("الأعضاء: {members}\nالقنوات: {channels}"),
        ),
      );
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 120000 }).catch(() => null);
      if (!submit) return;
      const statsText = submit.fields.getTextInputValue("stats_text");
      updateGuildData(guildId, { statsText });
      await submit.reply({ embeds: [successEmbed(guildId, "تم حفظ إعدادات الإحصائيات.")], ephemeral: true });
      return;
    }

    if (id === "vip_set_banner") {
      const modal = new ModalBuilder().setCustomId("vip_modal_banner").setTitle("Set Banner");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("banner_url").setLabel("رابط البانر (URL)").setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder("https://example.com/banner.gif"),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 120000 }).catch(() => null);
      if (!submit) return;
      const url = submit.fields.getTextInputValue("banner_url");
      try {
        await client.user?.setBanner(url);
        await submit.reply({ embeds: [successEmbed(guildId, "تم تغيير البانر بنجاح.")], ephemeral: true });
      } catch {
        await submit.reply({ embeds: [errorEmbed(guildId, "تعذر تغيير البانر. تأكد من صحة الرابط وأن حساب البوت Nitro.")], ephemeral: true });
      }
      return;
    }

    if (id === "vip_set_prefix") {
      const modal = new ModalBuilder().setCustomId("vip_modal_prefix").setTitle("Set Prefix");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("prefix_val").setLabel("البريفيكس الجديد").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10).setPlaceholder("! أو # أو ."),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 120000 }).catch(() => null);
      if (!submit) return;
      const prefix = submit.fields.getTextInputValue("prefix_val").trim();
      updateGuildData(guildId, { prefix });
      await submit.reply({ embeds: [successEmbed(guildId, `تم تغيير البريفيكس إلى \`${prefix}\`.`)], ephemeral: true });
      const { embed: updated } = buildVipEmbed(guildId);
      await msg.edit({ embeds: [updated], components: rows });
      return;
    }
  });

  collector.on("end", () => {
    msg.edit({ components: [] }).catch(() => null);
  });
});
