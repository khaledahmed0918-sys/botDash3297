import { PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, Colors } from "discord.js";
import { commands } from "../../client.js";
import { successEmbed, errorEmbed, warnEmbed, createEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";
import { logToChannel } from "../../utils/logChannel.js";

commands.set("unbanall", async (message) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.BanMembers)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("unbanall_confirm").setLabel("✅ تأكيد").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("unbanall_cancel").setLabel("❌ إلغاء").setStyle(ButtonStyle.Secondary),
  );

  const msg = await message.reply({ embeds: [warnEmbed(guildId, "هل أنت متأكد أنك تريد رفع الحظر عن **جميع** المحظورين؟")], components: [row] });

  try {
    const interaction = await msg.awaitMessageComponent({ componentType: ComponentType.Button, time: 30000, filter: i => i.user.id === message.author.id });
    if (interaction.customId === "unbanall_cancel") {
      await interaction.update({ embeds: [errorEmbed(guildId, "تم الإلغاء.")], components: [] });
      return;
    }

    await interaction.update({ embeds: [warnEmbed(guildId, "⏳ جاري رفع الحظر عن الجميع...")], components: [] });
    const bans = await message.guild.bans.fetch();
    let count = 0;
    for (const [userId] of bans) {
      await message.guild.members.unban(userId).catch(() => null);
      count++;
    }

    logToChannel(guildId, "ban", createEmbed(guildId, {
      title: "🔓 رفع حظر الجميع",
      fields: [
        { name: "المشرف", value: `${message.author.tag}`, inline: true },
        { name: "عدد المفكوك حظرهم", value: `${count}`, inline: true },
      ],
      color: Colors.Green,
      timestamp: true,
    })).catch(() => null);

    await msg.edit({ embeds: [successEmbed(guildId, `تم رفع الحظر عن **${count}** شخص.`)] });
  } catch {
    await msg.edit({ embeds: [errorEmbed(guildId, "انتهى الوقت أو حدث خطأ.")], components: [] });
  }
});
