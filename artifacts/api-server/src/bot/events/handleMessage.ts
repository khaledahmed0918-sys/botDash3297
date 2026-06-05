import { Message, PermissionFlagsBits } from "discord.js";
import { commands } from "../client.js";
import { getGuildData, incrementCommand } from "../data.js";
import { logger } from "../../lib/logger.js";
import { handleAutoLine, handleAutoReaction, handleImageSys, handleAntispam, handleAntilink, handleAntigif, handleWord } from "./protection.js";

export async function handleMessage(message: Message<true>): Promise<void> {
  const guildData = getGuildData(message.guild.id);

  if (guildData.autoReactChannels?.includes(message.channel.id)) {
    handleAutoReaction(message, guildData).catch(() => null);
  }

  if (guildData.autoLines?.[message.channel.id]) {
    handleAutoLine(message, guildData).catch(() => null);
  }

  if (guildData.imageOnlyChannels?.includes(message.channel.id)) {
    handleImageSys(message).catch(() => null);
  }

  if (guildData.toggleProtection) {
    const member = message.guild.members.cache.get(message.author.id);
    const isExempt = member && (
      guildData.protectionExempt?.includes(message.author.id) ||
      member.permissions.has(PermissionFlagsBits.Administrator) ||
      message.guild.ownerId === message.author.id
    );

    if (!isExempt) {
      if (guildData.antispam && await handleAntispam(message, guildData)) return;
      if (guildData.antilink && await handleAntilink(message, guildData)) return;
      if (guildData.antigif && await handleAntigif(message, guildData)) return;
      if (guildData.bannedWords?.length && await handleWord(message, guildData)) return;
    }
  }

  const prefix = guildData.prefix ?? "";
  const shortcuts = guildData.shortcuts ?? {};

  let usedPrefix = false;
  let commandName = "";
  let args: string[] = [];

  const content = message.content.trim();

  if (prefix && content.startsWith(prefix)) {
    const withoutPrefix = content.slice(prefix.length).trim();
    const parts = withoutPrefix.split(/\s+/);
    commandName = parts[0]!.toLowerCase();
    args = parts.slice(1);
    usedPrefix = true;
  } else {
    const parts = content.split(/\s+/);
    const candidate = parts[0]!.toLowerCase();
    const stripped = prefix
      ? candidate.replace(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`), "")
      : candidate;
    for (const [cmd, cuts] of Object.entries(shortcuts)) {
      if (cmd.startsWith("_")) continue;
      const aliases: string[] = Array.isArray(cuts)
        ? (cuts as string[])
        : typeof cuts === "string"
        ? cuts.split(/\s+/).filter(Boolean)
        : [];
      if (aliases.includes(stripped) || aliases.includes(candidate)) {
        commandName = cmd;
        args = parts.slice(1);
        usedPrefix = true;
        break;
      }
    }
    if (!usedPrefix && !prefix) {
      const parts2 = content.split(/\s+/);
      commandName = parts2[0]!.toLowerCase();
      args = parts2.slice(1);
      usedPrefix = true;
    }
  }

  if (!usedPrefix || !commandName) return;

  if (guildData.commandChannelId && message.channel.id !== guildData.commandChannelId) {
    const member = message.guild.members.cache.get(message.author.id);
    if (member && !member.permissions.has(PermissionFlagsBits.Administrator)) {
      message.delete().catch(() => null);
      return;
    }
  }

  const handler = commands.get(commandName);
  if (!handler) return;

  const member = await message.guild.members.fetch(message.author.id).catch(() => null);
  if (!member) return;

  const isOwner = message.guild.ownerId === message.author.id;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);

  const isDisabled = guildData.shortcuts?.[`_disabled_${commandName}`] === true;
  if (isDisabled && !isOwner && !isAdmin) return;

  if (!isOwner && !isAdmin) {
    const allowedUsers = (guildData.shortcuts?.[`_allow_users_${commandName}`] ?? []) as string[];
    const allowedRoles = (guildData.shortcuts?.[`_allow_roles_${commandName}`] ?? []) as string[];
    const hasUserAllow = allowedUsers.includes(message.author.id);
    const hasRoleAllow = member.roles.cache.some(r => allowedRoles.includes(r.id));
    if (!hasUserAllow && !hasRoleAllow && allowedUsers.length + allowedRoles.length > 0) return;
  }

  try {
    incrementCommand();
    await handler(message, args);
  } catch (err) {
    logger.error({ err, command: commandName }, "Command error");
    message.reply("حدث خطأ أثناء تنفيذ الأمر.").catch(() => null);
  }
}
