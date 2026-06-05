import { Router } from "express";
import { commands } from "../bot/client.js";
import { getAllCommandMeta } from "../bot/commandMeta.js";
import { getSubscriptionsData } from "../bot/data.js";
import { getSubscriptionClient } from "../bot/subscriptionManager.js";

const router = Router();

router.get("/public/stats", (_req, res) => {
  const registeredNames = Array.from(commands.keys());
  const meta = getAllCommandMeta(registeredNames);

  const data = getSubscriptionsData();
  let totalGuilds = 0;
  for (const sub of data.subscriptions) {
    if (!sub.active || !sub.botToken) continue;
    const client = getSubscriptionClient(sub.id);
    if (client?.isReady()) totalGuilds += client.guilds.cache.size;
  }

  res.json({
    commandCount: meta.length,
    guildCount: totalGuilds,
  });
});

export default router;
