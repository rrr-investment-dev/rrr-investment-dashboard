import sendEmail from "../../../common/Utils/sendEmail.js";
import logger from "../../../common/Utils/logger.js";
import RoleType from "../../admin/roleType/roleType.model.js";
import User from "../../admin/user/user.model.js";
import { getTradeApprovalSettingsService } from "../settings/tradeApprovalSettings.service.js";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatDateTimeIST = (dateValue) => {
  try {
    return new Date(dateValue || Date.now()).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return new Date(dateValue || Date.now()).toISOString();
  }
};

const getSuperAdminUsers = async () => {
  const superAdminRoles = await RoleType.find({
    $or: [
      { roleType: "super_admin" },
      { roleType: "superadmin" },
      { displayRoleName: { $regex: /^super\s*admin$/i } },
    ],
    isActive: true,
  })
    .select("_id")
    .lean();

  if (!superAdminRoles.length) return [];

  const roleIds = superAdminRoles.map((r) => r._id);

  return await User.find({
    role: { $in: roleIds },
    isActive: true,
    email: { $exists: true, $ne: "" },
  })
    .select("name email")
    .lean();
};

const buildEmailHtml = ({
  recipientTitle,
  introText,
  requestRecord,
  includeEmployeeBlock,
  includeDecisionReason = true,
  includeExecutionNote = false,
  dashboardUrl,
}) => {
  const isApproved = requestRecord.status === "approved";
  const statusLabel = isApproved ? "APPROVED" : "REJECTED";
  const statusColor = isApproved ? "#15803d" : "#b91c1c";
  const statusBg = isApproved ? "#dcfce7" : "#fee2e2";
  const employee = requestRecord.employee || {};
  const decidedAtFormatted = formatDateTimeIST(
    requestRecord.decidedAt || requestRecord.createdAt
  );

  return `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px; background-color: #ffffff; color: #1e293b;">
      <div style="border-bottom: 2px solid #00338D; padding-bottom: 14px; margin-bottom: 20px;">
        <h2 style="color: #00338D; margin: 0; font-size: 20px;">RRR Investments — Trade Decision</h2>
        <p style="color: #64748b; margin: 4px 0 0 0; font-size: 13px;">${escapeHtml(recipientTitle)}</p>
      </div>

      <p style="font-size: 14px; line-height: 1.5; margin: 0 0 18px 0;">
        ${introText}
      </p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <div style="margin-bottom: 12px;">
          <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: bold; color: ${statusColor}; background-color: ${statusBg};">
            ${statusLabel}
          </span>
          <span style="margin-left: 8px; font-size: 13px; font-weight: bold; color: #475569;">
            ${escapeHtml(requestRecord.requestId)}
          </span>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; font-weight: bold; width: 150px; color: #475569;">Script Name:</td>
            <td style="padding: 6px 0; color: #0f172a; font-weight: bold;">${escapeHtml(requestRecord.scriptName)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #475569;">Decision:</td>
            <td style="padding: 6px 0; color: ${statusColor}; font-weight: bold;">${statusLabel}</td>
          </tr>
          ${
            includeDecisionReason && requestRecord.decisionReason
              ? `<tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #475569;">Reason:</td>
                  <td style="padding: 6px 0; color: #0f172a;">${escapeHtml(requestRecord.decisionReason)}</td>
                </tr>`
              : ""
          }
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #475569;">Decided At:</td>
            <td style="padding: 6px 0; color: #0f172a;">${escapeHtml(decidedAtFormatted)}</td>
          </tr>
          ${
            requestRecord.remarks
              ? `<tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #475569;">Remarks:</td>
                  <td style="padding: 6px 0; color: #0f172a;">${escapeHtml(requestRecord.remarks)}</td>
                </tr>`
              : ""
          }
        </table>
      </div>

      ${
        includeExecutionNote && isApproved
          ? `<div style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; border-radius: 6px; padding: 12px 14px; margin-bottom: 20px; font-size: 13px; color: #92400e; line-height: 1.5;">
              <strong>Note:</strong> Please execute the trade within 7 days of approval. If the trade is not executed within 7 days, please send the reason.
            </div>`
          : ""
      }

      ${
        includeEmployeeBlock
          ? `<div style="margin-bottom: 20px;">
              <h3 style="color: #334155; margin: 0 0 8px 0; font-size: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">Employee Details</h3>
              <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <tr>
                  <td style="padding: 4px 0; font-weight: bold; width: 150px; color: #475569;">Name:</td>
                  <td style="padding: 4px 0; color: #0f172a;">${escapeHtml(employee.name || "-")}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; font-weight: bold; color: #475569;">Employee ID:</td>
                  <td style="padding: 4px 0; color: #0f172a;">${escapeHtml(employee.usr_id || "-")}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; font-weight: bold; color: #475569;">Email:</td>
                  <td style="padding: 4px 0; color: #0f172a;">${escapeHtml(employee.email || "-")}</td>
                </tr>
                ${
                  employee.designation
                    ? `<tr>
                        <td style="padding: 4px 0; font-weight: bold; color: #475569;">Designation:</td>
                        <td style="padding: 4px 0; color: #0f172a;">${escapeHtml(employee.designation)}</td>
                      </tr>`
                    : ""
                }
              </table>
            </div>`
          : ""
      }

      <div style="text-align: center; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
        <a href="${escapeHtml(dashboardUrl)}" style="background-color: #00338D; color: #ffffff; padding: 10px 22px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block; font-size: 13px;">
          View Request Details
        </a>
      </div>
    </div>
  `;
};

/**
 * Send Trade Approval decision notifications to both:
 * 1) The requesting employee
 * 2) All active Super Admin users
 *
 * Works for both "approved" and "rejected" decisions.
 * Never throws so email delivery errors do not break API responses.
 */
export const sendTradeApprovalEmails = async (requestRecord) => {
  try {
    const isApproved = requestRecord.status === "approved";
    const statusLabel = isApproved ? "APPROVED" : "REJECTED";
    const employee = requestRecord.employee || {};
    const frontendBase = (
      process.env.FRONTEND_URL || "https://admin.rrrinvestments.in"
    ).replace(/\/$/, "");
    const dashboardUrl = `${frontendBase}/dashboard/trade-approval/requests/${requestRecord._id}`;

    const emailTasks = [];

    // 1. Email to requesting employee
    if (employee.email) {
      const employeeSubject = `${requestRecord.requestId} - ${requestRecord.scriptName} (${statusLabel})`;
      const employeeText =
        `Hello ${employee.name || "Employee"},\n\n` +
        `Your trade approval request (${requestRecord.requestId}) for "${requestRecord.scriptName}" has been ${statusLabel}.\n` +
        (isApproved
          ? `Note: Please execute the trade within 7 days of approval. If the trade is not executed within 7 days, please send the reason.\n`
          : "") +
        `View details: ${dashboardUrl}`;

      const employeeHtml = buildEmailHtml({
        recipientTitle: "Employee Trade Clearance Notification",
        introText: `Hello <strong>${escapeHtml(employee.name || "Employee")}</strong>, your stock buy approval request has been processed with the following decision:`,
        requestRecord,
        includeEmployeeBlock: false,
        includeDecisionReason: false,
        includeExecutionNote: isApproved,
        dashboardUrl,
      });

      emailTasks.push(
        sendEmail({
          email: employee.email,
          subject: employeeSubject,
          message: employeeText,
          html: employeeHtml,
        })
      );
    } else {
      logger.warn(
        `Trade approval email skipped for employee on ${requestRecord.requestId}: employee email missing.`
      );
    }

    // 2. Email to configured Admin/Compliance recipient(s) or fallback to Super Admin(s)
    const settings = await getTradeApprovalSettingsService();
    let adminRecipientEmails = [];

    if (Array.isArray(settings?.notificationEmails) && settings.notificationEmails.length > 0) {
      adminRecipientEmails = settings.notificationEmails
        .map((e) => e?.trim())
        .filter(Boolean);
    } else if (process.env.TRADE_APPROVAL_ADMIN_EMAIL) {
      adminRecipientEmails = process.env.TRADE_APPROVAL_ADMIN_EMAIL.split(",")
        .map((e) => e.trim())
        .filter(Boolean);
    } else if (settings?.fallbackToSuperAdmins !== false) {
      const superAdmins = await getSuperAdminUsers();
      adminRecipientEmails = superAdmins
        .map((admin) => admin.email?.trim())
        .filter(Boolean);
    }

    const uniqueAdminEmails = [...new Set(adminRecipientEmails)];

    if (uniqueAdminEmails.length > 0) {
      const adminSubject = `${requestRecord.requestId} Alert: ${employee.name || "Employee"} - ${requestRecord.scriptName} (${statusLabel})`;
      const adminText =
        `Trade approval request ${requestRecord.requestId} submitted by ${employee.name || "Employee"} (${employee.email || "-"}) for "${requestRecord.scriptName}" was ${statusLabel}.\n` +
        `Reason: ${requestRecord.decisionReason}\n` +
        `View details: ${dashboardUrl}`;

      const adminHtml = buildEmailHtml({
        recipientTitle: "Admin / Compliance Trade Request Alert",
        introText: `Employee <strong>${escapeHtml(employee.name || "Employee")}</strong> submitted a trade approval request which was automatically marked as <strong>${statusLabel}</strong>.`,
        requestRecord,
        includeEmployeeBlock: true,
        dashboardUrl,
      });

      for (const adminEmail of uniqueAdminEmails) {
        emailTasks.push(
          sendEmail({
            email: adminEmail,
            subject: adminSubject,
            message: adminText,
            html: adminHtml,
          })
        );
      }
    } else {
      logger.warn(
        `Trade approval admin email skipped on ${requestRecord.requestId}: no recipient emails configured and no active Super Admin users found.`
      );
    }

    const results = await Promise.allSettled(emailTasks);
    results.forEach((result) => {
      if (result.status === "rejected") {
        logger.error(
          `Failed to send trade approval email for ${requestRecord.requestId}: ${result.reason?.message || result.reason}`
        );
      }
    });
  } catch (err) {
    logger.error(
      `Unexpected error in sendTradeApprovalEmails for ${requestRecord?.requestId}: ${err.message}`
    );
  }
};
