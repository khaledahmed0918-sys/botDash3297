import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import botRouter from "./bot.js";
import guildsRouter from "./guilds.js";
import guildConfigRouter from "./guild-config.js";
import subscriptionsRouter from "./subscriptions.js";
import publicRouter from "./public.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(authRouter);
router.use(botRouter);
router.use(guildsRouter);
router.use(guildConfigRouter);
router.use(subscriptionsRouter);

export default router;
