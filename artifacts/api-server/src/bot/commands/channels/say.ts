import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { replyError } from "../../utils/reply.js";

commands.set("say", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageMessages)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const text = args.join(" ");
  if (!text) return replyError(message, "اكتب النص.");
  await message.delete().catch(() => null);
  await message.channel.send(text);
});
