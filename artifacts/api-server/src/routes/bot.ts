import { Router } from "express";
import { authMiddleware } from "../lib/auth.js";
import { commands } from "../bot/client.js";
import { getBotStats } from "../bot/data.js";
import { getAllCommandMeta } from "../bot/commandMeta.js";
import { getUserSubGuilds, getSubscriptionClient } from "../bot/subscriptionManager.js";

const router = Router();
router.use(authMiddleware);

router.get("/bot/info", (req, res) => {
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(401).json({ message: "Unauthorized" }); return; }

  const subGuilds = getUserSubGuilds(userId);
  if (!subGuilds.length) {
    res.status(404).json({ message: "لا يوجد اشتراك نشط" });
    return;
  }

  const subClient = getSubscriptionClient(subGuilds[0].subscriptionId);
  if (!subClient?.user) {
    res.status(503).json({ message: "البوت غير متصل حالياً" });
    return;
  }

  res.json({
    id: subClient.user.id,
    username: subClient.user.username,
    discriminator: subClient.user.discriminator,
    avatar: subClient.user.avatar,
    ping: Math.max(0, subClient.ws.ping),
    status: "ONLINE",
    uptime: process.uptime() * 1000,
  });
});

router.get("/bot/stats", (req, res) => {
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(401).json({ message: "Unauthorized" }); return; }

  const subGuilds = getUserSubGuilds(userId);
  let guildCount = 0;
  let userCount = 0;
  for (const sub of subGuilds) {
    guildCount += sub.guilds.length;
    for (const g of sub.guilds) userCount += g.memberCount ?? 0;
  }

  const botStats = getBotStats();
  const mem = process.memoryUsage();
  const heapUsedMB = Math.round(mem.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(mem.heapTotal / 1024 / 1024);

  res.json({
    guildCount,
    userCount,
    commandsExecuted: botStats.commandsExecuted ?? 0,
    memory: {
      heapUsedMB,
      heapTotalMB,
      label: `${heapUsedMB}MB`,
    },
  });
});

router.get("/bot/commands", (_req, res) => {
  const registeredNames = Array.from(commands.keys());
  const meta = getAllCommandMeta(registeredNames);
  res.json({ commands: meta, total: meta.length });
});

export default router;
