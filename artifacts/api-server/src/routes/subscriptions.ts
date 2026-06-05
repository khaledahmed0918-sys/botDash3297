import { Router } from "express";
import { authMiddleware } from "../lib/auth.js";
import { getSubscriptionsData } from "../bot/data.js";
import {
  getSubBotStatus,
  getSubscriptionClient,
} from "../bot/subscriptionManager.js";

const router = Router();
router.use(authMiddleware);

// ─── GET /api/subscriptions/me — user's own subscriptions ─────────────────────
router.get("/subscriptions/me", (req, res) => {
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(401).json({ message: "Unauthorized" }); return; }

  const data = getSubscriptionsData();
  const now = new Date();
  const userSubs = data.subscriptions
    .filter(s => s.ownerId === userId)
    .map(s => {
      const expired = !s.active || new Date(s.endDate) <= now;
      const daysLeft = Math.max(
        0,
        Math.ceil((new Date(s.endDate).getTime() - now.getTime()) / 86_400_000),
      );
      const botStatus = getSubBotStatus(s.id);
      return {
        id: s.id,
        type: s.type,
        startDate: s.startDate,
        endDate: s.endDate,
        active: s.active,
        features: s.features ?? [],
        notes: s.notes,
        expired,
        daysLeft,
        botStatus,
      };
    });

  res.json({ subscriptions: userSubs });
});

// ─── GET /api/subscriptions/:subId/guilds — guilds for subscription's bot ─────
router.get("/subscriptions/:subId/guilds", (req, res) => {
  const userId = (req as any).discordUser?.userId as string | undefined;
  const subId = req.params["subId"] as string;
  if (!userId) { res.status(401).json({ message: "Unauthorized" }); return; }

  const data = getSubscriptionsData();
  const sub = data.subscriptions.find(s => s.id === subId && s.ownerId === userId);
  if (!sub) { res.status(404).json({ message: "Subscription not found" }); return; }

  const client = getSubscriptionClient(subId);
  if (!client) { res.json({ guilds: [] }); return; }

  const guilds = client.guilds.cache.map(g => ({
    id: g.id, name: g.name, icon: g.icon,
    memberCount: g.memberCount, ownerId: g.ownerId,
  }));
  res.json({ guilds });
});


export default router;
