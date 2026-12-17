import express from "express";
import restrictedScriptRoutes from "./restrictedScript/restrictedScript.routes.js";
import tradeApprovalRequestRoutes from "./approvalRequest/tradeApprovalRequest.routes.js";
import tradeApprovalSettingsRoutes from "./settings/tradeApprovalSettings.routes.js";
import listedScriptRoutes from "./listedScript/listedScript.routes.js";

const router = express.Router();

router.use("/restricted-scripts", restrictedScriptRoutes);
router.use("/requests", tradeApprovalRequestRoutes);
router.use("/settings", tradeApprovalSettingsRoutes);
router.use("/listed-scripts", listedScriptRoutes);

export default router;
