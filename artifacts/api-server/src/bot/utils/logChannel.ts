import { type EmbedBuilder } from "discord.js";
import { client } from "../client.js";
import { getGuildData } from "../data.js";

export async function logToChannel(
  guildId: string,
  channelKey: string,
  embed: EmbedBuilder,
): Promise<void> {
  const gd = getGuildData(guildId);
  const channelId = gd.logChannels?.[channelKey];
  if (!channelId) return;
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;
  const channel = guild.channels.cache.get(channelId);
  if (!channel?.isTextBased()) return;
  await channel.send({ embeds: [embed] }).catch(() => null);
}
