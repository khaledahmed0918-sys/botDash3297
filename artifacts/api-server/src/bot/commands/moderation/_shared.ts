import { client } from "../../client.js";
import { getGuildData, getUserData, saveUserData } from "../../data.js";

export const muteTimers = new Map<string, NodeJS.Timeout>();
export const prisonTimers = new Map<string, NodeJS.Timeout>();

export async function releasePrison(guildId: string, userId: string): Promise<void> {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return;

  const gd = getGuildData(guildId);
  if (gd.prisonRoleId) {
    await member.roles.remove(gd.prisonRoleId).catch(() => null);
  }

  const userData = getUserData(userId);
  if (userData.savedRoles?.length) {
    for (const roleId of userData.savedRoles) {
      const role = guild.roles.cache.get(roleId);
      if (role) await member.roles.add(role).catch(() => null);
    }
  }
  userData.savedRoles = undefined;
  userData.prisonUntil = undefined;
  userData.prisonGuildId = undefined;
  userData.prisonReason = undefined;
  saveUserData(userId, userData);
  prisonTimers.delete(`${guildId}:${userId}`);
}

export async function releaseMute(guildId: string, userId: string): Promise<void> {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;
  const gd = getGuildData(guildId);
  if (!gd.muteRoleId) return;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member) {
    await member.roles.remove(gd.muteRoleId).catch(() => null);
  }
  const userData = getUserData(userId);
  userData.muteUntil = undefined;
  userData.muteGuildId = undefined;
  saveUserData(userId, userData);
  muteTimers.delete(`${guildId}:${userId}`);
}

export async function setupMuteTimers(): Promise<void> {
  for (const guild of client.guilds.cache.values()) {
    const members = await guild.members.fetch().catch(() => null);
    if (!members) continue;
    for (const [, member] of members) {
      const userData = getUserData(member.id);

      // Restore prison timers
      if (userData.prisonUntil && userData.prisonGuildId === guild.id) {
        const remaining = new Date(userData.prisonUntil).getTime() - Date.now();
        if (remaining <= 0) {
          await releasePrison(guild.id, member.id).catch(() => null);
        } else {
          const timer = setTimeout(() => releasePrison(guild.id, member.id).catch(() => null), remaining);
          prisonTimers.set(`${guild.id}:${member.id}`, timer);
        }
      }

      // Restore mute timers
      if (userData.muteUntil && userData.muteGuildId === guild.id) {
        const remaining = new Date(userData.muteUntil).getTime() - Date.now();
        if (remaining <= 0) {
          await releaseMute(guild.id, member.id).catch(() => null);
        } else {
          const timer = setTimeout(() => releaseMute(guild.id, member.id).catch(() => null), remaining);
          muteTimers.set(`${guild.id}:${member.id}`, timer);
        }
      }
    }
  }
}
