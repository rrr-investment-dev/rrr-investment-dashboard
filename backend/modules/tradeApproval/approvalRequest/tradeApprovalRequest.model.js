import mongoose from "mongoose";
import { normalizeScriptName } from "../utils/scriptNormalizer.js";

const tradeApprovalRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      unique: true,
      index: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    scriptName: {
      type: String,
      required: [true, "Script name is required"],
      trim: true,
    },
    normalizedScriptName: {
      type: String,
      required: [true, "Script name must contain at least one letter or number"],
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["approved", "rejected"],
      required: true,
      index: true,
    },
    decisionReason: {
      type: String,
      required: true,
      trim: true,
    },
    matchedRestrictedStock: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RestrictedScript",
      default: null,
    },
    matchedStockSnapshot: {
      scriptName: {
        type: String,
        default: null,
      },
    },
    decidedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

tradeApprovalRequestSchema.index({ employee: 1, createdAt: -1 });
tradeApprovalRequestSchema.index({ status: 1, createdAt: -1 });

tradeApprovalRequestSchema.pre("validate", function (next) {
  if (this.scriptName) {
    this.normalizedScriptName = normalizeScriptName(this.scriptName);
  }
  next();
});

tradeApprovalRequestSchema.pre("save", async function (next) {
  if (this.isNew && !this.requestId) {
    const latest = await mongoose
      .model("TradeApprovalRequest")
      .findOne({ requestId: { $exists: true, $ne: null } })
      .sort({ createdAt: -1 })
      .select("requestId")
      .lean();

    let nextNumber = 1;
    if (latest?.requestId) {
      const parsed = parseInt(latest.requestId.replace("TAR-", ""), 10);
      if (!Number.isNaN(parsed)) {
        nextNumber = parsed + 1;
      }
    }

    this.requestId = `TAR-${String(nextNumber).padStart(4, "0")}`;
  }
  next();
});

const TradeApprovalRequest =
  mongoose.models.TradeApprovalRequest ||
  mongoose.model("TradeApprovalRequest", tradeApprovalRequestSchema);

export default TradeApprovalRequest;
