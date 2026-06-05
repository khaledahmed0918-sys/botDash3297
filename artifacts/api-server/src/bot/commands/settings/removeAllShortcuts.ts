import { PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { successEmbed, errorEmbed, warnEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";

commands.set("removeAllShortcuts", async (message) => {
  const guildId = message.guild!.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("ras_confirm").setLabel("✅ تأكيد").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("ras_cancel").setLabel("❌ إلغاء").setStyle(ButtonStyle.Secondary),
  );

  const msg = await message.reply({ embeds: [warnEmbed(guildId, "هل تريد حذف جميع الاختصارات؟")], components: [row] });

  try {
    const interaction = await msg.awaitMessageComponent({ componentType: ComponentType.Button, time: 30000, filter: i => i.user.id === message.author.id });
    if (interaction.customId === "ras_cancel") {
      await interaction.update({ embeds: [errorEmbed(guildId, "تم الإلغاء.")], components: [] });
      return;
    }
    updateGuildData(guildId, { shortcuts: {} });
    await interaction.update({ embeds: [successEmbed(guildId, "تم حذف جميع الاختصارات.")], components: [] });
  } catch {
    await msg.edit({ embeds: [errorEmbed(guildId, "انتهى الوقت.")], components: [] });
  }
});
