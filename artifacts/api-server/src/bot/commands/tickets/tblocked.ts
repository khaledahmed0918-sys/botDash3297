import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { sendInfo } from "../../utils/reply.js";

commands.set("tblocked", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const blocked = gd.ticketSettings?.blockedUsers ?? [];
  const list = blocked.length ? blocked.map((id: string) => `<@${id}>`).join(", ") : "لا يوجد";
  await sendInfo(message, `المحظورون من التيكتات:\n${list}`);
});
