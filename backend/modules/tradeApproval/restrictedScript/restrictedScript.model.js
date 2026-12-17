import mongoose from "mongoose";
import { normalizeScriptName } from "../utils/scriptNormalizer.js";

const restrictedScriptSchema = new mongoose.Schema(
  {
    scriptName: {
      type: String,
      required: [true, "Script name is required"],
      trim: true,
    },
    normalizedScriptName: {
      type: String,
      required: [true, "Script name must contain at least one letter or number"],
      unique: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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

restrictedScriptSchema.index({ isActive: 1, normalizedScriptName: 1 });

restrictedScriptSchema.pre("validate", function (next) {
  if (this.scriptName) {
    this.normalizedScriptName = normalizeScriptName(this.scriptName);
  }
  next();
});

const RestrictedScript =
  mongoose.models.RestrictedScript ||
  mongoose.model("RestrictedScript", restrictedScriptSchema);

export default RestrictedScript;
