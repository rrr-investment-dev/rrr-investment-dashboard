import catchAsync from "../../../common/Utils/catchAsync.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";
import { logActivity } from "../../../common/Utils/activityLogger.js";
import { sendTradeApprovalEmails } from "../utils/tradeApprovalEmail.js";
import * as tradeApprovalRequestService from "./tradeApprovalRequest.service.js";

const sanitizeRequestForUser = (doc, canReadAll) => {
  if (!doc || canReadAll) return doc;
  const plain = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  delete plain.decisionReason;
  delete plain.matchedRestrictedStock;
  delete plain.matchedStockSnapshot;
  return plain;
};

export const submitTradeApprovalRequest = catchAsync(async (req, res, next) => {
  const { scriptName, remarks } = req.body;

  if (!scriptName || typeof scriptName !== "string" || !scriptName.trim()) {
    return next(new AppErrorClass("Script name is required", 400));
  }

  const requestRecord = await tradeApprovalRequestService.submitTradeApprovalRequestService({
    scriptName,
    remarks,
    employeeId: req.user._id,
  });

  await logActivity({
    action: `Trade approval ${requestRecord.status}`,
    detail: `${req.user.name} requested "${requestRecord.scriptName}" (${requestRecord.requestId}) — ${requestRecord.status.toUpperCase()}`,
    module: "tradeApproval",
    userId: req.user._id,
    ipAddress: req.ip,
  });

  await sendTradeApprovalEmails(requestRecord);

  const canReadAll = req.user.permissions?.includes("tradeApproval.requests.readAll");

  res.status(201).json({
    status: "success",
    message:
      requestRecord.status === "approved"
        ? "Trade approval request approved immediately"
        : "Trade approval request rejected immediately",
    data: sanitizeRequestForUser(requestRecord, canReadAll),
  });
});

export const getMyTradeApprovalRequests = catchAsync(async (req, res) => {
  const { status, search } = req.query;
  const canReadAll = req.user.permissions?.includes("tradeApproval.requests.readAll");

  const requests = await tradeApprovalRequestService.getMyTradeApprovalRequestsService(
    req.user._id,
    { status, search }
  );

  res.status(200).json({
    status: "success",
    message: "Your trade approval requests fetched successfully",
    count: requests.length,
    data: requests.map((item) => sanitizeRequestForUser(item, canReadAll)),
  });
});

export const getAllTradeApprovalRequests = catchAsync(async (req, res) => {
  const { status, search } = req.query;

  let requests = await tradeApprovalRequestService.getAllTradeApprovalRequestsService({
    status,
  });

  // Support searching by scriptName, requestId, or employee name/email
  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    const normalizedTerm = term.replace(/[^a-z0-9]/g, "");
    requests = requests.filter((item) => {
      const matchScript = item.scriptName?.toLowerCase().includes(term);
      const matchNormalized = normalizedTerm && item.normalizedScriptName?.includes(normalizedTerm);
      const matchReqId = item.requestId?.toLowerCase().includes(term);
      const matchEmpName = item.employee?.name?.toLowerCase().includes(term);
      const matchEmpEmail = item.employee?.email?.toLowerCase().includes(term);
      return matchScript || matchNormalized || matchReqId || matchEmpName || matchEmpEmail;
    });
  }

  res.status(200).json({
    status: "success",
    message: "All trade approval requests fetched successfully",
    count: requests.length,
    data: requests,
  });
});

export const getTradeApprovalRequestById = catchAsync(async (req, res, next) => {
  const requestRecord = await tradeApprovalRequestService.getTradeApprovalRequestByIdService(
    req.params.id
  );

  if (!requestRecord) {
    return next(new AppErrorClass("Trade approval request not found", 404));
  }

  const canReadAll = req.user.permissions?.includes("tradeApproval.requests.readAll");
  const isOwner =
    requestRecord.employee?._id?.toString() === req.user._id.toString();

  if (!canReadAll && !isOwner) {
    return next(
      new AppErrorClass("You do not have permission to view this request", 403)
    );
  }

  res.status(200).json({
    status: "success",
    message: "Trade approval request fetched successfully",
    data: sanitizeRequestForUser(requestRecord, canReadAll),
  });
});

export const getTradeApprovalSummary = catchAsync(async (req, res) => {
  const permissions = req.user.permissions || [];
  const canReadAll = permissions.includes("tradeApproval.requests.readAll");
  const summary = await tradeApprovalRequestService.getTradeApprovalSummaryService({
    user: req.user,
    permissions,
  });

  res.status(200).json({
    status: "success",
    message: "Trade approval summary fetched successfully",
    data: {
      ...summary,
      recentRequests: (summary.recentRequests || []).map((item) =>
        sanitizeRequestForUser(item, canReadAll)
      ),
    },
  });
});
