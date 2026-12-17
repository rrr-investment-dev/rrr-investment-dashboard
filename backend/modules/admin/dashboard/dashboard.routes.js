import express from "express";
import { getDashboardOverview, getAdminOverview } from "./dashboard.controller.js";
import * as authMiddleware from "../../../common/middlewares/authMiddleware.js";
import { requirePermission } from "../../../common/middlewares/requirePermissionMiddleware.js";

const router = express.Router();

router.get("/overview", authMiddleware.protect, getDashboardOverview);
router.get(
  "/admin-overview",
  authMiddleware.protect,
  requirePermission("admin.access"),
  getAdminOverview
);

export default router;
