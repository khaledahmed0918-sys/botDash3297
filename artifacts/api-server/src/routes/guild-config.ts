import { Router } from "express";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import { authMiddleware } from "../lib/auth.js";
import { csrfProtect } from "../middleware/security.js";
import { getClientByGuildAndUser, restartSubBotForGuild, getSubscriptionOwnerForGuild, updateGuildAssignment } from "../bot/subscriptionManager.js";
import { getGuildData, updateGuildData } from "../bot/data.js";
import { setupColorChannel, teardownColorChannel, sendReceptionMessage } from "../bot/events/guildEvents.js";
import { ActivityType } from "discord.js";
import fs from "fs";
import path from "path";
import https from "https";
import http from "http";

const DATA_DIR = process.env["DATA_DIR"] || path.join(process.cwd(), "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
function ensureUploads() { if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true }); }

function downloadUrl(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith("https") ? https : http;
    const file = fs.createWriteStream(destPath);
    proto.get(url, (resp) => {
      if (resp.statusCode && resp.statusCode >= 300 && resp.statusCode < 400 && resp.headers.location) {
        file.close();
        fs.unlink(destPath, () => {});
        downloadUrl(resp.headers.location!, destPath).then(resolve).catch(reject);
        return;
      }
      if (!resp.statusCode || resp.statusCode < 200 || resp.statusCode >= 300) {
        file.close();
        fs.unlink(destPath, () => {});
        reject(new Error(`HTTP ${resp.statusCode}`));
        return;
      }
      resp.pipe(file);
      file.on("finish", () => file.close(() => resolve()));
      file.on("error", (e) => { fs.unlink(destPath, () => {}); reject(e); });
    }).on("error", (e) => { fs.unlink(destPath, () => {}); reject(e); });
  });
}

function extFromMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

function extFromBuffer(buf: Buffer): string {
  if (buf[0] === 0x89 && buf[1] === 0x50) return "png";
  if (buf[0] === 0x47 && buf[1] === 0x49) return "gif";
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[6] === 0x57) return "webp";
  return "png";
}

const router = Router();
router.use(authMiddleware);

// ─── Subscription access control for all :guildId routes ─────────────────────
router.param("guildId", (req: Request, res: Response, next: NextFunction, gId: string) => {
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(403).json({ message: "Forbidden" }); return; }
  const botClient = getClientByGuildAndUser(userId, gId);
  if (!botClient) {
    res.status(403).json({ message: "ليس لديك اشتراك نشط يشمل هذا السيرفر" });
    return;
  }
  (req as any).botClient = botClient;
  next();
});

function guildId(req: any): string { return req.params["guildId"] as string; }

// ─── Full Guild Data (all settings) ──────────────────────────────────────────
router.get("/guilds/:guildId/full-data", (req, res) => {
  const id = guildId(req);
  const botClient = (req as any).botClient as import("discord.js").Client | undefined;
  const guild = botClient?.guilds.cache.get(id);
  const gd = getGuildData(id);
  const _subscriptionOwnerId = getSubscriptionOwnerForGuild(id);
  res.json({
    ...gd,
    _subscriptionOwnerId,
    _botInfo: botClient?.user ? {
      id: botClient.user.id,
      username: botClient.user.username,
      discriminator: botClient.user.discriminator,
      avatar: botClient.user.avatar,
      ping: Math.max(0, botClient.ws.ping),
    } : null,
    _guild: guild ? {
      id: guild.id, name: guild.name, icon: guild.icon,
      channels: guild.channels.cache
        .sort((a: any, b: any) => (a.rawPosition ?? a.position ?? 0) - (b.rawPosition ?? b.position ?? 0))
        .map((c: any) => ({
          id: c.id,
          name: c.name,
          type: c.type,
          parentId: c.parentId ?? null,
          position: c.rawPosition ?? c.position ?? 0,
        })),
      roles: guild.roles.cache
        .sort((a: any, b: any) => (b.position ?? 0) - (a.position ?? 0))
        .map((r: any) => ({ id: r.id, name: r.name, color: r.color, position: r.position ?? 0 })),
      emojis: guild.emojis.cache.map((e: any) => ({
        id: e.id, name: e.name, animated: e.animated,
        url: e.imageURL ? e.imageURL() : `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? "gif" : "png"}`,
      })),
    } : null,
  });
});

// ─── Protection Settings ──────────────────────────────────────────────────────
router.put("/guilds/:guildId/protection", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { toggleProtection, antispam, antilink, antibot, antigif, antiservera, antiservern, protectionExempt, protectionLogChannelId, bannedWords } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (toggleProtection !== undefined) updates.toggleProtection = !!toggleProtection;
  if (antispam !== undefined) updates.antispam = !!antispam;
  if (antilink !== undefined) updates.antilink = !!antilink;
  if (antibot !== undefined) updates.antibot = !!antibot;
  if (antigif !== undefined) updates.antigif = !!antigif;
  if (antiservera !== undefined) updates.antiservera = !!antiservera;
  if (antiservern !== undefined) updates.antiservern = !!antiservern;
  if (Array.isArray(protectionExempt)) updates.protectionExempt = protectionExempt.filter((v: any) => typeof v === "string");
  if (protectionLogChannelId !== undefined) updates.protectionLogChannelId = protectionLogChannelId || null;
  if (Array.isArray(bannedWords)) updates.bannedWords = bannedWords.filter((v: any) => typeof v === "string");
  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd });
});

// ─── Welcome Settings ─────────────────────────────────────────────────────────
router.put("/guilds/:guildId/welcome", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { welcomeEnabled, welcomeChannelId, welcomeMessage, welcomeImageUrl, welcomeImageEnabled, welcomeImageCoords, mergeImageWithMessage } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (welcomeEnabled !== undefined) updates.welcomeEnabled = !!welcomeEnabled;
  if (welcomeChannelId !== undefined) updates.welcomeChannelId = welcomeChannelId || null;
  if (welcomeMessage !== undefined) updates.welcomeMessage = String(welcomeMessage ?? "").slice(0, 2000) || null;
  if (welcomeImageUrl !== undefined) {
    const url = welcomeImageUrl || null;
    // reject raw base64 data URLs — images must be uploaded via /welcome-image-upload
    if (typeof url === "string" && url.startsWith("data:")) {
      res.status(400).json({ message: "استخدم رابط الصورة المرفوعة وليس base64 مباشرة" });
      return;
    }
    updates.welcomeImageUrl = url;
  }
  if (welcomeImageEnabled !== undefined) updates.welcomeImageEnabled = !!welcomeImageEnabled;
  if (mergeImageWithMessage !== undefined) updates.mergeImageWithMessage = !!mergeImageWithMessage;
  if (welcomeImageCoords && typeof welcomeImageCoords === "object") {
    const c = welcomeImageCoords as Record<string, any>;
    updates.welcomeImageCoords = {
      avatarX: Number(c.avatarX ?? 50),
      avatarY: Number(c.avatarY ?? 50),
      avatarSize: Number(c.avatarSize ?? 100),
      nameX: Number(c.nameX ?? 50),
      nameY: Number(c.nameY ?? 150),
      nameSize: c.nameSize !== undefined ? Number(c.nameSize) : 32,
      nameColor: typeof c.nameColor === "string" ? c.nameColor : "#ffffff",
      nameColorMode: typeof c.nameColorMode === "string" ? c.nameColorMode : "solid",
      nameGradientColors: Array.isArray(c.nameGradientColors) ? c.nameGradientColors.filter((v: any) => typeof v === "string").slice(0, 10) : ["#a855f7", "#6366f1"],
      nameGradientAngle: c.nameGradientAngle !== undefined ? Number(c.nameGradientAngle) : 90,
      textOverlays: Array.isArray(c.textOverlays) ? c.textOverlays.slice(0, 20).map((o: any) => ({
        id: typeof o.id === "string" ? o.id : "",
        text: typeof o.text === "string" ? o.text.slice(0, 200) : "",
        x: Number(o.x ?? 0), y: Number(o.y ?? 0),
        size: Number(o.size ?? 20),
        colorMode: typeof o.colorMode === "string" ? o.colorMode : "solid",
        color: typeof o.color === "string" ? o.color : "#ffffff",
        gradientColors: Array.isArray(o.gradientColors) ? o.gradientColors.filter((v: any) => typeof v === "string").slice(0, 10) : ["#a855f7", "#6366f1"],
        gradientAngle: Number(o.gradientAngle ?? 90),
        fontWeight: typeof o.fontWeight === "string" ? o.fontWeight : "normal",
      })) : [],
    };
  }
  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd });
});

// ─── Welcome Image Upload ──────────────────────────────────────────────────────
router.post(
  "/guilds/:guildId/welcome-image-upload",
  csrfProtect,
  express.raw({ limit: "8mb", type: ["application/octet-stream", "image/png", "image/jpeg", "image/gif", "image/webp"] }),
  async (req, res) => {
    const id = guildId(req);
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ message: "لم يتم إرسال بيانات الصورة" }); return;
    }
    ensureUploads();
    try {
      const ext = extFromBuffer(req.body);
      const rand = Math.floor(Math.random() * 1_000_000).toString().padStart(6, "0");
      const filename = `welcome-bg-${id}-${rand}.${ext}`;
      const imgPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(imgPath, req.body);
      updateGuildData(id, { welcomeImageUrl: `/api/uploads/${filename}`, welcomeImageEnabled: true });
      res.json({ ok: true, url: `/api/uploads/${filename}` });
    } catch (e: any) {
      res.status(500).json({ message: e?.message ?? "فشل رفع الصورة" });
    }
  }
);

// ─── Roles Config ─────────────────────────────────────────────────────────────
router.put("/guilds/:guildId/roles-config", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { muteRoleId, prisonRoleId, staffRoleId, hereRoleId, imageRoleId, screenRoleId, autoRoles, colorExempt } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (muteRoleId !== undefined) updates.muteRoleId = muteRoleId || null;
  if (prisonRoleId !== undefined) updates.prisonRoleId = prisonRoleId || null;
  if (staffRoleId !== undefined) updates.staffRoleId = staffRoleId || null;
  if (hereRoleId !== undefined) updates.hereRoleId = hereRoleId || null;
  if (imageRoleId !== undefined) updates.imageRoleId = imageRoleId || null;
  if (screenRoleId !== undefined) updates.screenRoleId = screenRoleId || null;
  if (Array.isArray(autoRoles)) updates.autoRoles = autoRoles.filter((v: any) => typeof v === "string");
  if (Array.isArray(colorExempt)) updates.colorExempt = colorExempt.filter((v: any) => typeof v === "string");
  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd });
});

// ─── Channels Config ──────────────────────────────────────────────────────────
router.put("/guilds/:guildId/channels-config", csrfProtect, (req, res) => {
  const id = guildId(req);
  const botClient = (req as any).botClient as import("discord.js").Client | undefined;
  const { logChannelId, muteLogChannelId, prisonLogChannelId, protectionLogChannelId, commandChannelId, colorChannelId, welcomeChannelId } = req.body as Record<string, any>;

  const oldGd = getGuildData(id);
  const oldColorChannelId = oldGd.colorChannelId ?? null;

  const updates: Record<string, any> = {};
  if (logChannelId !== undefined) updates.logChannelId = logChannelId || null;
  if (muteLogChannelId !== undefined) updates.muteLogChannelId = muteLogChannelId || null;
  if (prisonLogChannelId !== undefined) updates.prisonLogChannelId = prisonLogChannelId || null;
  if (protectionLogChannelId !== undefined) updates.protectionLogChannelId = protectionLogChannelId || null;
  if (commandChannelId !== undefined) updates.commandChannelId = commandChannelId || null;
  if (colorChannelId !== undefined) updates.colorChannelId = colorChannelId || null;
  if (welcomeChannelId !== undefined) updates.welcomeChannelId = welcomeChannelId || null;

  const gd = updateGuildData(id, updates);

  // ── Trigger color channel loop when colorChannelId changes ──
  if (colorChannelId !== undefined && botClient) {
    const newColorChannelId = gd.colorChannelId ?? null;
    if (oldColorChannelId !== newColorChannelId) {
      if (oldColorChannelId) teardownColorChannel(id, oldColorChannelId);
      if (newColorChannelId) {
        setupColorChannel(id, newColorChannelId, botClient);
      }
    }
  }

  res.json({ ok: true, data: gd });
});

// ─── Auto-Reactions ───────────────────────────────────────────────────────────
router.put("/guilds/:guildId/auto-react", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { autoReactChannels, autoReactEmojis } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (Array.isArray(autoReactChannels)) updates.autoReactChannels = autoReactChannels.filter((v: any) => typeof v === "string");
  if (Array.isArray(autoReactEmojis)) updates.autoReactEmojis = autoReactEmojis.filter((v: any) => typeof v === "string");
  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd });
});

// ─── Auto-Images (autoLines) ──────────────────────────────────────────────────
router.put("/guilds/:guildId/auto-images", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { autoLines } = req.body as Record<string, any>;
  if (!autoLines || typeof autoLines !== "object" || Array.isArray(autoLines)) {
    res.status(400).json({ message: "autoLines must be an object mapping channelId → imageUrl" });
    return;
  }
  const safe: Record<string, string> = {};
  for (const [k, v] of Object.entries(autoLines)) {
    if (typeof k === "string" && typeof v === "string") safe[k] = v.slice(0, 2000);
  }
  const gd = updateGuildData(id, { autoLines: safe });
  res.json({ ok: true, data: gd });
});

// ─── Auto-Image Upload (single image file → returns hosted URL) ───────────────
router.post(
  "/guilds/:guildId/auto-image-upload",
  csrfProtect,
  express.raw({ limit: "8mb", type: ["application/octet-stream", "image/png", "image/jpeg", "image/gif", "image/webp"] }),
  async (req, res) => {
    const id = guildId(req);
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ message: "لم يتم إرسال بيانات الصورة" });
      return;
    }
    ensureUploads();
    try {
      const ext = extFromBuffer(req.body);
      const rand = Math.floor(Math.random() * 1_000_000).toString().padStart(6, "0");
      const filename = `auto-image-${id}-${rand}.${ext}`;
      const imgPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(imgPath, req.body);
      res.json({ ok: true, url: `/api/uploads/${filename}` });
    } catch (e: any) {
      res.status(500).json({ message: e?.message ?? "فشل رفع الصورة" });
    }
  }
);

// ─── Image-Only Channels ──────────────────────────────────────────────────────
router.put("/guilds/:guildId/image-only", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { imageOnlyChannels } = req.body as Record<string, any>;
  if (!Array.isArray(imageOnlyChannels)) { res.status(400).json({ message: "imageOnlyChannels must be an array" }); return; }
  const gd = updateGuildData(id, { imageOnlyChannels: imageOnlyChannels.filter((v: any) => typeof v === "string") });
  res.json({ ok: true, data: gd });
});

// ─── Color System ─────────────────────────────────────────────────────────────
router.put("/guilds/:guildId/colors", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { colorSystemEnabled, colors, colorChannelId, colorImage } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (colorSystemEnabled !== undefined) updates.colorSystemEnabled = !!colorSystemEnabled;
  if (Array.isArray(colors)) {
    updates.colors = colors
      .filter((v: any) => v && typeof v === "object" && typeof v.roleId === "string" && typeof v.name === "string")
      .slice(0, 100)
      .map((v: any) => ({ roleId: String(v.roleId), name: String(v.name).slice(0, 100), hex: typeof v.hex === "string" ? v.hex.slice(0, 10) : "#99aab5" }));
  }
  if (colorChannelId !== undefined) updates.colorChannelId = colorChannelId || null;
  if (colorImage !== undefined) updates.colorImage = colorImage || null;
  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd });
});

// ─── Color Image Upload ────────────────────────────────────────────────────────
router.post(
  "/guilds/:guildId/color-image-upload",
  csrfProtect,
  express.raw({ limit: "8mb", type: ["application/octet-stream", "image/png", "image/jpeg", "image/gif", "image/webp"] }),
  async (req, res) => {
    const id = guildId(req);
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ message: "لم يتم إرسال بيانات الصورة" });
      return;
    }
    ensureUploads();
    try {
      const ext = extFromBuffer(req.body);
      const rand = Math.floor(Math.random() * 1_000_000).toString().padStart(6, "0");
      const filename = `color-image-${id}-${rand}.${ext}`;
      const imgPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(imgPath, req.body);
      res.json({ ok: true, url: `/api/uploads/${filename}` });
    } catch (e: any) {
      res.status(500).json({ message: e?.message ?? "فشل رفع الصورة" });
    }
  }
);

// ─── Tickets Settings ─────────────────────────────────────────────────────────
router.put("/guilds/:guildId/tickets", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { ticketSettings } = req.body as Record<string, any>;
  if (!ticketSettings || typeof ticketSettings !== "object") {
    res.status(400).json({ message: "ticketSettings required" }); return;
  }
  const current = getGuildData(id);
  const merged = { ...(current.ticketSettings ?? {}), ...ticketSettings };
  const gd = updateGuildData(id, { ticketSettings: merged });
  res.json({ ok: true, data: gd });
});

// ─── Ticket Image Upload ───────────────────────────────────────────────────────
router.post(
  "/guilds/:guildId/ticket-image-upload",
  csrfProtect,
  express.raw({ limit: "8mb", type: ["application/octet-stream", "image/png", "image/jpeg", "image/gif", "image/webp"] }),
  async (req, res) => {
    const id = guildId(req);
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ message: "لم يتم إرسال بيانات الصورة" }); return;
    }
    ensureUploads();
    try {
      const ext = extFromBuffer(req.body);
      const rand = Math.floor(Math.random() * 1_000_000).toString().padStart(6, "0");
      const filename = `ticket-image-${id}-${rand}.${ext}`;
      const imgPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(imgPath, req.body);
      const current = getGuildData(id);
      const merged = { ...(current.ticketSettings ?? {}), ticketImage: `/api/uploads/${filename}` };
      updateGuildData(id, { ticketSettings: merged });
      res.json({ ok: true, url: `/api/uploads/${filename}` });
    } catch (e: any) {
      res.status(500).json({ message: e?.message ?? "فشل رفع الصورة" });
    }
  }
);

// ─── Send Reception Message ────────────────────────────────────────────────────
router.post("/guilds/:guildId/send-reception-message", csrfProtect, async (req, res) => {
  const id = guildId(req);
  const botClient = (req as any).botClient as import("discord.js").Client | undefined;
  if (!botClient) {
    res.status(503).json({ message: "البوت غير متصل" }); return;
  }
  const result = await sendReceptionMessage(id, botClient);
  if (!result.ok) {
    res.status(400).json({ message: result.error ?? "فشل إرسال رسالة الاستقبال" }); return;
  }
  res.json({ ok: true });
});

// ─── Shortcuts ────────────────────────────────────────────────────────────────
router.put("/guilds/:guildId/shortcuts", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { shortcuts } = req.body as Record<string, any>;
  if (!shortcuts || typeof shortcuts !== "object") {
    res.status(400).json({ message: "shortcuts required" }); return;
  }
  const current = getGuildData(id);
  const existing = current.shortcuts ?? {};
  // Preserve special permission/disable keys from existing shortcuts
  const preserved: Record<string, any> = {};
  for (const [k, v] of Object.entries(existing)) {
    if (k.startsWith("_")) preserved[k] = v;
  }
  const safe: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(shortcuts)) {
    if (typeof k === "string" && !k.startsWith("_") && Array.isArray(v)) {
      safe[k] = v.filter((s: any) => typeof s === "string").slice(0, 50);
    }
  }
  const merged = { ...preserved, ...safe };
  const gd = updateGuildData(id, { shortcuts: merged });
  res.json({ ok: true, data: gd });
});

// ─── Member Lookup ────────────────────────────────────────────────────────────
router.get("/guilds/:guildId/member/:userId", async (req, res) => {
  const id = guildId(req);
  const { userId } = req.params as Record<string, string>;
  const client = (req as any).botClient;
  try {
    const guild = client?.guilds.cache.get(id);
    if (guild) {
      const member = await guild.members.fetch(userId).catch(() => null);
      if (member) {
        res.json({
          id: member.id,
          username: member.user.username,
          displayName: member.displayName,
          nickname: member.nickname,
          avatar: member.user.avatar,
          guildAvatar: member.avatar,
          bot: member.user.bot,
        }); return;
      }
      const user = await client.users.fetch(userId).catch(() => null);
      if (user) {
        res.json({ id: user.id, username: user.username, displayName: user.username, avatar: user.avatar, guildAvatar: null, bot: user.bot });
        return;
      }
    }
    res.json({ id: userId, username: null, displayName: null, avatar: null, guildAvatar: null, bot: false });
  } catch {
    res.json({ id: userId, username: null, displayName: null, avatar: null, guildAvatar: null, bot: false });
  }
});

// ─── Owners ───────────────────────────────────────────────────────────────────
router.put("/guilds/:guildId/owners", csrfProtect, (req, res) => {
  const id = guildId(req);
  const currentUserId = (req as any).discordUser?.userId as string | undefined;
  const subOwnerId = getSubscriptionOwnerForGuild(id);
  if (subOwnerId && currentUserId !== subOwnerId) {
    res.status(403).json({ message: "فقط صاحب الاشتراك يمكنه تعديل قائمة المسؤولين." });
    return;
  }
  const { owners } = req.body as Record<string, any>;
  if (!Array.isArray(owners)) { res.status(400).json({ message: "owners must be an array" }); return; }
  const gd = updateGuildData(id, { owners: owners.filter((v: any) => typeof v === "string").slice(0, 50) });
  res.json({ ok: true, data: gd });
});

// ─── React-to-Role ────────────────────────────────────────────────────────────
router.put("/guilds/:guildId/react-roles", csrfProtect, async (req, res) => {
  const id = guildId(req);
  const { reactRoles, reactRoleChannels } = req.body as Record<string, any>;
  if (!reactRoles || typeof reactRoles !== "object") {
    res.status(400).json({ message: "reactRoles must be an object" }); return;
  }

  // Snapshot old data for diff
  const oldGd = getGuildData(id);
  const oldReactRoles = (oldGd.reactRoles ?? {}) as Record<string, Record<string, string[]>>;
  const oldChannels = ((oldGd as any).reactRoleChannels ?? {}) as Record<string, string>;

  const safe: Record<string, Record<string, string[]>> = {};
  for (const [msgId, emojiMap] of Object.entries(reactRoles)) {
    if (typeof msgId !== "string" || !emojiMap || typeof emojiMap !== "object") continue;
    safe[msgId] = {};
    for (const [emoji, roleIds] of Object.entries(emojiMap as Record<string, any>)) {
      if (typeof emoji === "string" && Array.isArray(roleIds)) {
        safe[msgId][emoji] = roleIds.filter((r: any) => typeof r === "string");
      }
    }
  }

  const safeChannels: Record<string, string> = {};
  if (reactRoleChannels && typeof reactRoleChannels === "object") {
    for (const [msgId, chId] of Object.entries(reactRoleChannels)) {
      if (typeof msgId === "string" && typeof chId === "string" && chId) {
        safeChannels[msgId] = chId;
      }
    }
  }

  updateGuildData(id, { reactRoles: safe, reactRoleChannels: safeChannels } as any);
  res.json({ ok: true });

  // Sync reactions (fire-and-forget)
  void (async () => {
    try {
      const botClient = (req as any).botClient as import("discord.js").Client | undefined;
      if (!botClient?.user) return;
      const guild = botClient.guilds.cache.get(id);
      if (!guild) return;

      const allMsgIds = new Set([...Object.keys(oldReactRoles), ...Object.keys(safe)]);
      for (const msgId of allMsgIds) {
        const channelId = safeChannels[msgId] ?? oldChannels[msgId];
        if (!channelId) continue;
        const channel = guild.channels.cache.get(channelId);
        if (!channel?.isTextBased()) continue;

        const oldMap = oldReactRoles[msgId] ?? {};
        const newMap = safe[msgId] ?? {};
        const oldKeys = new Set(Object.keys(oldMap));
        const newKeys = new Set(Object.keys(newMap));

        // Skip if no changes
        const changed = [...oldKeys].some(k => !newKeys.has(k)) || [...newKeys].some(k => !oldKeys.has(k));
        if (!changed) continue;

        const message = await (channel as import("discord.js").TextChannel).messages.fetch(msgId).catch(() => null);
        if (!message) continue;

        // Add new reactions
        for (const emojiKey of newKeys) {
          if (oldKeys.has(emojiKey)) continue;
          let emojiResolvable: any = emojiKey;
          if (/^\d+$/.test(emojiKey)) {
            const ce = guild.emojis.cache.get(emojiKey);
            if (!ce) continue;
            emojiResolvable = ce;
          }
          await message.react(emojiResolvable).catch(() => null);
        }

        // Remove deleted reactions (bot's only)
        for (const emojiKey of oldKeys) {
          if (newKeys.has(emojiKey)) continue;
          const reaction = message.reactions.cache.find((r: any) =>
            r.emoji.id === emojiKey || r.emoji.name === emojiKey
          );
          if (reaction && botClient.user) {
            await reaction.users.remove(botClient.user.id).catch(() => null);
          }
        }
      }
    } catch { /* ignore */ }
  })();
});

// ─── Fetch Message Preview ────────────────────────────────────────────────────
router.get("/guilds/:guildId/message/:channelId/:messageId", async (req, res) => {
  const id = guildId(req);
  const { channelId, messageId } = req.params as { channelId: string; messageId: string };
  const botClient = (req as any).botClient as import("discord.js").Client | undefined;
  if (!botClient) { res.status(503).json({ message: "البوت غير متصل" }); return; }
  const guild = botClient.guilds.cache.get(id);
  if (!guild) { res.status(404).json({ message: "السيرفر غير موجود" }); return; }
  const channel = guild.channels.cache.get(channelId);
  if (!channel?.isTextBased()) { res.status(404).json({ message: "القناة غير موجودة" }); return; }
  try {
    const message = await (channel as import("discord.js").TextChannel).messages.fetch(messageId);
    const member = message.member;
    res.json({
      id: message.id,
      content: message.content || null,
      authorName: member?.displayName ?? message.author.username,
      authorAvatar: message.author.displayAvatarURL({ size: 64, extension: "png" }),
      authorColor: member?.roles.highest.color
        ? `#${member.roles.highest.color.toString(16).padStart(6, "0")}`
        : "#c9cdfb",
      embeds: message.embeds.map(e => ({
        title: e.title ?? null,
        description: e.description ?? null,
        color: e.color ?? null,
        image: e.image?.url ?? null,
        thumbnail: e.thumbnail?.url ?? null,
        fields: e.fields ?? [],
        footer: e.footer?.text ?? null,
        author: e.author?.name ?? null,
      })),
      attachments: [...message.attachments.values()].map(a => ({
        url: a.url, name: a.name, contentType: a.contentType ?? null,
      })),
      createdAt: message.createdAt.toISOString(),
    });
  } catch {
    res.status(404).json({ message: "الرسالة غير موجودة — تأكد أن البوت في القناة والمعرف صحيح" });
  }
});

// ─── Commands Permissions ─────────────────────────────────────────────────────
router.get("/guilds/:guildId/commands-permissions", (req, res) => {
  const id = guildId(req);
  const gd = getGuildData(id);
  const shortcuts = gd.shortcuts ?? {};
  const result: Record<string, { aliases: string[]; allowedRoles: string[]; allowedUsers: string[]; enabled: boolean }> = {};
  const allKeys = Object.keys(shortcuts);
  const cmdNames = new Set<string>();
  for (const key of allKeys) {
    if (key.startsWith("_allow_roles_")) cmdNames.add(key.slice("_allow_roles_".length));
    else if (key.startsWith("_allow_users_")) cmdNames.add(key.slice("_allow_users_".length));
    else cmdNames.add(key);
  }
  for (const cmd of cmdNames) {
    const aliases = Array.isArray(shortcuts[cmd]) ? (shortcuts[cmd] as string[]) : [];
    const allowedRoles = Array.isArray(shortcuts[`_allow_roles_${cmd}`]) ? (shortcuts[`_allow_roles_${cmd}`] as string[]) : [];
    const allowedUsers = Array.isArray(shortcuts[`_allow_users_${cmd}`]) ? (shortcuts[`_allow_users_${cmd}`] as string[]) : [];
    const disabled = shortcuts[`_disabled_${cmd}`] === true;
    result[cmd] = { aliases, allowedRoles, allowedUsers, enabled: !disabled };
  }
  res.json({ commands: result });
});

router.put("/guilds/:guildId/commands-permissions", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { command, aliases, allowedRoles, allowedUsers, enabled } = req.body as Record<string, any>;
  if (!command || typeof command !== "string") { res.status(400).json({ message: "command required" }); return; }
  const gd = getGuildData(id);
  const shortcuts = { ...(gd.shortcuts ?? {}) };
  if (Array.isArray(aliases)) shortcuts[command] = aliases.filter((s: any) => typeof s === "string").slice(0, 50) as any;
  if (Array.isArray(allowedRoles)) shortcuts[`_allow_roles_${command}`] = allowedRoles.filter((s: any) => typeof s === "string") as any;
  if (Array.isArray(allowedUsers)) shortcuts[`_allow_users_${command}`] = allowedUsers.filter((s: any) => typeof s === "string") as any;
  if (enabled !== undefined) {
    if (enabled) delete shortcuts[`_disabled_${command}`];
    else shortcuts[`_disabled_${command}`] = true as any;
  }
  const updated = updateGuildData(id, { shortcuts });
  res.json({ ok: true, data: updated });
});

// ─── Bot Settings (prefix, status, activity) ─────────────────────────────────
router.put("/guilds/:guildId/bot-settings", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { prefix, botActivityText, botActivityType, botStatus } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (typeof prefix === "string" && prefix.trim().length > 0) updates.prefix = prefix.trim().slice(0, 5);
  if (typeof botActivityText === "string") updates.botActivityText = botActivityText.slice(0, 128);
  if (botActivityType !== undefined) updates.botActivityType = Number(botActivityType) || 0;
  if (typeof botStatus === "string" && ["online","idle","dnd","invisible"].includes(botStatus)) updates.botStatus = botStatus;

  const gd = updateGuildData(id, updates);

  const client = (req as any).botClient;
  if (client?.user) {
    if (updates.botStatus) client.user.setStatus(updates.botStatus).catch(() => {});
    if (updates.botActivityText !== undefined) {
      const activityText = updates.botActivityText || null;
      if (activityText) client.user.setActivity(activityText, { type: updates.botActivityType ?? 0 }).catch(() => {});
      else client.user.setActivity(null).catch(() => {});
    }
  }

  res.json({ ok: true, data: gd });
});

// ─── General settings (prefix, embed, commandChannel) ────────────────────────
router.put("/guilds/:guildId/general", csrfProtect, (req, res) => {
  const id = guildId(req);
  const { prefix, embedMode, commandChannelId } = req.body as Record<string, any>;
  const updates: Record<string, any> = {};
  if (prefix !== undefined) updates.prefix = String(prefix ?? "").slice(0, 10);
  if (embedMode !== undefined) updates.embedMode = !!embedMode;
  if (commandChannelId !== undefined) updates.commandChannelId = commandChannelId || null;
  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd });
});

// ─── Bot Settings (GET) ──────────────────────────────────────────────────────
router.get("/guilds/:guildId/bot-settings", (req, res) => {
  const id = guildId(req);
  const botClient = (req as any).botClient as import("discord.js").Client | undefined;
  const gd = getGuildData(id);
  res.json({
    prefix: gd.prefix ?? "!",
    botActivityText: gd.botActivityText ?? "",
    botActivityType: gd.botActivityType ?? 0,
    botStatus: gd.botStatus ?? "online",
    botUsername: gd.botUsername ?? botClient?.user?.username ?? "",
    botAvatarPath: gd.botAvatarPath ? `/api/uploads/${path.basename(gd.botAvatarPath)}` : null,
    botBannerPath: gd.botBannerPath ? `/api/uploads/${path.basename(gd.botBannerPath)}` : null,
  });
});

// ─── Bot Settings (PUT) — save + apply to Discord ────────────────────────────
router.put("/guilds/:guildId/bot-settings", csrfProtect, async (req, res) => {
  const id = guildId(req);
  const botClient = (req as any).botClient as import("discord.js").Client | undefined;
  const { prefix, botActivityText, botActivityType, botStatus, botUsername } = req.body as Record<string, any>;

  const updates: Record<string, any> = {};
  if (prefix !== undefined) updates.prefix = String(prefix ?? "").slice(0, 10) || "!";
  if (botActivityText !== undefined) updates.botActivityText = String(botActivityText ?? "").slice(0, 128);
  if (botActivityType !== undefined) updates.botActivityType = Number(botActivityType);
  if (botStatus !== undefined) updates.botStatus = String(botStatus);
  if (botUsername !== undefined) updates.botUsername = String(botUsername ?? "").slice(0, 32);

  const warnings: string[] = [];

  if (botClient?.user) {
    const status = (updates.botStatus ?? "online") as "online" | "idle" | "dnd" | "invisible";
    const actType = Number(updates.botActivityType ?? 0);
    const actText = String(updates.botActivityText ?? "");

    try {
      botClient.user.setPresence({
        status,
        activities: actText ? [{
          name: actText,
          type: actType as ActivityType,
          ...(actType === ActivityType.Streaming ? { url: "https://twitch.tv" } : {}),
        }] : [],
      });
    } catch { warnings.push("presence"); }

    if (updates.botUsername && updates.botUsername !== botClient.user.username) {
      try {
        await botClient.user.setUsername(updates.botUsername);
      } catch {
        warnings.push("username_rate_limited");
      }
    }
  }

  const gd = updateGuildData(id, updates);
  res.json({ ok: true, data: gd, warnings });
});

// ─── Bot Avatar Upload/URL ────────────────────────────────────────────────────
router.post(
  "/guilds/:guildId/bot-avatar",
  csrfProtect,
  express.raw({ limit: "4mb", type: ["application/octet-stream", "image/png", "image/jpeg", "image/gif", "image/webp"] }),
  async (req, res) => {
    const id = guildId(req);
    const botClient = (req as any).botClient as import("discord.js").Client | undefined;
    ensureUploads();

    let imgPath: string | null = null;
    const warnings: string[] = [];

    try {
      if (Buffer.isBuffer(req.body) && req.body.length > 0) {
        const ext = extFromBuffer(req.body);
        imgPath = path.join(UPLOADS_DIR, `${id}-bot-avatar.${ext}`);
        fs.writeFileSync(imgPath, req.body);
      } else {
        const body = req.body as Record<string, any>;
        const url = body?.url as string | undefined;
        if (!url) { res.status(400).json({ message: "url required or send binary body" }); return; }
        imgPath = path.join(UPLOADS_DIR, `${id}-bot-avatar.png`);
        await downloadUrl(url, imgPath);
      }

      if (imgPath && botClient?.user) {
        try {
          const buf = fs.readFileSync(imgPath);
          await botClient.user.setAvatar(buf);
        } catch { warnings.push("discord_avatar"); }
      }

      if (imgPath) updateGuildData(id, { botAvatarPath: imgPath });
      res.json({ ok: true, url: imgPath ? `/api/uploads/${path.basename(imgPath)}` : null, warnings });
    } catch (e: any) {
      res.status(500).json({ message: e?.message ?? "Failed to save avatar" });
    }
  }
);

// ─── Bot Banner Upload/URL ────────────────────────────────────────────────────
router.post(
  "/guilds/:guildId/bot-banner",
  csrfProtect,
  express.raw({ limit: "4mb", type: ["application/octet-stream", "image/png", "image/jpeg", "image/gif", "image/webp"] }),
  async (req, res) => {
    const id = guildId(req);
    const botClient = (req as any).botClient as import("discord.js").Client | undefined;
    ensureUploads();

    let imgPath: string | null = null;
    const warnings: string[] = [];

    try {
      if (Buffer.isBuffer(req.body) && req.body.length > 0) {
        const ext = extFromBuffer(req.body);
        imgPath = path.join(UPLOADS_DIR, `${id}-bot-banner.${ext}`);
        fs.writeFileSync(imgPath, req.body);
      } else {
        const body = req.body as Record<string, any>;
        const url = body?.url as string | undefined;
        if (!url) { res.status(400).json({ message: "url required or send binary body" }); return; }
        imgPath = path.join(UPLOADS_DIR, `${id}-bot-banner.png`);
        await downloadUrl(url, imgPath);
      }

      if (imgPath && botClient?.user) {
        try {
          await (botClient.user as any).setBanner(fs.readFileSync(imgPath));
        } catch { warnings.push("discord_banner"); }
      }

      if (imgPath) updateGuildData(id, { botBannerPath: imgPath });
      res.json({ ok: true, url: imgPath ? `/api/uploads/${path.basename(imgPath)}` : null, warnings });
    } catch (e: any) {
      res.status(500).json({ message: e?.message ?? "Failed to save banner" });
    }
  }
);

// ─── Bot Restart ───────────────────────────────────────────────────────────────
router.post("/guilds/:guildId/bot-restart", csrfProtect, async (req, res) => {
  const id = guildId(req);
  const userId = (req as any).discordUser?.userId as string | undefined;
  if (!userId) { res.status(403).json({ message: "Forbidden" }); return; }
  const ok = await restartSubBotForGuild(userId, id);
  if (ok) {
    res.json({ ok: true, message: "Bot restarted successfully" });
  } else {
    res.status(500).json({ ok: false, message: "Failed to restart bot" });
  }
});

export default router;
