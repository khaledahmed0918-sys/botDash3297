import { Colors } from "discord.js";
import { commands } from "../../client.js";
import { getRole } from "../../utils/helpers.js";
import { replyError, replyCustom } from "../../utils/reply.js";

commands.set("checkvc", async (message, args) => {
  const roleArg = args.join(" ");
  const role = message.mentions.roles.first()
    ?? (roleArg ? await getRole(message.guild, roleArg) : null);

  if (!role) return replyError(message, "Specify a role. Usage: `checkvc @role` or `checkvc roleID`");

  // Fetch all guild members to ensure cache is populated
  try {
    await message.guild.members.fetch();
  } catch {
    // proceed with cached members
  }

  const members = role.members.sort((a, b) =>
    a.user.username.localeCompare(b.user.username),
  );

  if (members.size === 0) {
    return replyCustom(message, {
      title: `🎙️ ${role.name} — Voice Status`,
      description: "No members in this role.",
      color: role.color || Colors.Blurple,
    });
  }

  // Split into in-voice and out-of-voice
  const inVoice: string[]  = [];
  const outVoice: string[] = [];

  for (const [, m] of members) {
    const vc = m.voice.channel;
    const name = `**${m.user.username}**${m.nickname ? ` *(${m.nickname})*` : ""}`;
    if (vc) {
      inVoice.push(`${name} · \`${vc.name}\``);
    } else {
      outVoice.push(`${name} · \`Out\``);
    }
  }

  const MAX_CHARS = 3600;
  const sections: string[] = [];
  let truncated = 0;
  let used = 0;

  if (inVoice.length > 0) {
    const header = `🎙️ **In Voice (${inVoice.length})**`;
    sections.push(header);
    used += header.length + 1;
    for (const line of inVoice) {
      if (used + line.length + 1 > MAX_CHARS) { truncated++; continue; }
      sections.push(line);
      used += line.length + 1;
    }
  }

  if (outVoice.length > 0) {
    const header = `\n🔇 **Out of Voice (${outVoice.length})**`;
    sections.push(header);
    used += header.length + 1;
    for (const line of outVoice) {
      if (used + line.length + 1 > MAX_CHARS) { truncated++; continue; }
      sections.push(line);
      used += line.length + 1;
    }
  }

  const description = sections.join("\n")
    + (truncated > 0 ? `\n\n*...and ${truncated} more members*` : "");

  await replyCustom(message, {
    title: `🎙️ ${role.name} — Voice Status (${members.size} member${members.size !== 1 ? "s" : ""})`,
    description,
    color: role.color || Colors.Blurple,
    footer: `🟢 In Voice: ${inVoice.length}  ·  🔴 Out: ${outVoice.length}`,
    timestamp: true,
  });
});
