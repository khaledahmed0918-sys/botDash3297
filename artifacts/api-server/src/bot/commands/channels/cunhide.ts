import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember, getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

commands.set("cunhide", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const targetArg = args[0];
  if (!targetArg) return replyError(message, "الاستخدام: cunhide @عضو/رتبة");

  const member = message.mentions.members?.first() ?? await getMember(message.guild, targetArg);
  const role = !member ? (message.mentions.roles.first() ?? await getRole(message.guild, targetArg)) : null;
  const target = member ?? role;
  if (!target) return replyError(message, "المستخدم/الرتبة غير موجود.");

  await (message.channel as any).permissionOverwrites.edit(target, { ViewChannel: null });
  await replySuccess(message, `تم إظهار القناة لـ **${"user" in target ? target.user.username : target.name}**.`);
});
