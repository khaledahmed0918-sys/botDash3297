import { ActivityType } from "discord.js";
import { client, inviteCache } from "../client.js";
import { logger } from "../../lib/logger.js";
import { getBotStats, getGuildData, writeJson } from "../data.js";
import { setupMuteTimers } from "../commands/moderation/_shared.js";
import { setupColorChannel, ensureTicketInteractionHandler } from "./guildEvents.js";

client.once("ready", async () => {
  logger.info({ tag: client.user?.tag }, "Bot is ready");

  client.user?.setActivity("Discord Bot Dashboard", { type: ActivityType.Watching });

  // Ensure startedAt is recorded
  const stats = getBotStats();
  if (!stats.startedAt) {
    writeJson("bot_stats.json", { ...stats, startedAt: new Date().toISOString() });
  }

  // Setup pending mute/prison timers
  try {
    await setupMuteTimers();
  } catch (err) {
    logger.error({ err }, "Error setting up timers");
  }

  // Fetch invite cache for all guilds + restore color channels
  for (const [guildId, guild] of client.guilds.cache) {
    // Invite cache
    try {
      const invites = await guild.invites.fetch();
      const map = new Map<string, number>();
      for (const [code, invite] of invites) {
        map.set(code, invite.uses ?? 0);
      }
      inviteCache.set(guildId, map);
    } catch {
      // Bot may lack MANAGE_GUILD permission in some guilds
    }

    // Restore color channel interval
    try {
      const gd = getGuildData(guildId);
      if (gd.colorSystemEnabled && gd.colorChannelId) {
        setupColorChannel(guildId, gd.colorChannelId, client);
      }
    } catch { /* ignore */ }
  }

  // Register persistent ticket interaction handler
  try {
    ensureTicketInteractionHandler(client);
  } catch (err) {
    logger.error({ err }, "Error setting up ticket interaction handler");
  }

  logger.info("Invite cache loaded for all guilds");
});
