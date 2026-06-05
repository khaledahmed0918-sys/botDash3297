import {
  AuditLogEvent, AttachmentBuilder, Colors,
  StringSelectMenuBuilder, ActionRowBuilder, Client as DjsClient,
  ButtonBuilder, ButtonStyle, EmbedBuilder,
  PermissionFlagsBits, ChannelType,
  TextChannel, GuildMember, Message,
} from "discord.js";
import { client, inviteCache } from "../client.js";
import { getGuildData, updateGuildData, getInviteData, saveInviteData, getUserData, saveUserData } from "../data.js";
import { createEmbed, infoEmbed } from "../utils/embed.js";
import { generateWelcomeImage } from "../utils/welcomeImage.js";
import { logger } from "../../lib/logger.js";

// ─── Welcome system + invite tracking on join ─────────────────────────────────
client.on("guildMemberAdd", async (member) => {
  if (member.user.bot) return;
  try {
  const guildData = getGuildData(member.guild.id);

  // Auto roles
  if (guildData.autoRoles?.length) {
    for (const roleId of guildData.autoRoles) {
      const role = member.guild.roles.cache.get(roleId);
      if (role) await member.roles.add(role).catch(() => null);
    }
  }

  // ── Invite tracking: resolve FIRST so variables are available for welcome msg ──
  let inviterId: string | null = null;
  let inviterUsername = "غير معروف";
  let inviterMention = "غير معروف";
  let inviterInviteCount = 0;

  try {
    const currentInvites = await member.guild.invites.fetch();
    const cached = inviteCache.get(member.guild.id) ?? new Map<string, number>();

    for (const [code, invite] of currentInvites) {
      const cachedUses = cached.get(code) ?? 0;
      if ((invite.uses ?? 0) > cachedUses) {
        inviterId = invite.inviter?.id ?? null;
        if (invite.inviter) {
          inviterUsername = invite.inviter.username;
          inviterMention = `<@${invite.inviter.id}>`;
        }
        cached.set(code, invite.uses ?? 0);
        break;
      }
    }
    for (const [code, invite] of currentInvites) {
      if (!cached.has(code)) cached.set(code, invite.uses ?? 0);
    }
    inviteCache.set(member.guild.id, cached);

    if (inviterId) {
      const invData = getInviteData(member.guild.id);
      if (!invData.invites[inviterId]) invData.invites[inviterId] = {};
      invData.invites[inviterId]!.count = (invData.invites[inviterId]!.count ?? 0) + 1;
      inviterInviteCount = invData.invites[inviterId]!.count ?? 0;
      if (!invData.invites[inviterId]!.joined) invData.invites[inviterId]!.joined = [];
      invData.invites[inviterId]!.joined!.push(member.id);
      saveInviteData(member.guild.id, invData);

      const userData = getUserData(member.id);
      userData.invitedBy = inviterId;
      saveUserData(member.id, userData);
    }
  } catch { /* Bot may lack MANAGE_GUILD in this guild */ }

  // ── Welcome message + optional image ──
  if (guildData.welcomeEnabled && guildData.welcomeChannelId) {
    const channel = member.guild.channels.cache.get(guildData.welcomeChannelId);
    if (channel?.isTextBased()) {
      const msgText = (guildData.welcomeMessage ?? `مرحباً بك **${member.user.username}** في **${member.guild.name}**! 🎉`)
        .replace(/{user}/g, `<@${member.id}>`)
        .replace(/{username}/g, member.user.username)
        .replace(/{server}/g, member.guild.name)
        .replace(/{count}/g, String(member.guild.memberCount))
        .replace(/{membercount}/g, String(member.guild.memberCount))
        .replace(/{invitername}/g, inviterMention)
        .replace(/{invitename}/g, inviterUsername)
        .replace(/{invites}/g, String(inviterInviteCount));

      if (guildData.welcomeImageEnabled && guildData.welcomeImageUrl) {
        try {
          const avatarUrl = member.user.displayAvatarURL({ extension: "png", size: 256 });
          const coords = {
            avatarX: 150, avatarY: 150, avatarSize: 120,
            nameX: 460, nameY: 140, nameSize: 36, nameColor: "#ffffff",
            ...(guildData.welcomeImageCoords ?? {}),
          };
          const imgBuffer = await generateWelcomeImage(
            guildData.welcomeImageUrl,
            avatarUrl,
            member.user.username,
            coords,
          );
          const attachment = new AttachmentBuilder(imgBuffer, { name: "welcome.png" });
          if (guildData.mergeImageWithMessage) {
            await channel.send({ content: msgText || undefined, files: [attachment] }).catch(() => null);
          } else {
            await channel.send(msgText).catch(() => null);
            await channel.send({ files: [attachment] }).catch(() => null);
          }
        } catch (err) {
          logger.error({ err }, "Welcome image generation failed, falling back to text");
          await channel.send(msgText).catch(() => null);
        }
      } else {
        await channel.send(msgText).catch(() => null);
      }
    }
  }

  // ── Log to invite channel ──
  if (inviterId) {
    const invLogId = guildData.logChannels?.["invite"];
    if (invLogId) {
      const invLogCh = member.guild.channels.cache.get(invLogId);
      if (invLogCh?.isTextBased()) {
        await invLogCh.send({ embeds: [createEmbed(member.guild.id, {
          title: "📨 عضو جديد عبر دعوة",
          fields: [
            { name: "العضو", value: `${member.user.tag} (${member.id})`, inline: true },
            { name: "المدعوّ بواسطة", value: `${inviterUsername} (${inviterId})`, inline: true },
            { name: "الأعضاء الآن", value: `${member.guild.memberCount}`, inline: true },
          ],
          thumbnail: member.user.displayAvatarURL({ size: 128 }),
          color: Colors.Green,
          timestamp: true,
        })] }).catch(() => null);
      }
    }
  }
  } catch (err) {
    logger.error({ err }, "guildMemberAdd error");
  }
});

// ─── Anti-bot: kick bots and punish the adder ─────────────────────────────────
client.on("guildMemberAdd", async (member) => {
  if (!member.user.bot) return;
  const guildData = getGuildData(member.guild.id);
  if (!guildData.antibot) return;

  try {
    await member.kick("Anti-bot protection");
    const audit = await member.guild.fetchAuditLogs({ type: AuditLogEvent.BotAdd, limit: 1 });
    const entry = audit.entries.first();
    if (entry?.executor && entry.executor.id !== member.client.user?.id) {
      const adder = await member.guild.members.fetch(entry.executor.id).catch(() => null);
      if (adder && adder.roles.highest.position < (member.guild.members.me?.roles.highest.position ?? 0)) {
        const rolesToRemove = adder.roles.cache.filter(r => r.id !== member.guild.id);
        await adder.roles.remove(rolesToRemove, "Anti-bot: added a bot").catch(() => null);
      }
    }

    const logChannelId = guildData.logChannels?.["bots"];
    if (logChannelId) {
      const logCh = member.guild.channels.cache.get(logChannelId);
      if (logCh?.isTextBased()) {
        await logCh.send({ embeds: [createEmbed(member.guild.id, {
          title: "🤖 بوت تم طرده (Anti-Bot)",
          fields: [{ name: "البوت", value: `${member.user.tag} (${member.id})`, inline: true }],
          color: Colors.Red,
          timestamp: true,
        })] }).catch(() => null);
      }
    }
  } catch (err) {
    logger.error({ err }, "Anti-bot error");
  }
});

// ─── Member Remove: invite leave tracking + log ───────────────────────────────
client.on("guildMemberRemove", async (member) => {
  const guildId = member.guild.id;
  const guildData = getGuildData(guildId);

  try {
    const userData = getUserData(member.id);
    if (userData.invitedBy) {
      const invData = getInviteData(guildId);
      const invEntry = invData.invites[userData.invitedBy];
      if (invEntry?.joined) {
        invEntry.joined = invEntry.joined.filter(id => id !== member.id);
        saveInviteData(guildId, invData);
      }
    }
  } catch { /* ignore */ }

  const logChannelId = guildData.logChannels?.["invite"];
  if (logChannelId) {
    const logCh = member.guild.channels.cache.get(logChannelId);
    if (logCh?.isTextBased()) {
      await logCh.send({ embeds: [createEmbed(guildId, {
        title: "📤 عضو غادر السيرفر",
        fields: [
          { name: "العضو", value: `${member.user.tag} (${member.id})`, inline: true },
          { name: "الأعضاء الآن", value: `${member.guild.memberCount}`, inline: true },
        ],
        thumbnail: member.user.displayAvatarURL({ size: 128 }),
        color: Colors.Red,
        timestamp: true,
      })] }).catch(() => null);
    }
  }
});

// ─── Anti-server avatar/name change ───────────────────────────────────────────
client.on("guildUpdate", async (oldGuild, newGuild) => {
  const guildData = getGuildData(newGuild.id);

  if (guildData.antiservera && oldGuild.iconURL() !== newGuild.iconURL()) {
    try {
      await newGuild.setIcon(oldGuild.icon, "Anti-serverAvatar: reverting icon change");
      const audit = await newGuild.fetchAuditLogs({ type: AuditLogEvent.GuildUpdate, limit: 1 });
      const entry = audit.entries.first();
      if (entry?.executor) {
        const changer = await newGuild.members.fetch(entry.executor.id).catch(() => null);
        if (changer && changer.id !== newGuild.ownerId) {
          const roles = changer.roles.cache.filter(r => r.id !== newGuild.id);
          await changer.roles.remove(roles, "Anti-serverAvatar").catch(() => null);
        }
      }
    } catch (err) {
      logger.error({ err }, "Anti-serverAvatar error");
    }
  }

  if (guildData.antiservern && oldGuild.name !== newGuild.name) {
    try {
      await newGuild.setName(oldGuild.name, "Anti-serverName: reverting name change");
      const audit = await newGuild.fetchAuditLogs({ type: AuditLogEvent.GuildUpdate, limit: 1 });
      const entry = audit.entries.first();
      if (entry?.executor) {
        const changer = await newGuild.members.fetch(entry.executor.id).catch(() => null);
        if (changer && changer.id !== newGuild.ownerId) {
          const roles = changer.roles.cache.filter(r => r.id !== newGuild.id);
          await changer.roles.remove(roles, "Anti-serverName").catch(() => null);
        }
      }
    } catch (err) {
      logger.error({ err }, "Anti-serverName error");
    }
  }

  const logChannelId = guildData.logChannels?.["guild"];
  if (logChannelId && (oldGuild.name !== newGuild.name || oldGuild.iconURL() !== newGuild.iconURL())) {
    const logCh = newGuild.channels.cache.get(logChannelId);
    if (logCh?.isTextBased()) {
      const fields: Array<{ name: string; value: string; inline?: boolean }> = [];
      if (oldGuild.name !== newGuild.name) {
        fields.push({ name: "الاسم قبل", value: oldGuild.name, inline: true });
        fields.push({ name: "الاسم بعد", value: newGuild.name, inline: true });
      }
      if (oldGuild.iconURL() !== newGuild.iconURL()) {
        fields.push({ name: "الأفتار", value: "تم تغيير أفتار السيرفر", inline: false });
      }
      await logCh.send({ embeds: [createEmbed(newGuild.id, {
        title: "⚙️ تحديث إعدادات السيرفر",
        fields,
        color: Colors.Orange,
        timestamp: true,
      })] }).catch(() => null);
    }
  }
});

// ─── Invite cache: keep it fresh ──────────────────────────────────────────────
client.on("inviteCreate", (invite) => {
  if (!invite.guild) return;
  const cache = inviteCache.get(invite.guild.id);
  if (cache) {
    cache.set(invite.code, invite.uses ?? 0);
  } else {
    inviteCache.set(invite.guild.id, new Map([[invite.code, invite.uses ?? 0]]));
  }
});

client.on("inviteDelete", (invite) => {
  if (!invite.guild) return;
  const cache = inviteCache.get(invite.guild.id);
  if (cache) cache.delete(invite.code);
});

// ─── React-to-get-role ────────────────────────────────────────────────────────
client.on("messageReactionAdd", async (reaction, user) => {
  try {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch().catch(() => null);
    if (reaction.message.partial) await reaction.message.fetch().catch(() => null);
    const message = reaction.message;
    if (!message.guild) return;

    const guildData = getGuildData(message.guild.id);
    const reactRoles = guildData.reactRoles;
    if (!reactRoles) return;

    const msgEntry = reactRoles[message.id ?? ""];
    if (!msgEntry) return;

    const emojiKey = reaction.emoji.id ?? reaction.emoji.name ?? "";
    const roleIds = msgEntry[emojiKey];
    if (!roleIds?.length) return;

    const member = await message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    for (const roleId of roleIds) {
      const role = message.guild.roles.cache.get(roleId);
      if (role) await member.roles.add(role).catch(() => null);
    }
  } catch (err) {
    logger.error({ err }, "messageReactionAdd error");
  }
});

client.on("messageReactionRemove", async (reaction, user) => {
  try {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch().catch(() => null);
    if (reaction.message.partial) await reaction.message.fetch().catch(() => null);
    const message = reaction.message;
    if (!message.guild) return;

    const guildData = getGuildData(message.guild.id);
    const reactRoles = guildData.reactRoles;
    if (!reactRoles) return;

    const msgEntry = reactRoles[message.id ?? ""];
    if (!msgEntry) return;

    const emojiKey = reaction.emoji.id ?? reaction.emoji.name ?? "";
    const roleIds = msgEntry[emojiKey];
    if (!roleIds?.length) return;

    const member = await message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    for (const roleId of roleIds) {
      const role = message.guild.roles.cache.get(roleId);
      if (role) await member.roles.remove(role).catch(() => null);
    }
  } catch (err) {
    logger.error({ err }, "messageReactionRemove error");
  }
});

// ─── Color channel — palette sender + auto-refresh loop ──────────────────────
const colorIntervals = new Map<string, NodeJS.Timeout>();
const colorInteractionClients = new WeakSet<DjsClient>();

/** Build and send the color palette message (image + Select Menu) */
export async function sendColorPalette(
  guildId: string, channelId: string, botClient: DjsClient,
): Promise<void> {
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) return;
  const channel = guild.channels.cache.get(channelId);
  if (!channel?.isTextBased()) return;

  const gd = getGuildData(guildId);
  const colors = gd.colors ?? [];

  const payload: Parameters<typeof channel.send>[0] = {};

  if (gd.colorImage) payload.files = [gd.colorImage];

  if (colors.length > 0) {
    const options = colors.slice(0, 25).map((c, i) => {
      const num = i + 1;
      const rawLabel = `${num}. ${c.name}`;
      const label = rawLabel.length > 100 ? rawLabel.slice(0, 100) : rawLabel;
      return {
        label,
        value: c.roleId,
        description: `اللون رقم ${num}`,
        emoji: { name: "🎨" },
      };
    });
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`color_select:${guildId}`)
      .setPlaceholder("🎨 اختر لونك...")
      .addOptions(options);
    payload.components = [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)];
  }

  if (payload.files || payload.components) {
    await channel.send(payload).catch(() => null);
  }
}

/** Register the Select-Menu interaction handler on a client (once per client) */
function ensureColorInteractionHandler(botClient: DjsClient): void {
  if (colorInteractionClients.has(botClient)) return;
  colorInteractionClients.add(botClient);

  botClient.on("interactionCreate", async (interaction) => {
    if (!interaction.isStringSelectMenu()) return;
    if (!interaction.customId.startsWith("color_select:")) return;
    if (!interaction.guild) return;

    const guildId = interaction.customId.split(":")[1]!;
    const gd = getGuildData(guildId);
    const colors = gd.colors ?? [];
    const selectedRoleId = interaction.values[0];
    if (!selectedRoleId) return;

    try {
      const guild = interaction.guild;
      const colorEntry = colors.find(c => c.roleId === selectedRoleId);
      const role = guild.roles.cache.get(selectedRoleId)
        ?? (colorEntry ? guild.roles.cache.find(r => r.name.toLowerCase() === colorEntry.name.toLowerCase()) : undefined);
      if (!role) {
        await interaction.reply({ content: "❌ الرتبة غير موجودة.", ephemeral: true });
        return;
      }
      const member = await guild.members.fetch(interaction.user.id).catch(() => null);
      if (!member) return;
      const colorRoleIds = new Set(colors.map(c => c.roleId));
      const toRemove = member.roles.cache.filter(r => colorRoleIds.has(r.id));
      for (const [, r] of toRemove) await member.roles.remove(r).catch(() => null);
      await member.roles.add(role).catch(() => null);
      await interaction.reply({ content: `✅ تم تغيير لونك إلى **${colorEntry?.name ?? role.name}** 🎨`, ephemeral: true });
    } catch (err) {
      logger.error({ err }, "Color select interaction error");
      await interaction.reply({ content: "❌ حدث خطأ.", ephemeral: true }).catch(() => null);
    }
  });
}

/** Start (or restart) the 10-second color-channel loop for a guild */
export function setupColorChannel(
  guildId: string, channelId: string, botClient: DjsClient = client,
): void {
  // Teardown any existing loop for this guild (channel may have changed)
  teardownColorChannel(guildId);

  ensureColorInteractionHandler(botClient);

  // Send initial palette immediately
  sendColorPalette(guildId, channelId, botClient).catch(() => null);

  const key = `${guildId}:${channelId}`;
  const interval = setInterval(async () => {
    const guild = botClient.guilds.cache.get(guildId);
    if (!guild) return;
    const channel = guild.channels.cache.get(channelId);
    if (!channel?.isTextBased()) return;
    try {
      const textCh = channel as import("discord.js").GuildTextBasedChannel & { messages: import("discord.js").TextChannel["messages"]; bulkDelete?: import("discord.js").TextChannel["bulkDelete"] };
      const msgs = await textCh.messages.fetch({ limit: 100 });
      if (msgs.size > 0) {
        if ("bulkDelete" in textCh) {
          await textCh.bulkDelete(msgs, true).catch(() => null);
        } else {
          for (const msg of msgs.values()) await msg.delete().catch(() => null);
        }
      }
      await sendColorPalette(guildId, channelId, botClient);
    } catch { /* ignore */ }
  }, 10_000);

  colorIntervals.set(key, interval);
}

/** Stop the color-channel loop. Pass channelId to stop a specific key, omit to stop all for guild */
export function teardownColorChannel(guildId: string, channelId?: string): void {
  if (channelId) {
    const key = `${guildId}:${channelId}`;
    const t = colorIntervals.get(key);
    if (t) { clearInterval(t); colorIntervals.delete(key); }
  } else {
    for (const [key, t] of colorIntervals.entries()) {
      if (key.startsWith(`${guildId}:`)) { clearInterval(t); colorIntervals.delete(key); }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── TICKET SYSTEM ────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

const BTN_STYLE_MAP: Record<string, ButtonStyle> = {
  Primary: ButtonStyle.Primary,
  Secondary: ButtonStyle.Secondary,
  Success: ButtonStyle.Success,
  Danger: ButtonStyle.Danger,
};

const PERM_FLAGS: Record<string, bigint> = {
  ViewChannel: PermissionFlagsBits.ViewChannel,
  SendMessages: PermissionFlagsBits.SendMessages,
  ReadMessageHistory: PermissionFlagsBits.ReadMessageHistory,
  AttachFiles: PermissionFlagsBits.AttachFiles,
  AddReactions: PermissionFlagsBits.AddReactions,
  UseExternalEmojis: PermissionFlagsBits.UseExternalEmojis,
  EmbedLinks: PermissionFlagsBits.EmbedLinks,
  ManageMessages: PermissionFlagsBits.ManageMessages,
};

function resolvePerms(names: string[] | undefined, defaults: bigint[]): bigint[] {
  if (!names || !names.length) return defaults;
  return names.map(n => PERM_FLAGS[n]).filter(Boolean) as bigint[];
}

function formatChannelName(
  format: string | undefined,
  member: GuildMember,
  category: { name: string },
): string {
  const safe = (s: string) =>
    s.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "").replace(/-+/g, "-").slice(0, 30);
  if (!format) {
    const catSafe = safe(category.name.slice(0, 12));
    return `ticket-${catSafe}-${Math.random().toString(36).slice(2, 6)}`;
  }
  const expanded = format
    .replace(/\{username\}/gi, member.user.username)
    .replace(/\{displayName\}/gi, member.displayName)
    .replace(/\{tag\}/gi, member.user.username)
    .replace(/\{id\}/gi, member.id)
    .replace(/\{category\}/gi, category.name);
  return safe(expanded) || `ticket-${Math.random().toString(36).slice(2, 6)}`;
}

type TicketSettings = NonNullable<ReturnType<typeof getGuildData>["ticketSettings"]>;

function getAllStaffRoleIds(ts: TicketSettings): string[] {
  const ids = new Set<string>();
  if (ts.staffRoleId) ids.add(ts.staffRoleId);
  for (const cat of ts.categories ?? []) {
    for (const id of cat.staffRoleIds ?? []) ids.add(id);
  }
  return [...ids];
}

/** Generate a Discord-styled HTML transcript from a list of messages */
function generateTranscript(msgs: Message[], channelName: string, guildName: string): Buffer {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fmtTs = (d: Date) =>
    d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
  const intToHex = (n: number) => n ? `#${n.toString(16).padStart(6, "0")}` : "#c9cdfb";

  const rows = msgs.map(msg => {
    const avatarUrl = msg.author.displayAvatarURL({ size: 64, extension: "png" });
    const member = msg.member as GuildMember | null;
    const roleColor = intToHex(member?.roles.highest.color ?? 0);
    const displayName = esc(member?.displayName ?? msg.author.username);
    const ts = fmtTs(msg.createdAt);

    let content = "";
    if (msg.content) {
      let c = esc(msg.content);
      c = c.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
      c = c.replace(/`(.+?)`/g, `<code>$1</code>`).replace(/\n/g, "<br>");
      content = `<div class="msg-text">${c}</div>`;
    }

    const embeds = msg.embeds.map(e => {
      const bc = e.color ? intToHex(e.color) : "#5865f2";
      const title = e.title ? `<div class="e-title">${esc(e.title)}</div>` : "";
      const desc = e.description ? `<div class="e-desc">${esc(e.description).replace(/\n/g, "<br>")}</div>` : "";
      const fields = (e.fields ?? []).map(f =>
        `<div class="e-field${f.inline ? " inline" : ""}"><div class="e-fn">${esc(f.name)}</div><div class="e-fv">${esc(f.value).replace(/\n/g, "<br>")}</div></div>`
      ).join("");
      const img = e.image ? `<img class="e-img" src="${esc(e.image.url)}" alt="" loading="lazy">` : "";
      const thumb = e.thumbnail ? `<img class="e-thumb" src="${esc(e.thumbnail.url)}" alt="" loading="lazy">` : "";
      return `<div class="embed" style="border-left-color:${bc}">${title}${desc}${fields}${img}${thumb}</div>`;
    }).join("");

    const atts = [...msg.attachments.values()].map(a => {
      if (a.contentType?.startsWith("image/"))
        return `<div class="att"><img src="${esc(a.url)}" alt="${esc(a.name)}" loading="lazy"></div>`;
      return `<div class="att file">📎 <a href="${esc(a.url)}" target="_blank">${esc(a.name)}</a></div>`;
    }).join("");

    const stickers = [...(msg.stickers?.values() ?? [])].map(s =>
      `<div class="sticker" title="${esc(s.name)}">🏷 ${esc(s.name)}</div>`
    ).join("");

    const reactions = msg.reactions.cache.size > 0
      ? `<div class="reactions">${[...msg.reactions.cache.values()].map(r => {
          const em = r.emoji.id
            ? `<img src="https://cdn.discordapp.com/emojis/${r.emoji.id}.png?size=16" class="re" alt="${esc(r.emoji.name ?? "")}">` 
            : `<span>${esc(r.emoji.name ?? "")}</span>`;
          return `<div class="reaction">${em}<span class="rc">${r.count}</span></div>`;
        }).join("")}</div>`
      : "";

    return `<div class="mg">
  <img class="av" src="${esc(avatarUrl)}" alt="${displayName}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 40 40%22><rect width=%2240%22 height=%2240%22 rx=%2220%22 fill=%22%235865f2%22/></svg>'">
  <div class="mb">
    <div class="mh"><span class="au" style="color:${roleColor}">${displayName}</span><span class="ts">${esc(ts)}</span></div>
    ${content}${embeds}${atts}${stickers}${reactions}
  </div>
</div>`;
  }).join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Transcript — #${esc(channelName)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#313338;color:#dbdee1;font-family:"Noto Sans","Segoe UI",Arial,sans-serif;font-size:15px;line-height:1.375}
a{color:#00b0f4;text-decoration:none}code{background:#1e1f22;padding:2px 6px;border-radius:4px;font-size:12px;font-family:monospace}
.hdr{background:#2b2d31;padding:20px 28px;border-bottom:2px solid rgba(255,255,255,.06);display:flex;gap:16px;align-items:center}
.hdr h1{color:#f2f3f5;font-size:20px;font-weight:700;flex:1}
.hdr .meta{color:#949ba4;font-size:13px;line-height:1.8}
.msgs{padding:12px 0}
.mg{display:flex;gap:14px;padding:4px 16px;border-radius:4px}
.mg:hover{background:rgba(0,0,0,.07)}
.av{width:40px;height:40px;border-radius:50%;flex-shrink:0;margin-top:2px;object-fit:cover;background:#5865f2}
.mb{flex:1;min-width:0}
.mh{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.au{font-weight:600;font-size:15px}
.ts{color:#949ba4;font-size:12px}
.msg-text{color:#dbdee1;white-space:pre-wrap;word-break:break-word;font-size:15px}
.embed{background:#2b2d31;border-left:4px solid #5865f2;border-radius:0 4px 4px 0;padding:12px 16px;margin-top:6px;max-width:520px}
.e-title{color:#f2f3f5;font-weight:700;font-size:16px;margin-bottom:4px}
.e-desc{color:#dbdee1;font-size:14px;margin-bottom:8px}
.e-field{margin-top:8px}.e-field.inline{display:inline-block;width:45%;margin-left:4px;vertical-align:top}
.e-fn{font-weight:700;font-size:13px;color:#f2f3f5;margin-bottom:2px}.e-fv{font-size:13px;color:#dbdee1}
.e-img{max-width:100%;border-radius:4px;margin-top:8px;display:block}
.e-thumb{width:72px;height:72px;object-fit:cover;border-radius:4px;float:right;margin-left:12px}
.att{margin-top:8px}.att img{max-width:400px;max-height:280px;border-radius:4px;display:block}
.att.file{color:#00b0f4;font-size:14px;padding:6px 10px;background:rgba(0,0,0,.2);border-radius:4px;display:inline-block}
.sticker{margin-top:6px;font-size:13px;color:#949ba4}
.reactions{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.reaction{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:4px 8px;font-size:14px;display:flex;align-items:center;gap:5px}
.re{width:16px;height:16px;vertical-align:middle}.rc{font-size:12px;color:#949ba4}
</style>
</head>
<body>
<div class="hdr">
  <div>
    <h1>📋 Transcript — #${esc(channelName)}</h1>
    <div class="meta">
      🏠 ${esc(guildName)} &nbsp;|&nbsp;
      📅 ${fmtTs(new Date())} &nbsp;|&nbsp;
      💬 ${msgs.length} messages
    </div>
  </div>
</div>
<div class="msgs">
${rows}
</div>
</body>
</html>`;
  return Buffer.from(html, "utf-8");
}

/** Create a ticket channel + send the opened embed with close/claim buttons */
async function createTicketChannel(
  guild: import("discord.js").Guild,
  member: GuildMember,
  category: NonNullable<TicketSettings["categories"]>[number],
  guildId: string,
  ts: TicketSettings,
  botClient: DjsClient,
): Promise<TextChannel | null> {
  // Per-category overrides with global fallback
  const catCategoryId = category.categoryId ?? ts.categoryId;
  const catStaffRoleIds = (category.staffRoleIds && category.staffRoleIds.length > 0)
    ? category.staffRoleIds
    : ts.staffRoleId ? [ts.staffRoleId] : [];
  const catLogChannelId = category.logChannelId ?? ts.logChannelId;
  const catClaimLabel = category.claimButtonLabel ?? ts.claimButtonLabel ?? "✋ استلام";
  const catClaimColor = category.claimButtonColor ?? ts.claimButtonColor ?? "Primary";
  const catCloseLabel = category.closeButtonLabel ?? ts.closeButtonLabel ?? "🔒 إغلاق";
  const catCloseColor = category.closeButtonColor ?? ts.closeButtonColor ?? "Danger";
  const catOpenTitle = category.openedEmbedTitle ?? ts.openedEmbedTitle
    ?? `تذكرة — ${category.emoji ?? "🎫"} ${category.name}`;
  const catOpenDesc = category.openedEmbedDescription ?? ts.openedEmbedDescription
    ?? "مرحباً! اشرح مشكلتك وسيتواصل معك فريق الدعم قريباً.";

  const defaultUserPerms: bigint[] = [
    PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles,
    PermissionFlagsBits.EmbedLinks,
  ];
  const defaultStaffPerms: bigint[] = [
    PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles,
    PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.ManageMessages,
  ];

  const userPerms = resolvePerms(category.userPermissions, defaultUserPerms);
  const staffPerms = resolvePerms(category.staffPermissions, defaultStaffPerms);

  const perms: import("discord.js").OverwriteResolvable[] = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: member.id, allow: userPerms },
    {
      id: botClient.user!.id,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory],
    },
  ];
  for (const roleId of catStaffRoleIds) {
    if (guild.roles.cache.has(roleId)) {
      perms.push({ id: roleId, allow: staffPerms });
    }
  }

  const ticketName = formatChannelName(category.channelNameFormat, member, category);
  const topic = category.topic
    ?? ts.categoryTopics?.[category.name]
    ?? `تذكرة [${category.name}] لـ ${member.user.tag}`;

  const ticket = await guild.channels.create({
    name: ticketName,
    type: ChannelType.GuildText,
    parent: catCategoryId ?? undefined,
    permissionOverwrites: perms,
    topic,
  }) as TextChannel;

  const closeBtn = new ButtonBuilder()
    .setCustomId(`ticket_close:${guildId}:${ticket.id}`)
    .setLabel(catCloseLabel)
    .setStyle(BTN_STYLE_MAP[catCloseColor] ?? ButtonStyle.Danger);

  const claimBtn = new ButtonBuilder()
    .setCustomId(`ticket_claim:${guildId}:${ticket.id}`)
    .setLabel(catClaimLabel)
    .setStyle(BTN_STYLE_MAP[catClaimColor] ?? ButtonStyle.Primary);

  const btnRow = new ActionRowBuilder<ButtonBuilder>().addComponents(claimBtn, closeBtn);

  // Build ping content
  const shouldPingUser = category.pingUser !== false;
  const pingRoleIds = (category.pingRoleIds && category.pingRoleIds.length > 0)
    ? category.pingRoleIds : catStaffRoleIds;
  const pingParts: string[] = [];
  if (shouldPingUser) pingParts.push(`${member}`);
  for (const rId of pingRoleIds) pingParts.push(`<@&${rId}>`);
  const ping = pingParts.join(" ");

  if (ts.messageStyle === "plain") {
    await ticket.send({ content: `${ping}\n**${catOpenTitle}**\n${catOpenDesc}`, components: [btnRow] });
  } else {
    await ticket.send({
      content: ping || undefined,
      embeds: [createEmbed(guildId, {
        title: catOpenTitle,
        description: catOpenDesc,
        fields: [
          { name: "العضو", value: `<@${member.id}>`, inline: true },
          { name: "الفئة", value: `${category.emoji ?? "🎫"} ${category.name}`, inline: true },
        ],
        timestamp: true,
      })],
      components: [btnRow],
    });
  }

  // Log creation
  if (catLogChannelId) {
    const logCh = guild.channels.cache.get(catLogChannelId);
    if (logCh?.isTextBased()) {
      await (logCh as TextChannel).send({ embeds: [createEmbed(guildId, {
        title: "🎫 تذكرة جديدة أُنشئت",
        fields: [
          { name: "العضو", value: `${member.user.tag} (${member.id})`, inline: true },
          { name: "الفئة", value: `${category.emoji ?? "🎫"} ${category.name}`, inline: true },
          { name: "القناة", value: `<#${ticket.id}>`, inline: true },
        ],
        color: Colors.Blurple,
        timestamp: true,
      })] }).catch(() => null);
    }
  }

  // Track open ticket
  try {
    const currentGd = getGuildData(guildId);
    const currentTs = currentGd.ticketSettings ?? {};
    updateGuildData(guildId, {
      ticketSettings: {
        ...currentTs,
        openTickets: { ...(currentTs.openTickets ?? {}), [member.id]: ticket.id }
      }
    });
  } catch { /* ignore */ }

  return ticket;
}

/** Close a ticket: generate HTML transcript → send to log → delete channel */
export async function closeTicket(
  channel: TextChannel,
  closedByTag: string,
  guildId: string,
): Promise<void> {
  const gd = getGuildData(guildId);
  const ts = gd.ticketSettings ?? {};

  // Fetch messages (up to 500, oldest first)
  const allMessages: Message[] = [];
  let lastId: string | undefined;
  for (let i = 0; i < 5; i++) {
    const fetched = await channel.messages.fetch({ limit: 100, ...(lastId ? { before: lastId } : {}) });
    if (fetched.size === 0) break;
    allMessages.push(...fetched.values());
    lastId = fetched.last()?.id;
    if (fetched.size < 100) break;
  }
  allMessages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

  try {
    const transcriptBuf = generateTranscript(allMessages, channel.name, channel.guild.name);
    const closeEmbed = createEmbed(guildId, {
      title: "🔒 تذكرة أُغلقت",
      fields: [
        { name: "القناة", value: channel.name, inline: true },
        { name: "المغلق بواسطة", value: closedByTag, inline: true },
        { name: "عدد الرسائل", value: String(allMessages.length), inline: true },
      ],
      color: Colors.Red,
      timestamp: true,
    });

    if (ts.logChannelId) {
      const logCh = channel.guild.channels.cache.get(ts.logChannelId);
      if (logCh?.isTextBased()) {
        await (logCh as TextChannel).send({
          embeds: [closeEmbed],
          files: [{ attachment: transcriptBuf, name: `transcript-${channel.name}.html`, description: "Ticket transcript" }],
        }).catch(() => null);
      }
    }
  } catch (err) {
    logger.warn({ err }, "closeTicket transcript error");
  }

  // Remove user from open tickets tracking
  try {
    const currentGd = getGuildData(guildId);
    const currentTs = currentGd.ticketSettings ?? {};
    if (currentTs.openTickets) {
      const ownerId = Object.keys(currentTs.openTickets).find(
        uid => currentTs.openTickets![uid] === channel.id
      );
      if (ownerId) {
        const newOpenTickets = { ...currentTs.openTickets };
        delete newOpenTickets[ownerId];
        updateGuildData(guildId, { ticketSettings: { ...currentTs, openTickets: newOpenTickets } });
      }
    }
  } catch { /* ignore */ }

  await channel.send({ embeds: [infoEmbed(guildId, "🔒 جاري إغلاق التذكرة في 5 ثواني...")] }).catch(() => null);
  setTimeout(() => channel.delete().catch(() => null), 5000);
}

/** Send (or re-send) the reception message to the guild's reception channel */
export async function sendReceptionMessage(
  guildId: string,
  botClient: DjsClient,
): Promise<{ ok: boolean; error?: string }> {
  const gd = getGuildData(guildId);
  const ts = gd.ticketSettings ?? {};

  if (!ts.receptionChannelId) return { ok: false, error: "لم يتم تحديد قناة الاستقبال" };

  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) return { ok: false, error: "السيرفر غير موجود في كاش البوت" };

  const channel = guild.channels.cache.get(ts.receptionChannelId);
  if (!channel?.isTextBased()) return { ok: false, error: "قناة الاستقبال غير موجودة أو غير صالحة" };

  const categories = ts.categories ?? [];
  if (!categories.length) return { ok: false, error: "لا توجد فئات تذاكر. أضف فئة واحدة على الأقل أولاً" };

  const title = ts.receptionEmbedTitle ?? "🎫 فتح تذكرة دعم";
  const description = ts.receptionEmbedDescription ?? "اختر نوع التذكرة من الأسفل وسيتواصل معك فريق الدعم قريباً.";

  const msgPayload: import("discord.js").MessageCreateOptions = {};

  if (ts.messageStyle === "plain") {
    msgPayload.content = `**${title}**\n${description}`;
  } else {
    const emb = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(0x5865f2)
      .setTimestamp();
    if (ts.ticketImage) emb.setImage(ts.ticketImage);
    msgPayload.embeds = [emb];
  }

  // Build components
  if (ts.openStyle === "buttons") {
    const rows: ActionRowBuilder<ButtonBuilder>[] = [];
    let cur: ButtonBuilder[] = [];
    for (const cat of categories.slice(0, 25)) {
      if (cur.length === 5) { rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(...cur)); cur = []; }
      if (rows.length >= 5) break;
      const btn = new ButtonBuilder()
        .setCustomId(`ticket_open:${guildId}:${cat.id}`)
        .setLabel(cat.name.slice(0, 80))
        .setStyle(ButtonStyle.Secondary);
      if (cat.emoji) { try { btn.setEmoji(cat.emoji); } catch { /* ignore invalid emoji */ } }
      cur.push(btn);
    }
    if (cur.length > 0) rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(...cur));
    msgPayload.components = rows;
  } else {
    const opts = categories.slice(0, 25).map(cat => {
      const o: import("discord.js").SelectMenuComponentOptionData = {
        label: cat.name.slice(0, 100),
        value: cat.id,
        description: ts.categoryTopics?.[cat.name]?.slice(0, 100),
      };
      if (cat.emoji) { try { o.emoji = cat.emoji; } catch { /* ignore */ } }
      return o;
    });
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`ticket_open_select:${guildId}`)
      .setPlaceholder("🎫 اختر نوع التذكرة...")
      .addOptions(opts);
    msgPayload.components = [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)];
  }

  try {
    await (channel as TextChannel).send(msgPayload);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? "فشل إرسال الرسالة" };
  }
}

/** Register the persistent ticket interaction handler (safe to call multiple times) */
const _ticketHandlerClients = new WeakSet<DjsClient>();

export function ensureTicketInteractionHandler(botClient: DjsClient): void {
  if (_ticketHandlerClients.has(botClient)) return;
  _ticketHandlerClients.add(botClient);

  botClient.on("interactionCreate", async (interaction) => {
    try {
    if (!interaction.guild || !interaction.isMessageComponent()) return;
    const guildId = interaction.guild.id;
    const cid = interaction.customId;

    // ── Open ticket (button) ──────────────────────────────────────────────────
    if (interaction.isButton() && cid.startsWith("ticket_open:")) {
      const parts = cid.split(":");
      const catId = parts[2];
      const gd = getGuildData(guildId);
      const ts = gd.ticketSettings ?? {};
      const category = ts.categories?.find(c => c.id === catId);
      if (!category) {
        await interaction.reply({ content: "❌ هذه الفئة لم تعد موجودة.", ephemeral: true }); return;
      }
      if (ts.blockedUsers?.includes(interaction.user.id)) {
        await interaction.reply({ content: "❌ أنت محظور من إنشاء تذاكر.", ephemeral: true }); return;
      }
      // One-ticket-per-user check
      const existingChId = ts.openTickets?.[interaction.user.id];
      if (existingChId) {
        const existingCh = interaction.guild.channels.cache.get(existingChId);
        if (existingCh) {
          await interaction.reply({ content: `❌ لديك تذكرة مفتوحة بالفعل: <#${existingChId}>`, ephemeral: true }); return;
        }
        const staleGd = getGuildData(guildId);
        const staleTs = staleGd.ticketSettings ?? {};
        const staleOpen = { ...(staleTs.openTickets ?? {}) };
        delete staleOpen[interaction.user.id];
        updateGuildData(guildId, { ticketSettings: { ...staleTs, openTickets: staleOpen } });
      }
      await interaction.deferReply({ ephemeral: true });
      const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
      if (!member) { await interaction.editReply({ content: "❌ حدث خطأ." }); return; }
      const ticket = await createTicketChannel(interaction.guild, member, category, guildId, ts, botClient).catch(e => {
        logger.error({ e }, "createTicketChannel error"); return null;
      });
      if (!ticket) { await interaction.editReply({ content: "❌ فشل إنشاء التذكرة. تأكد من صلاحيات البوت." }); return; }
      await interaction.editReply({ content: `✅ تم إنشاء تذكرتك: <#${ticket.id}>` });
    }

    // ── Open ticket (select menu) ────────────────────────────────────────────
    else if (interaction.isStringSelectMenu() && cid.startsWith("ticket_open_select:")) {
      const catId = interaction.values[0];
      const gd = getGuildData(guildId);
      const ts = gd.ticketSettings ?? {};
      const category = ts.categories?.find(c => c.id === catId);
      if (!category) {
        await interaction.reply({ content: "❌ هذه الفئة لم تعد موجودة.", ephemeral: true }); return;
      }
      if (ts.blockedUsers?.includes(interaction.user.id)) {
        await interaction.reply({ content: "❌ أنت محظور من إنشاء تذاكر.", ephemeral: true }); return;
      }
      // One-ticket-per-user check
      const existingChIdSel = ts.openTickets?.[interaction.user.id];
      if (existingChIdSel) {
        const existingChSel = interaction.guild.channels.cache.get(existingChIdSel);
        if (existingChSel) {
          await interaction.reply({ content: `❌ لديك تذكرة مفتوحة بالفعل: <#${existingChIdSel}>`, ephemeral: true }); return;
        }
        const staleGdSel = getGuildData(guildId);
        const staleTsSel = staleGdSel.ticketSettings ?? {};
        const staleOpenSel = { ...(staleTsSel.openTickets ?? {}) };
        delete staleOpenSel[interaction.user.id];
        updateGuildData(guildId, { ticketSettings: { ...staleTsSel, openTickets: staleOpenSel } });
      }
      await interaction.deferReply({ ephemeral: true });
      const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
      if (!member) { await interaction.editReply({ content: "❌ حدث خطأ." }); return; }
      const ticket = await createTicketChannel(interaction.guild, member, category, guildId, ts, botClient).catch(e => {
        logger.error({ e }, "createTicketChannel error"); return null;
      });
      if (!ticket) { await interaction.editReply({ content: "❌ فشل إنشاء التذكرة. تأكد من صلاحيات البوت." }); return; }
      await interaction.editReply({ content: `✅ تم إنشاء تذكرتك: <#${ticket.id}>` });
    }

    // ── Close ticket (button) ────────────────────────────────────────────────
    else if (interaction.isButton() && cid.startsWith("ticket_close:")) {
      const gd = getGuildData(guildId);
      const ts = gd.ticketSettings ?? {};
      const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
      if (!member) return;

      // Ticket opener can also close their own ticket
      const openTickets = ts.openTickets ?? {};
      const isOpener = Object.keys(openTickets).find(
        uid => openTickets[uid] === interaction.channel?.id
      ) === interaction.user.id;

      const staffRoleIds = getAllStaffRoleIds(ts);
      const canClose =
        isOpener ||
        staffRoleIds.some(id => member.roles.cache.has(id)) ||
        member.permissions.has(PermissionFlagsBits.Administrator) ||
        member.permissions.has(PermissionFlagsBits.ManageGuild) ||
        interaction.guild.ownerId === interaction.user.id ||
        gd.owners?.includes(interaction.user.id);

      if (!canClose) {
        await interaction.reply({ content: "❌ ليس لديك صلاحية إغلاق التذكرة.", ephemeral: true }); return;
      }
      await interaction.reply({ content: "🔒 جاري إغلاق التذكرة...", ephemeral: true });
      const ch = interaction.channel as TextChannel | null;
      if (ch) await closeTicket(ch, interaction.user.tag, guildId).catch(e => logger.error({ e }, "closeTicket error"));
    }

    // ── Claim ticket (button) ────────────────────────────────────────────────
    else if (interaction.isButton() && cid.startsWith("ticket_claim:")) {
      const gd = getGuildData(guildId);
      const ts = gd.ticketSettings ?? {};
      const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
      if (!member) return;

      const staffRoleIds = getAllStaffRoleIds(ts);
      const canClaim =
        staffRoleIds.some(id => member.roles.cache.has(id)) ||
        member.permissions.has(PermissionFlagsBits.Administrator) ||
        member.permissions.has(PermissionFlagsBits.ManageGuild) ||
        interaction.guild.ownerId === interaction.user.id ||
        gd.owners?.includes(interaction.user.id);

      if (!canClaim) {
        await interaction.reply({ content: "❌ ليس لديك صلاحية استلام التذكرة.", ephemeral: true }); return;
      }
      const points = { ...(ts.claimPoints ?? {}), [interaction.user.id]: (ts.claimPoints?.[interaction.user.id] ?? 0) + 1 };
      updateGuildData(guildId, { ticketSettings: { ...ts, claimPoints: points } });
      await interaction.reply({ content: `✋ تم استلام التذكرة بواسطة **${member.displayName}**.` });
    }
    } catch (err) {
      logger.error({ err }, "ticket interaction error");
      try {
        if ("replied" in interaction && !(interaction as any).replied && !(interaction as any).deferred) {
          await (interaction as any).reply({ content: "❌ حدث خطأ غير متوقع. يرجى المحاولة مجدداً.", ephemeral: true });
        }
      } catch { /* ignore */ }
    }
  });
}
