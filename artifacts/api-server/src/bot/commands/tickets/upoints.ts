import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { getMember } from "../../utils/helpers.js";
import { replyInfo } from "../../utils/reply.js";

commands.set("upoints", async (message, args) => {
  const guildId = message.guild.id;
  const target = message.mentions.members?.first()
    ?? (args[0] ? await getMember(message.guild, args[0]) : undefined)
    ?? message.member!;
  const gd = getGuildData(guildId);
  const pts = (gd.ticketSettings?.claimPoints ?? {})[target.id] ?? 0;
  await replyInfo(message, `نقاط **${target.user.username}**: **${pts}**`);
});
