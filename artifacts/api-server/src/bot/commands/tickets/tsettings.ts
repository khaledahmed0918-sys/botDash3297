import {
  PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle,
} from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { successEmbed, errorEmbed, createEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";

commands.set("tsettings", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const gd = getGuildData(guildId);

  const buildEmbed = () => createEmbed(guildId, {
    title: "⚙️ إعدادات السيرفر",
    fields: [
      { name: "🔤 البريفيكس", value: `\`${gd.prefix ?? "!"}\``, inline: true },
      { name: "🌐 وضع الإيمبيد", value: gd.embedMode ? "✅ مفعل" : "❌ معطل", inline: true },
      { name: "🛡️ الحماية", value: gd.toggleProtection ? "✅ مفعلة" : "❌ معطلة", inline: true },
      { name: "👋 الترحيب", value: gd.welcomeEnabled ? "✅ مفعل" : "❌ معطل", inline: true },
      { name: "🎨 الألوان", value: gd.colorSystemEnabled ? "✅ مفعل" : "❌ معطل", inline: true },
    ],
  });

  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("ts_prefix").setLabel("تغيير البريفيكس").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("ts_embed").setLabel("تبديل الإيمبيد").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("ts_protection").setLabel("تبديل الحماية").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("ts_welcome").setLabel("تبديل الترحيب").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("ts_colors").setLabel("تبديل الألوان").setStyle(ButtonStyle.Secondary),
  );

  const msg = await message.reply({ embeds: [buildEmbed()], components: [row1] });

  const collector = msg.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 300000,
    filter: i => i.user.id === message.author.id,
  });

  collector.on("collect", async (interaction) => {
    const id = interaction.customId;

    if (id === "ts_prefix") {
      const modal = new ModalBuilder().setCustomId("ts_modal_prefix").setTitle("تغيير البريفيكس");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder().setCustomId("prefix_val").setLabel("البريفيكس الجديد").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10),
      ));
      await interaction.showModal(modal);
      const submit = await interaction.awaitModalSubmit({ time: 60000 }).catch(() => null);
      if (!submit) return;
      const prefix = submit.fields.getTextInputValue("prefix_val").trim();
      updateGuildData(guildId, { prefix });
      gd.prefix = prefix;
      await submit.reply({ embeds: [successEmbed(guildId, `تم تغيير البريفيكس إلى \`${prefix}\``)], ephemeral: true });
      await msg.edit({ embeds: [buildEmbed()] });
      return;
    }

    if (id === "ts_embed") {
      const newVal = !(gd.embedMode ?? false);
      updateGuildData(guildId, { embedMode: newVal });
      gd.embedMode = newVal;
      await interaction.update({ embeds: [buildEmbed()], components: [row1] });
      return;
    }

    if (id === "ts_protection") {
      const newVal = !(gd.toggleProtection ?? false);
      updateGuildData(guildId, { toggleProtection: newVal });
      gd.toggleProtection = newVal;
      await interaction.update({ embeds: [buildEmbed()], components: [row1] });
      return;
    }

    if (id === "ts_welcome") {
      const newVal = !(gd.welcomeEnabled ?? false);
      updateGuildData(guildId, { welcomeEnabled: newVal });
      gd.welcomeEnabled = newVal;
      await interaction.update({ embeds: [buildEmbed()], components: [row1] });
      return;
    }

    if (id === "ts_colors") {
      const newVal = !(gd.colorSystemEnabled ?? false);
      updateGuildData(guildId, { colorSystemEnabled: newVal });
      gd.colorSystemEnabled = newVal;
      await interaction.update({ embeds: [buildEmbed()], components: [row1] });
      return;
    }
  });

  collector.on("end", () => { msg.edit({ components: [] }).catch(() => null); });
});
