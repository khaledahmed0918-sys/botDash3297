import { PermissionFlagsBits, ChannelType } from "discord.js";
import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { getChannel } from "../../utils/helpers.js";
import { createEmbed } from "../../utils/embed.js";
import { replyError, replyCustom, sendSuccess, editSuccess, editError } from "../../utils/reply.js";

const LOG_CHANNELS = [
  { key: "channel", name: "channel" }, { key: "emoji", name: "emoji" },
  { key: "nicknames", name: "nicknames" }, { key: "mutes", name: "mutes" },
  { key: "messages", name: "messages" }, { key: "roles", name: "roles" },
  { key: "voice", name: "voice" }, { key: "ban", name: "ban" },
  { key: "invite", name: "invite" }, { key: "kick", name: "kick" },
  { key: "bots", name: "bots" }, { key: "reaction", name: "reaction" },
  { key: "disconnect", name: "disconnect" }, { key: "tickets", name: "tickets" },
  { key: "time-out", name: "time-out" }, { key: "guild", name: "guild" },
  { key: "pin", name: "pin" }, { key: "warn-log", name: "warn-log" },
  { key: "games", name: "games" }, { key: "jail-log", name: "jail-log" },
  { key: "black-list-log", name: "black-list-log" }, { key: "deleted-pic", name: "deleted-pic" },
  { key: "log-music", name: "log-music" }, { key: "clear", name: "clear" },
];

commands.set("log", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }

  const subCmd = args[0]?.toLowerCase();

  if (subCmd === "create") {
    const loadingMsg = await replyCustom(message, { title: "⏳ جاري الإنشاء...", description: "يتم إنشاء جميع قنوات السجلات، يرجى الانتظار.", color: 0xffff00 });
    try {
      const category = await message.guild.channels.create({
        name: "📋 | سجلات",
        type: ChannelType.GuildCategory,
        permissionOverwrites: [{ id: message.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] }],
      });
      const logChannelIds: Record<string, string> = {};
      for (const lc of LOG_CHANNELS) {
        const ch = await message.guild.channels.create({
          name: lc.name, type: ChannelType.GuildText, parent: category.id,
          permissionOverwrites: [{ id: message.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] }],
        });
        logChannelIds[lc.key] = ch.id;
      }
      updateGuildData(guildId, { logChannels: logChannelIds });
      await editSuccess(loadingMsg, guildId, `تم إنشاء الكاتيجوري **📋 | سجلات** وجميع القنوات (${LOG_CHANNELS.length} قناة) بنجاح.`);
    } catch {
      await editError(loadingMsg, guildId, "حدث خطأ أثناء إنشاء القنوات. تأكد أن للبوت صلاحية إدارة القنوات.");
    }
    return;
  }

  if (subCmd === "list") {
    const gd = getGuildData(guildId);
    const lc = gd.logChannels ?? {};
    const lines = LOG_CHANNELS.map(c => `**${c.name}**: ${lc[c.key] ? `<#${lc[c.key]}>` : "غير محدد"}`).join("\n");
    return replyCustom(message, { title: "📋 قنوات السجلات", description: lines || "لا توجد قنوات محددة." });
  }

  const keyArg = args[0]?.toLowerCase();
  const validKey = LOG_CHANNELS.find(c => c.key === keyArg);
  if (!validKey) {
    const keys = LOG_CHANNELS.map(c => `\`${c.key}\``).join(", ");
    return replyCustom(message, {
      title: "📋 أمر log",
      description: `**الاستخدام:**\n\`log create\` — إنشاء جميع قنوات السجلات\n\`log list\` — عرض القنوات الحالية\n\`log <المفتاح> #القناة\` — تعيين قناة لسجل معين\n\n**المفاتيح المتاحة:**\n${keys}`,
    });
  }

  const channel = message.mentions.channels.first() ?? (args[1] ? await getChannel(message.guild, args[1]) : null);
  if (!channel) return replyError(message, "حدد القناة بعد المفتاح.");

  const gd = getGuildData(guildId);
  const logChannels = { ...(gd.logChannels ?? {}), [validKey.key]: channel.id };
  updateGuildData(guildId, { logChannels });
  await sendSuccess(message, `تم تعيين <#${channel.id}> كقناة سجل **${validKey.name}**.`);
});
