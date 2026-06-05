import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import path from "path";
import fs from "fs";
import router from "./routes/index.js";
import { logger } from "./lib/logger.js";
import { startBot } from "./bot/index.js";
import { initSubscriptionBots } from "./bot/subscriptionManager.js";
import {
  helmetMiddleware,
  corsOriginValidator,
  apiRateLimit,
  csrfIssue,
  sanitizeBody,
  detectInjection,
  noSniff,
} from "./middleware/security.js";

const app: Express = express();

// ─── Trust Proxy (Replit reverse proxy) ──────────────────────────────────────
app.set("trust proxy", 1);

// ─── Request Logging ──────────────────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// ─── Security Headers ─────────────────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(noSniff);

// ─── CORS (restricted to known origins) ──────────────────────────────────────
app.use(
  cors({
    origin: corsOriginValidator,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
    exposedHeaders: ["X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
  }),
);

// ─── Body Parsing (with size limits) ─────────────────────────────────────────
app.use(express.json({ limit: "64kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

// ─── Cookie Parsing ───────────────────────────────────────────────────────────
app.use(cookieParser());

// ─── CSRF Token Issuance (sets csrf_token cookie readable by JS) ──────────────
app.use(csrfIssue);

// ─── Input Sanitization + Injection Detection ─────────────────────────────────
app.use(sanitizeBody);
app.use(detectInjection);

// ─── General API Rate Limiting ────────────────────────────────────────────────
app.use("/api", apiRateLimit);

// ─── Static: uploads directory (bot avatars / banners) ───────────────────────
const _uploadsDir = path.join(process.env["DATA_DIR"] ?? path.join(process.cwd(), "data"), "uploads");
if (!fs.existsSync(_uploadsDir)) fs.mkdirSync(_uploadsDir, { recursive: true });
app.use("/api/uploads", express.static(_uploadsDir, { maxAge: 0, etag: false }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api", router);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Not found." });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof Error && err.message.startsWith("CORS:")) {
    res.status(403).json({ error: "CORS policy violation." });
    return;
  }
  logger.error({ err }, "Unhandled error");
  res.status(500).json({ error: "Internal server error." });
});

// ─── Global Error Handlers (prevent bot from crashing) ───────────────────────
process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception — continuing");
});

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled rejection — continuing");
});

startBot();
initSubscriptionBots().catch(err => logger.error({ err }, "Failed to init subscription bots"));

export default app;
