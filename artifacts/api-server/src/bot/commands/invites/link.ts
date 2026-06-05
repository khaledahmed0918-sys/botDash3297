import { commands } from "../../client.js";
import { replyCustom, replyError } from "../../utils/reply.js";

commands.set("link", async (message) => {
  const guildId = message.guild.id;
  try {
    const invites = await message.guild.invites.fetch();
    const myInvite = invites.find(inv => inv.inviterId === message.author.id && !inv.maxUses);
    if (myInvite) {
      return replyCustom(message, {
        title: "رابط دعوتك",
        description: `https://discord.gg/${myInvite.code}\n\nاستُخدم: **${myInvite.uses ?? 0}** مرة`,
      });
    }

    const newInv = await (message.channel as any).createInvite({ maxAge: 0, maxUses: 0, reason: `دعوة لـ ${message.author.username}` });
    await replyCustom(message, {
      title: "رابط دعوتك الجديد",
      description: `https://discord.gg/${newInv.code}`,
    });
  } catch {
    await replyError(message, "فشل إنشاء رابط الدعوة.");
  }
});
