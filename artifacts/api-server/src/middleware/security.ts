import { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { randomBytes } from "crypto";

// ─── Helmet Security Headers ─────────────────────────────────────────────────
export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https://cdn.discordapp.com", "https://i.imgur.com"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 60 * 60 * 24 * 365,
    includeSubDomains: true,
    preload: true,
  },
});

// ─── CORS Allowed Origins ────────────────────────────────────────────────────
function getAllowedOrigins(): Set<string> {
  const domains = (process.env["REPLIT_DOMAINS"] ?? "").split(",").filter(Boolean);
  const devDomain = process.env["REPLIT_DEV_DOMAIN"] ?? "";
  const set = new Set<string>();
  for (const d of [...domains, devDomain]) {
    const trimmed = d.trim();
    if (trimmed) {
      set.add(`https://${trimmed}`);
      set.add(`http://${trimmed}`);
    }
  }
  set.add("http://localhost");
  set.add("http://localhost:80");
  return set;
}

export function corsOriginValidator(origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void): void {
  if (!origin) { callback(null, true); return; }
  const allowed = getAllowedOrigins();
  if (allowed.has(origin)) { callback(null, true); return; }
  callback(new Error(`CORS: Origin not allowed: ${origin}`), false);
}

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const windowMs = 15 * 60 * 1000;

export const authRateLimit = rateLimit({
  windowMs,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many auth requests, please try again later." },
  skipSuccessfulRequests: false,
});

export const apiRateLimit = rateLimit({
  windowMs,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please slow down." },
  skip: (req) => req.method === "GET",
});

export const strictRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, please wait before trying again." },
});

// ─── CSRF Double-Submit Cookie ────────────────────────────────────────────────
const CSRF_HEADER = "x-csrf-token";
const CSRF_COOKIE = "csrf_token";
const CSRF_SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function csrfIssue(req: Request, res: Response, next: NextFunction): void {
  if (!req.cookies?.[CSRF_COOKIE]) {
    const token = randomBytes(32).toString("hex");
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    });
  }
  next();
}

export function csrfProtect(req: Request, res: Response, next: NextFunction): void {
  if (CSRF_SAFE_METHODS.has(req.method)) { next(); return; }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers[CSRF_HEADER];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    res.status(403).json({ error: "CSRF validation failed." });
    return;
  }
  next();
}

// ─── Origin Validation ────────────────────────────────────────────────────────
export function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers["origin"];
  const referer = req.headers["referer"];

  if (CSRF_SAFE_METHODS.has(req.method)) { next(); return; }

  if (!origin && !referer) { next(); return; }

  const allowed = getAllowedOrigins();
  const check = origin ?? (referer ? new URL(referer).origin : "");
  if (!check || allowed.has(check)) { next(); return; }

  res.status(403).json({ error: "Origin not allowed." });
}

// ─── Input Sanitization ──────────────────────────────────────────────────────
function sanitizeValue(val: unknown): unknown {
  if (typeof val === "string") {
    return val
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/javascript:/gi, "")
      .replace(/on\w+\s*=/gi, "")
      .trim()
      .slice(0, 4000);
  }
  if (Array.isArray(val)) return val.map(sanitizeValue);
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k.length <= 100) out[k] = sanitizeValue(v);
    }
    return out;
  }
  return val;
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  next();
}

// ─── Suspicious Pattern Detector ─────────────────────────────────────────────
const INJECTION_PATTERNS = [
  /\$\{.*\}/,
  /\.\.\//,
  /__proto__/,
  /constructor\[/,
  /eval\s*\(/,
  /document\./,
  /window\./,
];

export function detectInjection(req: Request, res: Response, next: NextFunction): void {
  const bodyStr = JSON.stringify(req.body ?? {});
  const queryStr = JSON.stringify(req.query);

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(bodyStr) || pattern.test(queryStr)) {
      res.status(400).json({ error: "Invalid input detected." });
      return;
    }
  }
  next();
}

// ─── No Sniff / Clickjack ─────────────────────────────────────────────────────
export function noSniff(req: Request, res: Response, next: NextFunction): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
}
