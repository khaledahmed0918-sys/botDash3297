import {
  PermissionFlagsBits, ActionRowBuilder, StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder, ComponentType,
} from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { successEmbed, createEmbed } from "../../utils/embed.js";
import { replyError } from "../../utils/reply.js";

const ALL_COMMANDS = [
  "ban", "unban", "unbanall", "kick", "timeout", "untimeout",
  "mute", "unmute", "vmute", "vunmute", "warn", "removewarn",
  "warn-list", "allwarnings", "allbans", "clear", "setnick", "prison", "unprison",
  "move", "moveme", "vkick", "lock", "unlock", "show", "hide",
  "slowmode", "callow", "cdeny", "chide", "cunhide",
  "role", "remove-role", "roleall", "createrole", "saurole",
  "say", "send", "backup", "restore",
  "vip", "tsettings", "log", "setprefix", "cut", "recut",
  "antispam", "antilink", "antibot", "antigif", "word",
  "owneradd", "ownerremove", "adminlist",
];

const COMMAND_CHUNKS: string[][] = [];
for (let i = 0; i < ALL_COMMANDS.length; i += 25) {
  COMMAND_CHUNKS.push(ALL_COMMANDS.slice(i, i + 25));
}

commands.set("allow", async (message, args) => {
  const guildId = message.guild!.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.Administrator)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const target = message.mentions.members?.first() ?? message.mentions.roles.first();
  if (!target) {
    return replyError(message, "الاستخدام: `allow @عضو` أو `allow @رتبة`");
  }

  const isRole = "color" in target;
  const targetId = target.id;
  const targetName = isRole ? (target as any).name : (target as any).user?.username ?? targetId;

  const chunk = COMMAND_CHUNKS[0] ?? [];

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId("allow_select_cmds")
    .setPlaceholder("Select commands to allow")
    .setMinValues(1)
    .setMaxValues(chunk.length)
    .addOptions(
      chunk.map(cmd =>
        new StringSelectMenuOptionBuilder().setLabel(cmd).setValue(cmd).setDescription(`أمر ${cmd}`)
      )
    );

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

  const embed = createEmbed(guildId, {
    title: isRole ? `🛡️ صلاحيات الرتبة: @${targetName}` : `👤 صلاحيات العضو: ${targetName}`,
    description: "اختر الصلاحيات التي تريدها\nيمكنك اختيار اكثر من صلاحيه في نفس الوقت",
  });

  const msg = await message.reply({ embeds: [embed], components: [row] });

  const collector = msg.createMessageComponentCollector({
    componentType: ComponentType.StringSelect,
    time: 120000,
    filter: i => i.user.id === message.author.id,
  });

  collector.on("collect", async (interaction) => {
    const selected = interaction.values;
    const gd = getGuildData(guildId);
    const shortcuts = { ...(gd.shortcuts ?? {}) };

    for (const cmdName of selected) {
      const key = isRole ? `_allow_roles_${cmdName}` : `_allow_users_${cmdName}`;
      const current: string[] = Array.isArray(shortcuts[key]) ? [...(shortcuts[key] as string[])] : [];
      if (!current.includes(targetId)) current.push(targetId);
      shortcuts[key] = current as any;
    }

    updateGuildData(guildId, { shortcuts });

    const cmdList = selected.map(c => `\`${c}\``).join(", ");
    await interaction.update({
      embeds: [successEmbed(guildId, `تم منح **${targetName}** صلاحية الأوامر التالية:\n${cmdList}`, `✅ تم منح الصلاحيات`)],
      components: [],
    });
  });

  collector.on("end", (_, reason) => {
    if (reason === "time") msg.edit({ components: [] }).catch(() => null);
  });
});
