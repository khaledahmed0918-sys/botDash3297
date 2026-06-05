import { Colors } from "discord.js";
import { commands } from "../../client.js";
import { getMember, fetchRepliedMessage } from "../../utils/helpers.js";
import { replyError, replyCustom } from "../../utils/reply.js";
import { getGuildModLog, getUserData } from "../../data.js";

function formatSA(date: Date | string | null | undefined): string {
  if (!date) return "N/A";
  return new Date(date).toLocaleString("en-US", {
    timeZone: "Asia/Riyadh",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function daysAgo(date: Date | null | undefined): string {
  if (!date) return "N/A";
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

const BADGE_MAP: Record<string, string> = {
  Staff:                    "👨‍💼 Discord Staff",
  Partner:                  "🤝 Partnered",
  Hypesquad:                "🏆 HypeSquad Events",
  BugHunterLevel1:          "🐛 Bug Hunter",
  BugHunterLevel2:          "🔥 Bug Hunter Gold",
  HypeSquadOnlineHouse1:    "🏠 HypeSquad Bravery",
  HypeSquadOnlineHouse2:    "💎 HypeSquad Brilliance",
  HypeSquadOnlineHouse3:    "⚖️ HypeSquad Balance",
  PremiumEarlySupporter:    "🌟 Early Supporter",
  VerifiedDeveloper:        "🔧 Verified Developer",
  CertifiedModerator:       "🛡️ Certified Moderator",
  ActiveDeveloper:          "⚒️ Active Developer",
};

commands.set("profile", async (message, args) => {
  const guildId = message.guild.id;

  let target = message.mentions.members?.first();
  if (!target) {
    const replied = await fetchRepliedMessage(message);
    if (replied) target = await getMember(message.guild, replied.author.id);
  }
  if (!target && args[0]) target = await getMember(message.guild, args[0]);
  if (!target) target = message.member!;

  if (!target) return replyError(message, "Member not found.");

  const user = target.user;
  const modLog = getGuildModLog(guildId);
  const userData = getUserData(target.id);

  // ── Moderation counts ────────────────────────────────────────────────────
  const warnCount    = modLog.warnings.filter(w => w.userId === target!.id).length;
  const kickCount    = modLog.kicks.filter(k => k.userId === target!.id).length;
  const timeoutCount = modLog.timeouts.filter(t => t.userId === target!.id).length;
  const muteCount    = modLog.mutes.filter(m => m.userId === target!.id).length;
  const banRecord    = modLog.bans.find(b => b.userId === target!.id);
  const lastWarn     = [...modLog.warnings].filter(w => w.userId === target!.id).pop();
  const lastAction   = [...(userData.modHistory ?? [])]
    .filter(e => e.guildId === guildId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

  // ── Roles ────────────────────────────────────────────────────────────────
  const roles = target.roles.cache
    .filter(r => r.id !== message.guild.id)
    .sort((a, b) => b.position - a.position);
  const highestRole  = roles.first();
  const roleList     = roles.map(r => `<@&${r.id}>`).slice(0, 10).join(" ") || "None";
  const embedColor   = highestRole?.color || Colors.Blurple;

  // ── Badges ───────────────────────────────────────────────────────────────
  const flags   = user.flags?.toArray() ?? [];
  const badges  = flags.map(f => BADGE_MAP[f]).filter(Boolean);
  if (user.bot) badges.unshift("🤖 Bot Account");
  if (target.premiumSince) badges.push("✨ Server Booster");

  // ── Status checks ────────────────────────────────────────────────────────
  const isImprisoned = userData.prisonGuildId === guildId;
  const isMuted      = !!userData.muteUntil && new Date(userData.muteUntil) > new Date() && userData.muteGuildId === guildId;

  // ── Account / join age ───────────────────────────────────────────────────
  const accountCreated = user.createdAt;
  const joinedAt       = target.joinedAt;
  const joinedDays     = joinedAt ? Math.floor((Date.now() - joinedAt.getTime()) / 86_400_000) : null;
  const accountDays    = Math.floor((Date.now() - accountCreated.getTime()) / 86_400_000);

  await replyCustom(message, {
    title: `👤 ${user.username}${target.nickname ? ` — "${target.nickname}"` : ""}`,
    thumbnail: user.displayAvatarURL({ size: 256 }),
    color: embedColor,
    timestamp: true,
    footer: `Requested by ${message.author.username}`,
    fields: [
      // ── Identity ─────────────────────────────────────────────────────────
      {
        name: "🆔 User ID",
        value: `\`${user.id}\``,
        inline: true,
      },
      {
        name: "🏷️ Username",
        value: `${user.tag}`,
        inline: true,
      },
      {
        name: "🎭 Nickname",
        value: target.nickname ?? "None",
        inline: true,
      },

      // ── Dates ─────────────────────────────────────────────────────────────
      {
        name: "📅 Account Created",
        value: `${formatSA(accountCreated)}\n*(${accountDays} days ago)*`,
        inline: true,
      },
      {
        name: "📥 Joined Server",
        value: joinedAt
          ? `${formatSA(joinedAt)}\n*(${daysAgo(joinedAt)})*`
          : "Unknown",
        inline: true,
      },
      {
        name: "🏅 Member Duration",
        value: joinedDays !== null
          ? joinedDays >= 365
            ? `${Math.floor(joinedDays / 365)}y ${Math.floor((joinedDays % 365) / 30)}mo`
            : joinedDays >= 30
              ? `${Math.floor(joinedDays / 30)} months`
              : `${joinedDays} days`
          : "Unknown",
        inline: true,
      },

      // ── Roles ─────────────────────────────────────────────────────────────
      {
        name: "🔝 Highest Role",
        value: highestRole ? `<@&${highestRole.id}>` : "None",
        inline: true,
      },
      {
        name: "📊 Total Roles",
        value: `${roles.size}`,
        inline: true,
      },
      {
        name: "✨ Boosting Since",
        value: target.premiumSince ? formatSA(target.premiumSince) : "Not Boosting",
        inline: true,
      },

      // ── Badges ────────────────────────────────────────────────────────────
      ...(badges.length > 0 ? [{
        name: "🏆 Badges",
        value: badges.join(" · "),
        inline: false,
      }] : []),

      // ── Role list ─────────────────────────────────────────────────────────
      {
        name: `🎭 Roles (${Math.min(roles.size, 10)}${roles.size > 10 ? `/${roles.size}` : ""})`,
        value: roleList,
        inline: false,
      },

      // ── Moderation Record ─────────────────────────────────────────────────
      {
        name: "⚠️ Warnings",
        value: `${warnCount}`,
        inline: true,
      },
      {
        name: "👢 Kicks",
        value: `${kickCount}`,
        inline: true,
      },
      {
        name: "⏱️ Timeouts",
        value: `${timeoutCount}`,
        inline: true,
      },
      {
        name: "🔇 Mutes",
        value: `${muteCount}`,
        inline: true,
      },
      {
        name: "🔨 Banned Before",
        value: banRecord ? `Yes *(${formatSA(banRecord.timestamp)})*` : "No",
        inline: true,
      },
      {
        name: "📋 Total Actions",
        value: `${warnCount + kickCount + timeoutCount + muteCount + (banRecord ? 1 : 0)}`,
        inline: true,
      },

      // ── Current Status ─────────────────────────────────────────────────────
      {
        name: "🔒 Imprisoned",
        value: isImprisoned ? `Yes *(${userData.prisonReason ?? "No reason"})*` : "No",
        inline: true,
      },
      {
        name: "🔕 Muted",
        value: isMuted ? `Yes *(until ${formatSA(userData.muteUntil)})*` : "No",
        inline: true,
      },
      {
        name: "🤖 Bot Account",
        value: user.bot ? "Yes" : "No",
        inline: true,
      },

      // ── Last Action ────────────────────────────────────────────────────────
      ...(lastAction ? [{
        name: "🕐 Last Moderation Action",
        value: `**${lastAction.type.toUpperCase()}** · ${lastAction.reason ?? "No reason"}\n*${formatSA(lastAction.timestamp)}*`,
        inline: false,
      }] : []),

      // ── Last Warning ──────────────────────────────────────────────────────
      ...(lastWarn ? [{
        name: "🚨 Last Warning",
        value: `${lastWarn.reason}\n*by ${lastWarn.moderatorName} — ${formatSA(lastWarn.timestamp)}*`,
        inline: false,
      }] : []),
    ],
  });
});
