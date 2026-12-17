import catchAsync from "../../../common/Utils/catchAsync.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";
import { logActivity } from "../../../common/Utils/activityLogger.js";
import * as restrictedScriptService from "./restrictedScript.service.js";

export const getRestrictedScripts = catchAsync(async (req, res) => {
  const { search, isActive } = req.query;

  let parsedIsActive;
  if (isActive === "true") parsedIsActive = true;
  else if (isActive === "false") parsedIsActive = false;

  const scripts = await restrictedScriptService.getRestrictedScriptsService({
    search,
    isActive: parsedIsActive,
  });

  res.status(200).json({
    status: "success",
    message: "Restricted scripts fetched successfully",
    count: scripts.length,
    data: scripts,
  });
});

export const getRestrictedScriptById = catchAsync(async (req, res, next) => {
  const script = await restrictedScriptService.getRestrictedScriptByIdService(req.params.id);
  if (!script) {
    return next(new AppErrorClass("Restricted script not found", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Restricted script fetched successfully",
    data: script,
  });
});

export const createRestrictedScript = catchAsync(async (req, res, next) => {
  const { scriptName, isActive } = req.body;

  if (!scriptName || typeof scriptName !== "string" || !scriptName.trim()) {
    return next(new AppErrorClass("Script name is required", 400));
  }

  const script = await restrictedScriptService.createRestrictedScriptService({
    scriptName,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    userId: req.user._id,
  });

  await logActivity({
    action: "Restricted script added",
    detail: `"${script.scriptName}" added to Restricted Master List`,
    module: "tradeApproval",
    userId: req.user._id,
    ipAddress: req.ip,
  });

  res.status(201).json({
    status: "success",
    message: "Restricted script added successfully",
    data: script,
  });
});

export const updateRestrictedScript = catchAsync(async (req, res) => {
  const { scriptName, isActive } = req.body;

  const script = await restrictedScriptService.updateRestrictedScriptService(req.params.id, {
    scriptName,
    isActive,
    userId: req.user._id,
  });

  await logActivity({
    action: "Restricted script updated",
    detail: `"${script.scriptName}" updated in Restricted Master List`,
    module: "tradeApproval",
    userId: req.user._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    status: "success",
    message: "Restricted script updated successfully",
    data: script,
  });
});

export const toggleRestrictedScriptStatus = catchAsync(async (req, res, next) => {
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    return next(new AppErrorClass("isActive must be true or false", 400));
  }

  const result = await restrictedScriptService.toggleRestrictedScriptStatusService(
    req.params.id,
    isActive,
    req.user._id
  );

  if (!result) {
    return next(new AppErrorClass("Restricted script not found", 404));
  }

  if (result.alreadySame) {
    return res.status(200).json({
      status: "success",
      message: `Restricted script is already ${isActive ? "active" : "inactive"}`,
      data: result.script,
    });
  }

  await logActivity({
    action: `Restricted script ${isActive ? "activated" : "deactivated"}`,
    detail: `"${result.scriptName}" marked as ${isActive ? "active" : "inactive"}`,
    module: "tradeApproval",
    userId: req.user._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    status: "success",
    message: `Restricted script ${isActive ? "activated" : "deactivated"} successfully`,
    data: result,
  });
});

export const deleteRestrictedScript = catchAsync(async (req, res, next) => {
  const deleted = await restrictedScriptService.deleteRestrictedScriptService(req.params.id);
  if (!deleted) {
    return next(new AppErrorClass("Restricted script not found", 404));
  }

  await logActivity({
    action: "Restricted script deleted",
    detail: `"${deleted.scriptName}" removed from Restricted Master List`,
    module: "tradeApproval",
    userId: req.user._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    status: "success",
    message: "Restricted script deleted successfully",
  });
});
