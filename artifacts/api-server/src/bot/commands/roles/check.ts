import { Colors } from "discord.js";
import { commands } from "../../client.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replyCustom } from "../../utils/reply.js";

commands.set("check", async (message, args) => {
  const roleArg = args.join(" ");
  const role = message.mentions.roles.first()
    ?? (roleArg ? await getRole(message.guild, roleArg) : null);

  if (!role) return replyError(message, "Specify a role. Usage: `check @role` or `check roleID`");

  // Fetch all guild members to ensure cache is populated
  try {
    await message.guild.members.fetch();
  } catch {
    // proceed with cached members
  }

  const members = role.members
    .sort((a, b) => a.user.username.localeCompare(b.user.username));

  if (members.size === 0) {
    return replyCustom(message, {
      title: `🎭 ${role.name}`,
      description: "No members in this role.",
      color: role.color || Colors.Blurple,
    });
  }

  const MAX_CHARS = 3800;
  const lines: string[] = [];
  let truncated = 0;

  for (const [, m] of members) {
    const line = `**${m.user.username}**${m.nickname ? ` *(${m.nickname})*` : ""} \`${m.id}\``;
    const next = lines.join("\n").length + line.length + 1;
    if (next > MAX_CHARS) {
      truncated++;
    } else {
      lines.push(line);
    }
  }

  const description = lines.join("\n")
    + (truncated > 0 ? `\n\n*...and ${truncated} more members*` : "");

  await replyCustom(message, {
    title: `🎭 ${role.name} — ${members.size} member${members.size !== 1 ? "s" : ""}`,
    description,
    color: role.color || Colors.Blurple,
    footer: `Role ID: ${role.id}`,
    timestamp: true,
  });
});
