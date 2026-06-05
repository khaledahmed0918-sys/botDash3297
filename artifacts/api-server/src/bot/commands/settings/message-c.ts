import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { updateGuildData } from "../../data.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("message-c", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const msg = args.join(" ");
  if (!msg) return replyError(message, "اكتب رسالة الترحيب.\nالمتغيرات: {user} {username} {server} {count}");
  updateGuildData(guildId, { welcomeMessage: msg });
  await replySuccess(message, `تم تحديد رسالة الترحيب:\n${msg}`);
});
