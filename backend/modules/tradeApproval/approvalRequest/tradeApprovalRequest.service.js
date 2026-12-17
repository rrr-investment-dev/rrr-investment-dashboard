import RestrictedScript from "../restrictedScript/restrictedScript.model.js";
import TradeApprovalRequest from "./tradeApprovalRequest.model.js";
import { normalizeScriptName } from "../utils/scriptNormalizer.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";
import ActivityLog from "../../admin/activityLog/activityLog.model.js";

const REQUEST_POPULATE = [
  { path: "employee", select: "name email usr_id designation" },
  { path: "matchedRestrictedStock", select: "scriptName isActive" },
];

const buildRequestFilter = ({ status, search, employeeId } = {}) => {
  const filter = {};

  if (employeeId) {
    filter.employee = employeeId;
  }

  if (status && ["approved", "rejected"].includes(status)) {
    filter.status = status;
  }

  if (search && search.trim()) {
    const trimmed = search.trim();
    const normalized = normalizeScriptName(trimmed);
    const orConditions = [
      { scriptName: { $regex: trimmed, $options: "i" } },
      { requestId: { $regex: trimmed, $options: "i" } },
    ];
    if (normalized) {
      orConditions.push({ normalizedScriptName: { $regex: normalized, $options: "i" } });
    }
    filter.$or = orConditions;
  }

  return filter;
};

export const submitTradeApprovalRequestService = async ({
  scriptName,
  remarks = "",
  employeeId,
}) => {
  const trimmedName = typeof scriptName === "string" ? scriptName.trim() : "";
  const normalized = normalizeScriptName(trimmedName);

  if (!trimmedName || !normalized) {
    throw new AppErrorClass("Script name must contain at least one letter or number", 400);
  }

  // Match against active entries in the Restricted Script Master List
  const matchedScript = await RestrictedScript.findOne({
    isActive: true,
    normalizedScriptName: normalized,
  });

  const isRestricted = Boolean(matchedScript);
  const status = isRestricted ? "rejected" : "approved";
  const decisionReason = isRestricted
    ? `Script "${matchedScript.scriptName}" is present in the Restricted Master List.`
    : "Script is absent from the Restricted Master List.";

  const created = await TradeApprovalRequest.create({
    employee: employeeId,
    scriptName: trimmedName,
    normalizedScriptName: normalized,
    remarks: typeof remarks === "string" ? remarks.trim() : "",
    status,
    decisionReason,
    matchedRestrictedStock: matchedScript ? matchedScript._id : null,
    matchedStockSnapshot: {
      scriptName: matchedScript ? matchedScript.scriptName : null,
    },
    decidedAt: new Date(),
  });

  return await TradeApprovalRequest.findById(created._id).populate(REQUEST_POPULATE);
};

export const getMyTradeApprovalRequestsService = async (employeeId, query = {}) => {
  const filter = buildRequestFilter({
    ...query,
    employeeId,
  });

  return await TradeApprovalRequest.find(filter)
    .populate(REQUEST_POPULATE)
    .sort({ createdAt: -1 });
};

export const getAllTradeApprovalRequestsService = async (query = {}) => {
  const filter = buildRequestFilter(query);

  // If searching by employee name/email as well, handle post-populate or keep standard query
  const requests = await TradeApprovalRequest.find(filter)
    .populate(REQUEST_POPULATE)
    .sort({ createdAt: -1 });

  return requests;
};

export const getTradeApprovalRequestByIdService = async (id) => {
  return await TradeApprovalRequest.findById(id).populate(REQUEST_POPULATE);
};

export const getTradeApprovalSummaryService = async ({ user, permissions = [] }) => {
  const canViewRestricted = permissions.includes("tradeApproval.restrictedScripts.read");
  const canViewAllRequests = permissions.includes("tradeApproval.requests.readAll");

  const requestScope = canViewAllRequests ? {} : { employee: user._id };

  const [
    totalRestrictedScripts,
    activeRestrictedScripts,
    totalRequests,
    approvedRequests,
    rejectedRequests,
    recentRequests,
    recentLogs,
  ] = await Promise.all([
    canViewRestricted ? RestrictedScript.countDocuments() : Promise.resolve(0),
    canViewRestricted ? RestrictedScript.countDocuments({ isActive: true }) : Promise.resolve(0),
    TradeApprovalRequest.countDocuments(requestScope),
    TradeApprovalRequest.countDocuments({ ...requestScope, status: "approved" }),
    TradeApprovalRequest.countDocuments({ ...requestScope, status: "rejected" }),
    TradeApprovalRequest.find(requestScope)
      .populate(REQUEST_POPULATE)
      .sort({ createdAt: -1 })
      .limit(5),
    canViewAllRequests
      ? ActivityLog.find({ module: "tradeApproval" })
          .populate("user", "name email")
          .sort({ createdAt: -1 })
          .limit(8)
      : Promise.resolve([]),
  ]);

  return {
    stats: {
      totalRestrictedScripts,
      activeRestrictedScripts,
      totalRequests,
      approvedRequests,
      rejectedRequests,
    },
    recentRequests,
    recentActivity: recentLogs,
  };
};
