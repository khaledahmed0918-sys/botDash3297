import { commands } from "../../client.js";
import { getGuildData, updateGuildData } from "../../data.js";
import { sendInfo } from "../../utils/reply.js";

commands.set("tclaim", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const ts = gd.ticketSettings ?? {};

  const userId = message.author.id;
  const newPoints = (ts.claimPoints?.[userId] ?? 0) + 1;
  updateGuildData(guildId, {
    ticketSettings: {
      ...ts,
      claimPoints: { ...(ts.claimPoints ?? {}), [userId]: newPoints },
    },
  });

  const displayName = message.member?.displayName ?? message.author.username;
  await sendInfo(message, `✋ تم استلام التيكت بواسطة **${displayName}**. (نقاطك: ${newPoints})`);
});
