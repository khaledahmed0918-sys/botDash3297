import { Router } from "express";
import cookieParser from "cookie-parser";
import {
  generateDiscordToken,
  verifyDiscordToken,
  getSessionsFromCookie,
  getActiveUserId,
  getDiscordOAuthUrl,
  exchangeDiscordCode,
  fetchDiscordUser,
  getRedirectUri,
  authMiddleware,
  COOKIE_OPTIONS,
} from "../lib/auth.js";
import { authRateLimit, strictRateLimit, csrfProtect } from "../middleware/security.js";

const router = Router();
router.use(cookieParser());

// ─── Discord OAuth2 Initiation ───────────────────────────────────────────────
router.get("/auth/discord", authRateLimit, (req, res) => {
  const redirectUri = getRedirectUri(req);
  const state = Math.random().toString(36).slice(2);
  res.cookie("oauth_state", state, { ...COOKIE_OPTIONS, maxAge: 10 * 60 * 1000 });
  const url = getDiscordOAuthUrl(redirectUri, state);
  res.redirect(url);
});

// ─── Discord OAuth2 Callback ─────────────────────────────────────────────────
router.get("/auth/discord/callback", async (req, res) => {
  try {
    const { code, state } = req.query as { code?: string; state?: string };
    const storedState = req.cookies?.["oauth_state"];

    if (!code) {
      res.redirect("/?error=no_code");
      return;
    }

    if (state && storedState && state !== storedState) {
      res.redirect("/?error=invalid_state");
      return;
    }

    res.clearCookie("oauth_state");

    const redirectUri = getRedirectUri(req);
    const tokens = await exchangeDiscordCode(code, redirectUri);
    if (!tokens) {
      res.redirect("/?error=token_exchange_failed");
      return;
    }

    const discordUser = await fetchDiscordUser(tokens.accessToken);
    if (!discordUser) {
      res.redirect("/?error=fetch_user_failed");
      return;
    }

    discordUser.refreshToken = tokens.refreshToken;

    const jwtToken = generateDiscordToken(discordUser);

    const existingSessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
    const filteredSessions = existingSessions.filter(s => s.userId !== discordUser.id);
    filteredSessions.push({ userId: discordUser.id, token: jwtToken });

    res.cookie("discord_sessions", JSON.stringify(filteredSessions), COOKIE_OPTIONS);
    res.cookie("discord_active", discordUser.id, COOKIE_OPTIONS);

    res.redirect("/subscriptions");
  } catch (err) {
    req.log.error({ err }, "Discord OAuth callback error");
    res.redirect("/?error=internal");
  }
});

// ─── Get Current User ─────────────────────────────────────────────────────────
router.get("/auth/me", (req, res) => {
  try {
    const sessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
    const activeUserId = getActiveUserId(req.cookies?.["discord_active"]);

    if (!sessions.length || !activeUserId) {
      res.json({ authenticated: false });
      return;
    }

    const activeSession = sessions.find(s => s.userId === activeUserId);
    if (!activeSession) {
      res.json({ authenticated: false });
      return;
    }

    const payload = verifyDiscordToken(activeSession.token);
    if (!payload) {
      res.json({ authenticated: false });
      return;
    }

    res.json({
      authenticated: true,
      userId: payload.userId,
      username: payload.username,
      discriminator: payload.discriminator,
      avatar: payload.avatar,
      email: payload.email,
    });
  } catch {
    res.json({ authenticated: false });
  }
});

// ─── Get All Logged-in Accounts ───────────────────────────────────────────────
router.get("/auth/accounts", (req, res) => {
  const sessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
  const activeUserId = getActiveUserId(req.cookies?.["discord_active"]);

  const accounts = sessions
    .map(s => {
      const payload = verifyDiscordToken(s.token);
      if (!payload) return null;
      return {
        userId: payload.userId,
        username: payload.username,
        discriminator: payload.discriminator,
        avatar: payload.avatar,
        isActive: s.userId === activeUserId,
      };
    })
    .filter(Boolean);

  res.json({ accounts });
});

// ─── Switch Active Account ────────────────────────────────────────────────────
router.post("/auth/switch", csrfProtect, (req, res) => {
  const { userId } = req.body as { userId?: string };
  if (!userId) {
    res.status(400).json({ message: "userId required" });
    return;
  }

  const sessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
  const session = sessions.find(s => s.userId === userId);
  if (!session) {
    res.status(404).json({ message: "Account not found" });
    return;
  }

  const payload = verifyDiscordToken(session.token);
  if (!payload) {
    res.status(401).json({ message: "Session expired" });
    return;
  }

  res.cookie("discord_active", userId, COOKIE_OPTIONS);
  res.json({
    ok: true,
    userId: payload.userId,
    username: payload.username,
    discriminator: payload.discriminator,
    avatar: payload.avatar,
  });
});

// ─── Logout Current Account ───────────────────────────────────────────────────
router.post("/auth/logout", csrfProtect, (req, res) => {
  const sessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
  const activeUserId = getActiveUserId(req.cookies?.["discord_active"]);

  const remaining = sessions.filter(s => s.userId !== activeUserId);

  if (remaining.length === 0) {
    res.clearCookie("discord_sessions", { path: "/" });
    res.clearCookie("discord_active", { path: "/" });
  } else {
    res.cookie("discord_sessions", JSON.stringify(remaining), COOKIE_OPTIONS);
    res.cookie("discord_active", remaining[0]!.userId, COOKIE_OPTIONS);
  }

  res.json({ ok: true, remainingAccounts: remaining.length });
});

// ─── Logout Specific Account ─────────────────────────────────────────────────
router.post("/auth/logout/:userId", csrfProtect, (req, res) => {
  const { userId } = req.params;
  const sessions = getSessionsFromCookie(req.cookies?.["discord_sessions"]);
  const activeUserId = getActiveUserId(req.cookies?.["discord_active"]);

  const remaining = sessions.filter(s => s.userId !== userId);

  if (remaining.length === 0) {
    res.clearCookie("discord_sessions", { path: "/" });
    res.clearCookie("discord_active", { path: "/" });
  } else {
    res.cookie("discord_sessions", JSON.stringify(remaining), COOKIE_OPTIONS);
    if (activeUserId === userId) {
      res.cookie("discord_active", remaining[0]!.userId, COOKIE_OPTIONS);
    }
  }

  res.json({ ok: true });
});

// ─── Add Another Account (re-auth) ───────────────────────────────────────────
router.get("/auth/add-account", authRateLimit, (req, res) => {
  const redirectUri = getRedirectUri(req);
  const state = Math.random().toString(36).slice(2);
  res.cookie("oauth_state", state, { ...COOKIE_OPTIONS, maxAge: 10 * 60 * 1000 });
  const url = getDiscordOAuthUrl(redirectUri, state);
  res.redirect(url + "&prompt=consent");
});

export default router;
