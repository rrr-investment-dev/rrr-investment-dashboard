import mongoose from "mongoose";

const listedScriptSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedSymbol: {
      type: String,
      required: true,
      index: true,
    },
    normalizedCompanyName: {
      type: String,
      required: true,
      index: true,
    },
    exchange: {
      type: String,
      default: "NSE",
      uppercase: true,
      trim: true,
    },
    exchangeToken: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    series: {
      type: String,
      default: "",
      trim: true,
    },
    isin: {
      type: String,
      default: "",
      uppercase: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastSyncedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

listedScriptSchema.index({ symbol: 1, exchange: 1 }, { unique: true });

const ListedScript =
  mongoose.models.ListedScript ||
  mongoose.model("ListedScript", listedScriptSchema);

export default ListedScript;
