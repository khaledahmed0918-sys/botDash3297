import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getChannel } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("send", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageMessages)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const channelArg = args[0];
  const text = args.slice(1).join(" ");
  if (!channelArg || !text) return replyError(message, "الاستخدام: send #قناة النص");

  const ch = await getChannel(message.guild, channelArg);
  if (!ch) return replyError(message, "القناة غير موجودة.");

  await ch.send(text);
  await replySuccess(message, `تم إرسال الرسالة إلى <#${ch.id}>.`);
});
