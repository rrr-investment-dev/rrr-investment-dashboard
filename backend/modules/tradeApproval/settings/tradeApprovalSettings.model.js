import mongoose from "mongoose";

const tradeApprovalSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
    },
    notificationEmails: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    fallbackToSuperAdmins: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const TradeApprovalSettings =
  mongoose.models.TradeApprovalSettings ||
  mongoose.model("TradeApprovalSettings", tradeApprovalSettingsSchema);

export default TradeApprovalSettings;
