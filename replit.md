# Discord Bot Dashboard

A full Discord bot with a web dashboard for managing servers. The bot handles 100+ commands (moderation, roles, tickets, colors, protection, invites, backup, etc.) and stores all data in JSON files. The dashboard is a React+Vite app that controls the bot via a REST API.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server + Discord bot (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/dashboard run dev` — run the dashboard frontend (port 23183, at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API + Bot: Express 5 + discord.js 14
- Data: JSON files only (no database) — stored in `./data/` directory
- Auth: JWT tokens (`SESSION_SECRET`) + dashboard secret (`DASHBOARD_SECRET`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + TanStack Query + wouter + shadcn/ui + Tailwind v4

## Where things live

- `artifacts/api-server/src/app.ts` — Express app entry, starts Discord bot
- `artifacts/api-server/src/bot/` — Discord bot (client, commands, events)
  - `bot/data.ts` — JSON read/write helpers for all bot data
  - `bot/client.ts` — Discord client + command registry
  - `bot/commands/` — all commands (info, moderation, channels, roles, settings, invites, backup, tickets, colors)
  - `bot/events/` — event handlers (ready, messageCreate, protection, guildEvents)
- `artifacts/api-server/src/routes/` — API routes (auth, bot, guilds)
- `artifacts/api-server/src/lib/auth.ts` — JWT auth middleware
- `artifacts/dashboard/src/` — React dashboard frontend
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contracts)
- `data/` — JSON data files (guild settings, mod logs, user data, etc.)

## Architecture decisions

- **No database**: All bot data stored in per-guild/per-user JSON files in `./data/`. This is intentional — simple, portable, no setup.
- **CommandHandler type**: `(message: Message<true>, args: string[]) => Promise<unknown>` — returns `unknown` not `void` because early-return `message.reply(...)` calls are common.
- **Auth flow**: Dashboard POST /api/auth/login with `{secret}` → JWT stored in localStorage → passed as `Authorization: Bearer <token>` on every API call via `setAuthTokenGetter` in the custom fetch client.
- **Bot + API in same process**: The API server starts the Discord bot (via `startBot()` in app.ts). The bot's data layer is shared with the API routes.
- **Protection system**: Controlled by `toggleProtection` flag per guild. Antispam, antilink, antigif, antibot all check this flag first.

## Product

- **Bot commands** (~100+): ping, user info, avatar, server info, ban/unban/kick/timeout/mute, warn system, prison, moderation logs, role management, color roles, tickets, welcome system, anti-protection, invites tracking, backup/restore, shortcuts, react-to-role, auto-reactions, image-only channels
- **Dashboard pages**: Login, Bot overview + stats, Guild list, Guild settings (toggles), Warnings management, Ban list, Mod logs, Send message
- **Auth**: Single secret key protects the dashboard

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml` — generated hooks must match the spec.
- Bot TypeScript: use `Message<true>` (guild messages only) — `message.channel.send` is not available on `PartialGroupDMChannel`.
- The `DISCORD_TOKEN` secret must be set for the bot to connect. If not set, the API server still starts (bot just won't connect).
- `DASHBOARD_SECRET` is the password for the dashboard. Default is `changeme` if not set.
- Data dir defaults to `./data` relative to where the API server process runs.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
