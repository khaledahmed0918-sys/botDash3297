import { PermissionFlagsBits } from "discord.js";
import { commands } from "../../client.js";
import { getMember, getRole } from "../../utils/helpers.js";
import { replyError, replySuccess } from "../../utils/reply.js";

const PERMS: Record<string, bigint> = {
  sendmessages: PermissionFlagsBits.SendMessages,
  viewchannel: PermissionFlagsBits.ViewChannel,
  attachfiles: PermissionFlagsBits.AttachFiles,
  embedlinks: PermissionFlagsBits.EmbedLinks,
  readhistory: PermissionFlagsBits.ReadMessageHistory,
  addreactions: PermissionFlagsBits.AddReactions,
  useslashcommands: PermissionFlagsBits.UseApplicationCommands,
  speak: PermissionFlagsBits.Speak,
  connect: PermissionFlagsBits.Connect,
  stream: PermissionFlagsBits.Stream,
};

commands.set("callow", async (message, args) => {
  const guildId = message.guild.id;
  if (!message.member!.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return replyError(message, "ليس لديك صلاحية.");
  }
  const targetArg = args[0];
  const permArg = args[1]?.toLowerCase();
  if (!targetArg || !permArg) return replyError(message, "الاستخدام: callow @عضو/رتبة صلاحية");

  const perm = PERMS[permArg];
  if (!perm) return replyError(message, `صلاحية غير معروفة. المتاح: ${Object.keys(PERMS).join(", ")}`);

  const member = message.mentions.members?.first() ?? await getMember(message.guild, targetArg);
  const role = !member ? (message.mentions.roles.first() ?? await getRole(message.guild, targetArg)) : null;
  const target = member ?? role;
  if (!target) return replyError(message, "المستخدم/الرتبة غير موجود.");

  await (message.channel as any).permissionOverwrites.edit(target, { [Object.keys(PERMS).find(k => PERMS[k] === perm)!]: true });
  await replySuccess(message, `تم السماح بـ **${permArg}** لـ **${"user" in target ? target.user.username : target.name}**.`);
});
