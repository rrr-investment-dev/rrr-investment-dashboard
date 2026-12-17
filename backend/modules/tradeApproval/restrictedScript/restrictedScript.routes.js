import express from "express";
import * as authMiddleware from "../../../common/middlewares/authMiddleware.js";
import { requirePermission } from "../../../common/middlewares/requirePermissionMiddleware.js";
import * as restrictedScriptController from "./restrictedScript.controller.js";

const router = express.Router();

router
  .route("/")
  .get(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.read"),
    restrictedScriptController.getRestrictedScripts
  )
  .post(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.create"),
    restrictedScriptController.createRestrictedScript
  );

router
  .route("/:id/status")
  .patch(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.update"),
    restrictedScriptController.toggleRestrictedScriptStatus
  );

router
  .route("/:id")
  .get(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.read"),
    restrictedScriptController.getRestrictedScriptById
  )
  .patch(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.update"),
    restrictedScriptController.updateRestrictedScript
  )
  .delete(
    authMiddleware.protect,
    requirePermission("tradeApproval.restrictedScripts.delete"),
    restrictedScriptController.deleteRestrictedScript
  );

export default router;
