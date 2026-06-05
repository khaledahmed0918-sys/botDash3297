import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { authMiddleware } from "../lib/auth.js";
import { csrfProtect, strictRateLimit } from "../middleware/security.js";
import { getUserSubGuilds, getClientByGuildAndUser } from "../bot/subscriptionManager.js";
import {
  getGuildData, updateGuildData, getGuildModLog, saveGuildModLog,
  getInviteData,
} from "../bot/data.js";

const router = Router();
router.use(authMiddleware);

// ─── Subscription access control for all :guildId routes ─────────────────────
function subscriptionGuildMiddleware(
  req: Request, res: Response, next: NextFunction, guildId: string,
): void {
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(403).json({ message: "Forbidden" }); return; }
  const botClient = getClientByGuildAndUser(userId, guildId);
  if (!botClient) {
    res.status(403).json({ message: "ليس لديك اشتراك نشط يشمل هذا السيرفر" });
    return;
  }
  (req as any).botClient = botClient;
  next();
}

router.param("guildId", subscriptionGuildMiddleware);

// List all guilds from user's subscription bots
router.get("/guilds", (req, res) => {
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(401).json({ message: "Unauthorized" }); return; }
  const subGuilds = getUserSubGuilds(userId);
  const allGuilds = subGuilds.flatMap(s => s.guilds);
  res.json(allGuilds);
});

// Get single guild
router.get("/guilds/:guildId", (req, res) => {
  const guildId = req.params["guildId"] as string;
  const botClient = (req as any).botClient;
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) { res.status(404).json({ message: "Guild not found" }); return; }
  res.json({
    id: guild.id,
    name: guild.name,
    icon: guild.icon,
    banner: guild.banner,
    memberCount: guild.memberCount,
    ownerId: guild.ownerId,
    channels: guild.channels.cache.map((c: any) => ({ id: c.id, name: c.name, type: c.type })),
    roles: guild.roles.cache.map((r: any) => ({ id: r.id, name: r.name, color: r.color })),
    _botInfo: botClient.user ? {
      id: botClient.user.id,
      username: botClient.user.username,
      discriminator: botClient.user.discriminator,
      avatar: botClient.user.avatar,
      ping: Math.max(0, botClient.ws.ping),
    } : null,
  });
});

// Guild settings
router.get("/guilds/:guildId/settings", (req, res) => {
  const guildId = req.params["guildId"] as string;
  const botClient = (req as any).botClient;
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) { res.status(404).json({ message: "Guild not found" }); return; }
  const gd = getGuildData(guildId);
  res.json({
    antispam: gd.antispam ?? false,
    antilink: gd.antilink ?? false,
    antibot: gd.antibot ?? false,
    antigif: gd.antigif ?? false,
    toggleProtection: gd.toggleProtection ?? false,
    embedMode: gd.embedMode ?? true,
    prefix: gd.prefix ?? "",
    muteRoleId: gd.muteRoleId ?? null,
    welcomeEnabled: gd.welcomeEnabled ?? false,
    welcomeChannelId: gd.welcomeChannelId ?? null,
    welcomeMessage: gd.welcomeMessage ?? null,
    colorSystemEnabled: gd.colorSystemEnabled ?? false,
    antiservera: gd.antiservera ?? false,
    antiservern: gd.antiservern ?? false,
  });
});

router.put("/guilds/:guildId/settings", csrfProtect, (req, res) => {
  const guildId = req.params["guildId"] as string;
  const botClient = (req as any).botClient;
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) { res.status(404).json({ message: "Guild not found" }); return; }
  const updates = req.body as Record<string, unknown>;
  const allowed = [
    "antispam", "antilink", "antibot", "antigif", "toggleProtection",
    "embedMode", "prefix", "muteRoleId", "welcomeEnabled", "welcomeChannelId",
    "welcomeMessage", "colorSystemEnabled", "antiservera", "antiservern",
  ];
  const safe: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in updates) safe[key] = updates[key];
  }
  const gd = updateGuildData(guildId, safe as any);
  res.json(gd);
});

// Warnings
router.get("/guilds/:guildId/warnings", (req, res) => {
  const guildId = req.params["guildId"] as string;
  const modLog = getGuildModLog(guildId);
  res.json(modLog.warnings);
});

router.delete("/guilds/:guildId/warnings/:warningId", csrfProtect, (req, res) => {
  const guildId = req.params["guildId"] as string;
  const warningId = req.params["warningId"] as string;
  const modLog = getGuildModLog(guildId);
  const idx = modLog.warnings.findIndex(w => w.id === warningId);
  if (idx === -1) { res.status(404).json({ message: "Warning not found" }); return; }
  modLog.warnings.splice(idx, 1);
  saveGuildModLog(guildId, modLog);
  res.json({ ok: true });
});

// Bans
router.get("/guilds/:guildId/bans", async (req, res) => {
  const guildId = req.params["guildId"] as string;
  const botClient = (req as any).botClient;
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) { res.status(404).json({ message: "Guild not found" }); return; }
  try {
    const bans = await guild.bans.fetch();
    const modLog = getGuildModLog(guildId);
    const result = bans.map((ban: any, userId: string) => {
      const record = modLog.bans.find((b: any) => b.userId === userId);
      return {
        userId,
        username: ban.user.username,
        moderatorName: record?.moderatorName ?? "Unknown",
        reason: ban.reason ?? record?.reason ?? null,
        timestamp: record?.timestamp ?? null,
      };
    });
    res.json(result);
  } catch {
    res.status(500).json({ message: "Failed to fetch bans" });
  }
});

// Members
router.get("/guilds/:guildId/members", async (req, res) => {
  const guildId = req.params["guildId"] as string;
  const botClient = (req as any).botClient;
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) { res.status(404).json({ message: "Guild not found" }); return; }
  try {
    const members = await guild.members.fetch();
    res.json(members.map((m: any) => ({
      id: m.id,
      username: m.user.username,
      discriminator: m.user.discriminator,
      avatar: m.user.avatar,
      nickname: m.nickname,
      roles: m.roles.cache.map((r: any) => ({ id: r.id, name: r.name })),
      joinedAt: m.joinedAt?.toISOString(),
      bot: m.user.bot,
    })));
  } catch {
    res.status(500).json({ message: "Failed to fetch members" });
  }
});

// Mod logs
router.get("/guilds/:guildId/mod-logs", (req, res) => {
  const guildId = req.params["guildId"] as string;
  const modLog = getGuildModLog(guildId);
  const all = [
    ...modLog.bans.map(e => ({ ...e, type: "ban" })),
    ...modLog.kicks.map(e => ({ ...e, type: "kick" })),
    ...modLog.timeouts.map(e => ({ ...e, type: "timeout" })),
    ...modLog.mutes.map(e => ({ ...e, type: "mute", id: `mute_${e.userId}_${e.timestamp}` })),
    ...modLog.warnings.map(e => ({ ...e, type: "warn" })),
    ...modLog.prisons.map(e => ({ ...e, type: "prison", id: `prison_${e.userId}_${e.timestamp}` })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  res.json(all);
});

// Stats
router.get("/guilds/:guildId/stats", (req, res) => {
  const guildId = req.params["guildId"] as string;
  const modLog = getGuildModLog(guildId);
  const invData = getInviteData(guildId);
  res.json({
    totalWarnings: modLog.warnings.length,
    totalBans: modLog.bans.length,
    totalKicks: modLog.kicks.length,
    totalTimeouts: modLog.timeouts.length,
    totalMutes: modLog.mutes.length,
    totalPrisons: modLog.prisons.length,
    totalInvites: Object.keys(invData.invites).length,
  });
});

// Send message
router.post("/guilds/:guildId/send-message", csrfProtect, strictRateLimit, async (req, res) => {
  const guildId = req.params["guildId"] as string;
  const botClient = (req as any).botClient;
  const guild = botClient.guilds.cache.get(guildId);
  if (!guild) { res.status(404).json({ message: "Guild not found" }); return; }

  const { channelId, content } = req.body as { channelId?: string; content?: string };
  if (!channelId || !content) { res.status(400).json({ message: "channelId and content required" }); return; }
  if (content.length > 2000) { res.status(400).json({ message: "Content exceeds 2000 characters" }); return; }

  const channel = guild.channels.cache.get(channelId);
  if (!channel?.isTextBased()) { res.status(400).json({ message: "Channel not found or not text-based" }); return; }

  try {
    const msg = await channel.send(content);
    res.json({ messageId: msg.id, ok: true });
  } catch {
    res.status(500).json({ message: "Failed to send message" });
  }
});

// Top warned
router.get("/guilds/:guildId/top-warned", (req, res) => {
  const guildId = req.params["guildId"] as string;
  const modLog = getGuildModLog(guildId);
  const counts: Record<string, { userId: string; username: string; count: number }> = {};
  for (const w of modLog.warnings) {
    if (!counts[w.userId]) counts[w.userId] = { userId: w.userId, username: w.username, count: 0 };
    counts[w.userId]!.count++;
  }
  const sorted = Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 10);
  res.json(sorted);
});

export default router;
