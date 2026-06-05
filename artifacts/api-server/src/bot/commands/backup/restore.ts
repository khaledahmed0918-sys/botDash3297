import { PermissionFlagsBits, ChannelType } from "discord.js";
import { commands } from "../../client.js";
import { getBackupData } from "../../data.js";
import { successEmbed, errorEmbed, infoEmbed, warnEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from "discord.js";

commands.set("restore", async (message, args) => {
  const guildId = message.guild.id;
  if (message.guild.ownerId !== message.author.id) {
    return replyError(message, "هذا الأمر للمالك فقط.");
  }

  const backupId = args[0];
  if (!backupId) return replyError(message, "الاستخدام: restore معرف_النسخة");

  const backups = getBackupData();
  const backup = backups[backupId];
  if (!backup) return replyError(message, "لم يتم العثور على النسخة.");

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("restore_confirm").setLabel("✅ تأكيد الاستعادة").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("restore_cancel").setLabel("❌ إلغاء").setStyle(ButtonStyle.Secondary),
  );

  const msg = await message.reply({
    embeds: [warnEmbed(guildId, `هل تريد استعادة النسخة \`${backupId}\` من **${backup.guildName}**؟\nتاريخ: ${new Date(backup.timestamp).toLocaleString("ar-SA")}\nالرتب: ${backup.roles.length} | القنوات: ${backup.channels.length}`)],
    components: [row],
  });

  try {
    const interaction = await msg.awaitMessageComponent({ componentType: ComponentType.Button, time: 30000, filter: i => i.user.id === message.author.id });
    if (interaction.customId === "restore_cancel") {
      await interaction.update({ embeds: [errorEmbed(guildId, "تم الإلغاء.")], components: [] });
      return;
    }
    await interaction.update({ embeds: [infoEmbed(guildId, "⏳ جاري الاستعادة...")], components: [] });

    let restoredRoles = 0, restoredChannels = 0;
    for (const r of backup.roles) {
      try {
        const existing = message.guild.roles.cache.get(r.id) ?? message.guild.roles.cache.find(x => x.name === r.name);
        if (!existing) {
          await message.guild.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable });
          restoredRoles++;
        }
      } catch { /* skip */ }
    }

    await msg.edit({ embeds: [successEmbed(guildId, `✅ تم الاستعادة!\nالرتب المستعادة: ${restoredRoles}\nالقنوات: ${restoredChannels}`)] });
  } catch {
    await msg.edit({ embeds: [errorEmbed(guildId, "انتهى الوقت أو حدث خطأ.")], components: [] });
  }
});
