import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

const JWT_SECRET = process.env["SESSION_SECRET"] ?? "jwt-secret-fallback";

export interface DiscordUser {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  email?: string;
  guilds?: DiscordGuild[];
  accessToken: string;
  refreshToken?: string;
}

export interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
}

export interface SessionPayload {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  email?: string;
  accessToken: string;
  refreshToken?: string;
  iat?: number;
  exp?: number;
}

export function generateDiscordToken(user: DiscordUser): string {
  const payload: SessionPayload = {
    userId: user.id,
    username: user.username,
    discriminator: user.discriminator,
    avatar: user.avatar,
    email: user.email,
    accessToken: user.accessToken,
    refreshToken: user.refreshToken,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

export function verifyDiscordToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export function getSessionsFromCookie(cookieValue: string | undefined): Array<{ userId: string; token: string }> {
  if (!cookieValue) return [];
  try {
    const parsed = JSON.parse(cookieValue);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(s => s && typeof s.userId === "string" && typeof s.token === "string");
  } catch {
    return [];
  }
}

export function getActiveUserId(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  return cookieValue;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const sessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
  const activeUserId = getActiveUserId(req.cookies?.["discord_active"]);

  if (!sessions.length || !activeUserId) {
    const auth = req.headers.authorization;
    if (auth?.startsWith("Bearer ")) {
      const token = auth.slice(7);
      const payload = verifyDiscordToken(token);
      if (payload) {
        (req as any).discordUser = payload;
        next();
        return;
      }
    }
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const activeSession = sessions.find(s => s.userId === activeUserId);
  if (!activeSession) {
    res.status(401).json({ message: "No active session" });
    return;
  }

  const payload = verifyDiscordToken(activeSession.token);
  if (!payload) {
    res.status(401).json({ message: "Session expired" });
    return;
  }

  (req as any).discordUser = payload;
  next();
}

export function getDiscordOAuthUrl(redirectUri: string, state?: string): string {
  const params = new URLSearchParams({
    client_id: process.env["DISCORD_CLIENT_ID"] ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "identify email guilds",
    prompt: "none",
  });
  if (state) params.set("state", state);
  return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
}

export async function exchangeDiscordCode(code: string, redirectUri: string): Promise<{ accessToken: string; refreshToken: string } | null> {
  const clientId = process.env["DISCORD_CLIENT_ID"] ?? "";
  const clientSecret = process.env["DISCORD_CLIENT_SECRET"] ?? "";

  const response = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }).toString(),
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json() as { access_token: string; refresh_token: string };
  return { accessToken: data.access_token, refreshToken: data.refresh_token };
}

export async function fetchDiscordUser(accessToken: string): Promise<DiscordUser | null> {
  const userRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!userRes.ok) return null;
  const user = await userRes.json() as { id: string; username: string; discriminator: string; avatar: string | null; email?: string };

  const guildsRes = await fetch("https://discord.com/api/users/@me/guilds", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  let guilds: DiscordGuild[] = [];
  if (guildsRes.ok) {
    guilds = await guildsRes.json() as DiscordGuild[];
  }

  return {
    id: user.id,
    username: user.username,
    discriminator: user.discriminator,
    avatar: user.avatar,
    email: user.email,
    guilds,
    accessToken,
  };
}

export function getRedirectUri(req: Request): string {
  const domains = process.env["REPLIT_DOMAINS"];
  const devDomain = process.env["REPLIT_DEV_DOMAIN"];

  if (domains) {
    const firstDomain = domains.split(",")[0]!.trim();
    return `https://${firstDomain}/api/auth/discord/callback`;
  }
  if (devDomain) {
    return `https://${devDomain}/api/auth/discord/callback`;
  }
  const host = req.headers.host ?? "localhost";
  const proto = req.headers["x-forwarded-proto"] ?? "http";
  return `${proto}://${host}/api/auth/discord/callback`;
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax" as const,
  maxAge: 30 * 24 * 60 * 60 * 1000,
  path: "/",
};
