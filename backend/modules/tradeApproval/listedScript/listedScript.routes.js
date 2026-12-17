import express from "express";
import * as authMiddleware from "../../../common/middlewares/authMiddleware.js";
import { requirePermission } from "../../../common/middlewares/requirePermissionMiddleware.js";
import * as listedScriptController from "./listedScript.controller.js";

const router = express.Router();

// Vercel Cron endpoint (verified via CRON_SECRET if configured)
router.get("/cron-sync", listedScriptController.cronSyncListedScripts);

router.get(
  "/suggest",
  authMiddleware.protect,
  requirePermission("tradeApproval.access"),
  listedScriptController.suggestListedScripts
);

router.get(
  "/status",
  authMiddleware.protect,
  requirePermission("tradeApproval.restrictedScripts.read"),
  listedScriptController.getListedScriptsStatus
);

router.post(
  "/sync",
  authMiddleware.protect,
  requirePermission("tradeApproval.restrictedScripts.update"),
  listedScriptController.syncListedScripts
);

export default router;
