import TradeApprovalSettings from "./tradeApprovalSettings.model.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getTradeApprovalSettingsService = async () => {
  const settings = await TradeApprovalSettings.findOne({ key: "default" })
    .populate("updatedBy", "name email usr_id")
    .lean();

  return (
    settings || {
      key: "default",
      notificationEmails: [],
      fallbackToSuperAdmins: true,
      updatedBy: null,
      updatedAt: null,
    }
  );
};

export const updateTradeApprovalSettingsService = async ({
  notificationEmails,
  fallbackToSuperAdmins = true,
  userId,
}) => {
  let emailList = [];

  if (typeof notificationEmails === "string") {
    emailList = notificationEmails
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
  } else if (Array.isArray(notificationEmails)) {
    emailList = notificationEmails
      .map((e) => (typeof e === "string" ? e.trim().toLowerCase() : ""))
      .filter(Boolean);
  } else if (notificationEmails !== undefined) {
    throw new AppErrorClass("notificationEmails must be a string or array", 400);
  }

  const uniqueEmails = [...new Set(emailList)];

  for (const email of uniqueEmails) {
    if (!EMAIL_REGEX.test(email)) {
      throw new AppErrorClass(`Invalid email address: "${email}"`, 400);
    }
  }

  const updated = await TradeApprovalSettings.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        notificationEmails: uniqueEmails,
        fallbackToSuperAdmins: Boolean(fallbackToSuperAdmins),
        updatedBy: userId,
      },
    },
    { upsert: true, new: true, runValidators: true }
  ).populate("updatedBy", "name email usr_id");

  return updated;
};
