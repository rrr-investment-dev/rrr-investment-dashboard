import catchAsync from "../../../common/Utils/catchAsync.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";
import { logActivity } from "../../../common/Utils/activityLogger.js";
import * as listedScriptService from "./listedScript.service.js";

export const suggestListedScripts = catchAsync(async (req, res) => {
  const { q = "", limit = 15 } = req.query;
  const results = await listedScriptService.suggestListedScriptsService({
    q,
    limit,
  });

  res.status(200).json({
    status: "success",
    count: results.length,
    data: results,
  });
});

export const getListedScriptsStatus = catchAsync(async (req, res) => {
  const status = await listedScriptService.getListedScriptsStatusService();

  res.status(200).json({
    status: "success",
    data: status,
  });
});

export const syncListedScripts = catchAsync(async (req, res) => {
  const result = await listedScriptService.syncListedScriptsService();

  await logActivity({
    action: "Listed scripts synced",
    detail: `Synced ${result.totalSynced} scripts (NSE: ${result.nseCount}, BSE: ${result.bseCount})`,
    module: "tradeApproval",
    userId: req.user?._id || null,
    ipAddress: req.ip,
  });

  res.status(200).json({
    status: "success",
    message: `Synced ${result.nseCount} NSE and ${result.bseCount} BSE scripts successfully`,
    data: result,
  });
});

export const cronSyncListedScripts = catchAsync(async (req, res, next) => {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization || "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      return next(new AppErrorClass("Unauthorized cron invocation", 401));
    }
  }

  const result = await listedScriptService.syncListedScriptsService();

  res.status(200).json({
    status: "success",
    message: "Scheduled NSE & BSE equity script sync completed",
    data: result,
  });
});
