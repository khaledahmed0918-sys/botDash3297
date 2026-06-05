import { Events, Colors, AuditLogEvent } from "discord.js";
import { client } from "../client.js";
import { getGuildData } from "../data.js";
import { createEmbed } from "../utils/embed.js";
import { logger } from "../../lib/logger.js";

// ─── Helper: send to a named log channel ──────────────────────────────────────
async function sendLog(
  guildId: string,
  channelKey: string,
  embed: import("discord.js").EmbedBuilder,
): Promise<void> {
  const gd = getGuildData(guildId);
  const channelId = gd.logChannels?.[channelKey];
  if (!channelId) return;
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;
  const channel = guild.channels.cache.get(channelId);
  if (!channel?.isTextBased()) return;
  await channel.send({ embeds: [embed] }).catch(() => null);
}

// ─── Message Delete ────────────────────────────────────────────────────────────
client.on(Events.MessageDelete, async (message) => {
  try {
    if (!message.guild) return;
    if (message.author?.bot) return;
    const guildId = message.guild.id;

    let deletedBy = "غير معروف";
    try {
      await new Promise(r => setTimeout(r, 1000));
      const auditLogs = await message.guild.fetchAuditLogs({
        type: AuditLogEvent.MessageDelete,
        limit: 5,
      });
      const entry = auditLogs.entries.find(e =>
        (e.target as any)?.id === message.author?.id &&
        Date.now() - e.createdTimestamp < 5000
      );
      if (entry?.executor) deletedBy = `${entry.executor.tag} (${entry.executor.id})`;
    } catch { /* insufficient permissions */ }

    const embed = createEmbed(guildId, {
      title: "🗑️ رسالة محذوفة",
      fields: [
        {
          name: "المرسل",
          value: message.author ? `${message.author.tag} (${message.author.id})` : "غير معروف",
          inline: true,
        },
        { name: "القناة", value: `<#${message.channelId}>`, inline: true },
        { name: "المُحذِّف", value: deletedBy, inline: true },
        {
          name: "المحتوى",
          value: message.content?.slice(0, 1024) || "*لا يوجد نص*",
          inline: false,
        },
      ],
      color: Colors.Red,
      timestamp: true,
    });

    await sendLog(guildId, "messages", embed);

    if (message.attachments.size > 0) {
      const attachEmbed = createEmbed(guildId, {
        title: "🖼️ ملف/صورة محذوفة",
        fields: [
          {
            name: "المرسل",
            value: message.author ? `${message.author.tag} (${message.author.id})` : "غير معروف",
            inline: true,
          },
          { name: "القناة", value: `<#${message.channelId}>`, inline: true },
          {
            name: "الملفات",
            value: [...message.attachments.values()]
              .map(a => a.url)
              .join("\n")
              .slice(0, 1024),
            inline: false,
          },
        ],
        color: Colors.Orange,
        timestamp: true,
      });
      await sendLog(guildId, "deleted-pic", attachEmbed);
    }
  } catch (err) {
    logger.error({ err }, "MessageDelete log error");
  }
});

// ─── Message Update (Edit) ────────────────────────────────────────────────────
client.on(Events.MessageUpdate, async (oldMsg, newMsg) => {
  try {
    if (!newMsg.guild) return;
    if (newMsg.author?.bot) return;
    if (oldMsg.content === newMsg.content) return;
    const guildId = newMsg.guild.id;

    const embed = createEmbed(guildId, {
      title: "✏️ رسالة معدَّلة",
      fields: [
        {
          name: "المرسل",
          value: newMsg.author ? `${newMsg.author.tag} (${newMsg.author.id})` : "غير معروف",
          inline: true,
        },
        { name: "القناة", value: `<#${newMsg.channelId}>`, inline: true },
        {
          name: "قبل التعديل",
          value: oldMsg.content?.slice(0, 512) || "*فارغ*",
          inline: false,
        },
        {
          name: "بعد التعديل",
          value: newMsg.content?.slice(0, 512) || "*فارغ*",
          inline: false,
        },
      ],
      color: Colors.Yellow,
      timestamp: true,
    });

    await sendLog(guildId, "messages", embed);
  } catch (err) {
    logger.error({ err }, "MessageUpdate log error");
  }
});

// ─── Voice State Update ───────────────────────────────────────────────────────
client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
  try {
    const guild = newState.guild ?? oldState.guild;
    const member = newState.member ?? oldState.member;
    if (!guild || !member) return;
    if (member.user.bot) return;
    const guildId = guild.id;

    if (!oldState.channelId && newState.channelId) {
      const embed = createEmbed(guildId, {
        title: "🔊 انضمام لقناة صوتية",
        fields: [
          { name: "العضو", value: `${member.user.tag} (${member.id})`, inline: true },
          { name: "القناة", value: `<#${newState.channelId}>`, inline: true },
        ],
        thumbnail: member.user.displayAvatarURL({ size: 64 }),
        color: Colors.Green,
        timestamp: true,
      });
      await sendLog(guildId, "voice", embed);
    } else if (oldState.channelId && !newState.channelId) {
      const embed = createEmbed(guildId, {
        title: "🔇 مغادرة قناة صوتية",
        fields: [
          { name: "العضو", value: `${member.user.tag} (${member.id})`, inline: true },
          { name: "القناة", value: `<#${oldState.channelId}>`, inline: true },
        ],
        thumbnail: member.user.displayAvatarURL({ size: 64 }),
        color: Colors.Red,
        timestamp: true,
      });
      await sendLog(guildId, "voice", embed);
      await sendLog(guildId, "disconnect", embed);
    } else if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
      const embed = createEmbed(guildId, {
        title: "🔀 انتقال بين القنوات الصوتية",
        fields: [
          { name: "العضو", value: `${member.user.tag} (${member.id})`, inline: true },
          { name: "من", value: `<#${oldState.channelId}>`, inline: true },
          { name: "إلى", value: `<#${newState.channelId}>`, inline: true },
        ],
        thumbnail: member.user.displayAvatarURL({ size: 64 }),
        color: Colors.Blurple,
        timestamp: true,
      });
      await sendLog(guildId, "voice", embed);
    }
  } catch (err) {
    logger.error({ err }, "VoiceStateUpdate log error");
  }
});

// ─── Member Update: nickname + roles ──────────────────────────────────────────
client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  try {
    if (newMember.user.bot) return;
    const guildId = newMember.guild.id;

    if (oldMember.nickname !== newMember.nickname) {
      const embed = createEmbed(guildId, {
        title: "📝 تغيير النيك نيم",
        fields: [
          { name: "العضو", value: `${newMember.user.tag} (${newMember.id})`, inline: true },
          { name: "قبل", value: oldMember.nickname ?? "*لا يوجد*", inline: true },
          { name: "بعد", value: newMember.nickname ?? "*لا يوجد*", inline: true },
        ],
        thumbnail: newMember.user.displayAvatarURL({ size: 64 }),
        color: 0x9b59b6,
        timestamp: true,
      });
      await sendLog(guildId, "nicknames", embed);
    }

    const addedRoles = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
    const removedRoles = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));

    if (addedRoles.size > 0 || removedRoles.size > 0) {
      const fields: Array<{ name: string; value: string; inline?: boolean }> = [
        { name: "العضو", value: `${newMember.user.tag} (${newMember.id})`, inline: false },
      ];
      if (addedRoles.size > 0) {
        fields.push({
          name: "✅ رتب أُضيفت",
          value: [...addedRoles.values()].map(r => `<@&${r.id}>`).join(", ").slice(0, 512),
          inline: false,
        });
      }
      if (removedRoles.size > 0) {
        fields.push({
          name: "❌ رتب أُزيلت",
          value: [...removedRoles.values()].map(r => `<@&${r.id}>`).join(", ").slice(0, 512),
          inline: false,
        });
      }
      const embed = createEmbed(guildId, {
        title: "🏷️ تغيير الرتب",
        fields,
        thumbnail: newMember.user.displayAvatarURL({ size: 64 }),
        color: Colors.Orange,
        timestamp: true,
      });
      await sendLog(guildId, "roles", embed);
    }
  } catch (err) {
    logger.error({ err }, "GuildMemberUpdate log error");
  }
});

// ─── Channel Events ───────────────────────────────────────────────────────────
client.on(Events.ChannelCreate, async (channel) => {
  try {
    if (!("guild" in channel) || !channel.guild) return;
    const guildId = channel.guild.id;
    const embed = createEmbed(guildId, {
      title: "📁 قناة جديدة أُنشئت",
      fields: [
        { name: "الاسم", value: channel.name, inline: true },
        { name: "النوع", value: String(channel.type), inline: true },
      ],
      color: Colors.Green,
      timestamp: true,
    });
    await sendLog(guildId, "channel", embed);
  } catch (err) {
    logger.error({ err }, "ChannelCreate log error");
  }
});

client.on(Events.ChannelDelete, async (channel) => {
  try {
    if (!("guild" in channel) || !channel.guild) return;
    const guildId = channel.guild.id;
    const embed = createEmbed(guildId, {
      title: "🗑️ قناة حُذفت",
      fields: [
        { name: "الاسم", value: channel.name, inline: true },
        { name: "النوع", value: String(channel.type), inline: true },
      ],
      color: Colors.Red,
      timestamp: true,
    });
    await sendLog(guildId, "channel", embed);
  } catch (err) {
    logger.error({ err }, "ChannelDelete log error");
  }
});

client.on(Events.ChannelUpdate, async (oldChannel, newChannel) => {
  try {
    if (!("guild" in newChannel) || !newChannel.guild) return;
    if (!("name" in oldChannel) || !("name" in newChannel)) return;
    if (oldChannel.name === newChannel.name) return;
    const guildId = newChannel.guild.id;
    const embed = createEmbed(guildId, {
      title: "✏️ تعديل قناة",
      fields: [
        { name: "قبل", value: oldChannel.name, inline: true },
        { name: "بعد", value: newChannel.name, inline: true },
      ],
      color: Colors.Yellow,
      timestamp: true,
    });
    await sendLog(guildId, "channel", embed);
  } catch (err) {
    logger.error({ err }, "ChannelUpdate log error");
  }
});

// ─── Emoji Events ─────────────────────────────────────────────────────────────
client.on(Events.GuildEmojiCreate, async (emoji) => {
  try {
    const guildId = emoji.guild.id;
    const embed = createEmbed(guildId, {
      title: "😀 إيموجي جديد أُضيف",
      fields: [
        { name: "الاسم", value: emoji.name ?? "?", inline: true },
        { name: "المعرف", value: emoji.id, inline: true },
      ],
      thumbnail: emoji.imageURL({ size: 64 }) ?? undefined,
      color: Colors.Green,
      timestamp: true,
    });
    await sendLog(guildId, "emoji", embed);
  } catch (err) {
    logger.error({ err }, "GuildEmojiCreate log error");
  }
});

client.on(Events.GuildEmojiDelete, async (emoji) => {
  try {
    const guildId = emoji.guild.id;
    const embed = createEmbed(guildId, {
      title: "❌ إيموجي حُذف",
      fields: [
        { name: "الاسم", value: emoji.name ?? "?", inline: true },
        { name: "المعرف", value: emoji.id, inline: true },
      ],
      color: Colors.Red,
      timestamp: true,
    });
    await sendLog(guildId, "emoji", embed);
  } catch (err) {
    logger.error({ err }, "GuildEmojiDelete log error");
  }
});

// ─── Reaction Add/Remove logging ──────────────────────────────────────────────
client.on(Events.MessageReactionAdd, async (reaction, user) => {
  try {
    if (user.bot) return;
    if (!reaction.message.guild) return;
    const guildId = reaction.message.guild.id;

    const embed = createEmbed(guildId, {
      title: "👍 إضافة تفاعل",
      fields: [
        { name: "العضو", value: `${user.tag ?? user.id}`, inline: true },
        { name: "الإيموجي", value: reaction.emoji.name ?? reaction.emoji.id ?? "?", inline: true },
        { name: "القناة", value: `<#${reaction.message.channelId}>`, inline: true },
      ],
      color: Colors.Green,
      timestamp: true,
    });
    await sendLog(guildId, "reaction", embed);
  } catch (err) {
    logger.error({ err }, "MessageReactionAdd log error");
  }
});

client.on(Events.MessageReactionRemove, async (reaction, user) => {
  try {
    if (user.bot) return;
    if (!reaction.message.guild) return;
    const guildId = reaction.message.guild.id;

    const embed = createEmbed(guildId, {
      title: "👎 إزالة تفاعل",
      fields: [
        { name: "العضو", value: `${user.tag ?? user.id}`, inline: true },
        { name: "الإيموجي", value: reaction.emoji.name ?? reaction.emoji.id ?? "?", inline: true },
        { name: "القناة", value: `<#${reaction.message.channelId}>`, inline: true },
      ],
      color: Colors.Red,
      timestamp: true,
    });
    await sendLog(guildId, "reaction", embed);
  } catch (err) {
    logger.error({ err }, "MessageReactionRemove log error");
  }
});
