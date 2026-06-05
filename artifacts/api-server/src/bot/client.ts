import { Client, GatewayIntentBits, Partials, Collection } from "discord.js";
import { logger } from "../lib/logger.js";

export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildBans,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildInvites,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User, Partials.GuildMember],
});

export type CommandHandler = (message: import("discord.js").Message<true>, args: string[]) => Promise<unknown>;
export const commands = new Collection<string, CommandHandler>();

// track spam
export const spamTracker = new Map<string, { count: number; timer: NodeJS.Timeout }>();

// track setlimit actions per user per guild  
export const limitTracker = new Map<string, { count: number; timer: NodeJS.Timeout }>();

// invite cache: guildId → (inviteCode → uses)
export const inviteCache = new Map<string, Map<string, number>>();

export function startBot(): void {
  const token = process.env["DISCORD_TOKEN"];
  if (!token) {
    logger.warn("DISCORD_TOKEN not set — bot will not start");
    return;
  }
  client.login(token).catch(err => logger.error({ err }, "Failed to login to Discord"));
}
