import express from "express";
import * as authMiddleware from "../../../common/middlewares/authMiddleware.js";
import { requirePermission } from "../../../common/middlewares/requirePermissionMiddleware.js";
import * as tradeApprovalRequestController from "./tradeApprovalRequest.controller.js";

const router = express.Router();

router.get(
  "/summary",
  authMiddleware.protect,
  requirePermission("tradeApproval.access"),
  tradeApprovalRequestController.getTradeApprovalSummary
);

router.get(
  "/my",
  authMiddleware.protect,
  requirePermission("tradeApproval.requests.read"),
  tradeApprovalRequestController.getMyTradeApprovalRequests
);

router
  .route("/")
  .get(
    authMiddleware.protect,
    requirePermission("tradeApproval.requests.readAll"),
    tradeApprovalRequestController.getAllTradeApprovalRequests
  )
  .post(
    authMiddleware.protect,
    requirePermission("tradeApproval.requests.create"),
    tradeApprovalRequestController.submitTradeApprovalRequest
  );

router.get(
  "/:id",
  authMiddleware.protect,
  requirePermission("tradeApproval.requests.read"),
  tradeApprovalRequestController.getTradeApprovalRequestById
);

export default router;
