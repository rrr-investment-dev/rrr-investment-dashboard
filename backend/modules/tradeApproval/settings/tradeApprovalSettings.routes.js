import express from "express";
import * as authMiddleware from "../../../common/middlewares/authMiddleware.js";
import { requirePermission } from "../../../common/middlewares/requirePermissionMiddleware.js";
import * as settingsController from "./tradeApprovalSettings.controller.js";

const router = express.Router();

router
  .route("/")
  .get(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.read"),
    settingsController.getTradeApprovalSettings
  )
  .put(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.update"),
    settingsController.updateTradeApprovalSettings
  );

export default router;
