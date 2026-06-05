import { commands } from "../../client.js";
import { getGuildData } from "../../data.js";
import { sendSuccess } from "../../utils/reply.js";

commands.set("ctcolor", async (message) => {
  const guildId = message.guild.id;
  const gd = getGuildData(guildId);
  const colors = gd.colors ?? [];
  const member = message.member!;
  const colorRoleIds = new Set(colors.map(c => c.roleId));
  const toRemove = member.roles.cache.filter(r => colorRoleIds.has(r.id));
  for (const [, r] of toRemove) await member.roles.remove(r).catch(() => null);
  await sendSuccess(message, "تم حذف لونك.");
});
