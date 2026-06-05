import { Message } from "discord.js";
import { client } from "../client.js";
import { isGuildCoveredBySubBot } from "../subscriptionManager.js";
import { handleMessage } from "./handleMessage.js";

client.on("messageCreate", async (message: Message<true>) => {
  if (message.author.bot || !message.guild) return;
  // Subscription bots handle their own designated guilds
  if (isGuildCoveredBySubBot(message.guild.id)) return;
  await handleMessage(message);
});
