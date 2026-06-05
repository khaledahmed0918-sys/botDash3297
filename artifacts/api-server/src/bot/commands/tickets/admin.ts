import {
  PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ChannelType, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle,
} from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { successEmbed, errorEmbed, createEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";

commands.set("tadmin", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const buildPanel = () => {
    const gd = getGuildData(guildId);
    const ts = gd.ticketSettings ?? {};
    const openCount = Object.keys(ts.openTickets ?? {}).length;
    return createEmbed(guildId, {
      title: "🎫 إدارة التيكتات",
      description: "اختر الخيار المراد تعديله:",
      fields: [
        { name: "الفئة", value: ts.categoryId ? `<#${ts.categoryId}>` : "غير محدد", inline: true },
        { name: "قناة السجل", value: ts.logChannelId ? `<#${ts.logChannelId}>` : "غير محدد", inline: true },
        { name: "رتبة الدعم", value: ts.staffRoleId ? `<@&${ts.staffRoleId}>` : "غير محدد", inline: true },
        { name: "التيكتات المفتوحة", value: `${openCount}`, inline: true },
      ],
    });
  };

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("tick_setcat").setLabel("فئة").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("tick_setlog").setLabel("قناة السجل").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("tick_setrole").setLabel("رتبة الدعم").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("tick_panel").setLabel("إنشاء بانل").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId("tick_close_all").setLabel("إغلاق الكل").setStyle(ButtonStyle.Danger),
  );

  const msg = await message.reply({ embeds: [buildPanel()], components: [row] });

  const collector = msg.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 300000,
    filter: i => i.user.id === message.author.id,
  });

  collector.on("collect", async (interaction) => {
    const id = interaction.customId;
    const gd = getGuildData(guildId);
    const ts = { ...(gd.ticketSettings ?? {}) };

    if (id === "tick_setcat") {
      const modal = new ModalBuilder().setCustomId("tick_modal_cat").setTitle("فئة التيكتات");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("cat_id").setLabel("معرف الفئة").setStyle(TextInputStyle.Short).setRequired(true),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 60000 }).catch(() => null);
      if (!submit) return;
      const catId = submit.fields.getTextInputValue("cat_id").trim();
      const cat = message.guild.channels.cache.get(catId);
      if (!cat || cat.type !== ChannelType.GuildCategory) {
        await submit.reply({ embeds: [errorEmbed(guildId, "الفئة غير موجودة.")], ephemeral: true });
        return;
      }
      ts.categoryId = catId;
      updateGuildData(guildId, { ticketSettings: ts });
      await submit.reply({ embeds: [successEmbed(guildId, `تم تحديد فئة التيكتات: <#${catId}>`)], ephemeral: true });
      await msg.edit({ embeds: [buildPanel()] });
      return;
    }

    if (id === "tick_setlog") {
      const modal = new ModalBuilder().setCustomId("tick_modal_log").setTitle("قناة سجل التيكتات");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("log_id").setLabel("معرف القناة").setStyle(TextInputStyle.Short).setRequired(true),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 60000 }).catch(() => null);
      if (!submit) return;
      const logId = submit.fields.getTextInputValue("log_id").trim();
      const logCh = message.guild.channels.cache.get(logId);
      if (!logCh?.isTextBased()) {
        await submit.reply({ embeds: [errorEmbed(guildId, "القناة غير موجودة.")], ephemeral: true });
        return;
      }
      ts.logChannelId = logId;
      updateGuildData(guildId, { ticketSettings: ts });
      await submit.reply({ embeds: [successEmbed(guildId, `تم تحديد قناة سجل التيكتات: <#${logId}>`)], ephemeral: true });
      await msg.edit({ embeds: [buildPanel()] });
      return;
    }

    if (id === "tick_setrole") {
      const modal = new ModalBuilder().setCustomId("tick_modal_role").setTitle("رتبة دعم التيكتات");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("role_id").setLabel("معرف الرتبة").setStyle(TextInputStyle.Short).setRequired(true),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 60000 }).catch(() => null);
      if (!submit) return;
      const roleId = submit.fields.getTextInputValue("role_id").trim();
      const role = message.guild.roles.cache.get(roleId);
      if (!role) {
        await submit.reply({ embeds: [errorEmbed(guildId, "الرتبة غير موجودة.")], ephemeral: true });
        return;
      }
      ts.staffRoleId = roleId;
      updateGuildData(guildId, { ticketSettings: ts });
      await submit.reply({ embeds: [successEmbed(guildId, `تم تحديد رتبة الدعم: <@&${roleId}>`)], ephemeral: true });
      await msg.edit({ embeds: [buildPanel()] });
      return;
    }

    if (id === "tick_panel") {
      await interaction.deferUpdate();
      if (!message.channel.isTextBased()) return;
      const panelEmbed = createEmbed(guildId, {
        title: "🎫 فتح تيكت",
        description: "اضغط على الزر أدناه لفتح تيكت دعم.",
        color: 0x5865F2,
      });
      const panelRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("open_ticket").setLabel("🎫 افتح تيكت").setStyle(ButtonStyle.Success),
      );
      await message.channel.send({ embeds: [panelEmbed], components: [panelRow] });
      return;
    }

    if (id === "tick_close_all") {
      await interaction.deferUpdate();
      const openTickets = { ...(ts.openTickets ?? {}) };
      for (const channelId of Object.keys(openTickets)) {
        const ch = message.guild.channels.cache.get(channelId);
        if (ch) await ch.delete().catch(() => null);
      }
      ts.openTickets = {};
      updateGuildData(guildId, { ticketSettings: ts });
      await msg.edit({ embeds: [buildPanel()], components: [row] });
      return;
    }
  });

  collector.on("end", () => { msg.edit({ components: [] }).catch(() => null); });
});
