import catchAsync from "../../../common/Utils/catchAsync.js";
import { logActivity } from "../../../common/Utils/activityLogger.js";
import * as settingsService from "./tradeApprovalSettings.service.js";

export const getTradeApprovalSettings = catchAsync(async (req, res) => {
  const settings = await settingsService.getTradeApprovalSettingsService();

  res.status(200).json({
    status: "success",
    message: "Trade approval settings fetched successfully",
    data: settings,
  });
});

export const updateTradeApprovalSettings = catchAsync(async (req, res) => {
  const { notificationEmails, fallbackToSuperAdmins } = req.body;

  const settings = await settingsService.updateTradeApprovalSettingsService({
    notificationEmails,
    fallbackToSuperAdmins,
    userId: req.user._id,
  });

  await logActivity({
    action: "Trade approval email settings updated",
    detail:
      settings.notificationEmails.length > 0
        ? `Admin notification recipient(s) set to: ${settings.notificationEmails.join(", ")}`
        : "Admin notification recipient reset to active Super Admin users",
    module: "tradeApproval",
    userId: req.user._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    status: "success",
    message: "Notification email settings updated successfully",
    data: settings,
  });
});
