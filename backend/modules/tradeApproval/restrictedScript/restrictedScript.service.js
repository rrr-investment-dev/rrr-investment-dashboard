import RestrictedScript from "./restrictedScript.model.js";
import { normalizeScriptName } from "../utils/scriptNormalizer.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";

const POPULATE_FIELDS = [
  { path: "createdBy", select: "name email usr_id" },
  { path: "updatedBy", select: "name email usr_id" },
];

export const getRestrictedScriptsService = async ({ search, isActive } = {}) => {
  const filter = {};

  if (typeof isActive === "boolean") {
    filter.isActive = isActive;
  }

  if (search && search.trim()) {
    const trimmed = search.trim();
    const normalized = normalizeScriptName(trimmed);
    const orConditions = [{ scriptName: { $regex: trimmed, $options: "i" } }];
    if (normalized) {
      orConditions.push({ normalizedScriptName: { $regex: normalized, $options: "i" } });
    }
    filter.$or = orConditions;
  }

  return await RestrictedScript.find(filter)
    .populate(POPULATE_FIELDS)
    .sort({ createdAt: -1 });
};

export const getRestrictedScriptByIdService = async (id) => {
  return await RestrictedScript.findById(id).populate(POPULATE_FIELDS);
};

export const createRestrictedScriptService = async ({ scriptName, isActive = true, userId }) => {
  const trimmedName = typeof scriptName === "string" ? scriptName.trim() : "";
  const normalized = normalizeScriptName(trimmedName);

  if (!trimmedName || !normalized) {
    throw new AppErrorClass("Script name must contain at least one letter or number", 400);
  }

  const existing = await RestrictedScript.findOne({ normalizedScriptName: normalized });
  if (existing) {
    throw new AppErrorClass(
      `Script "${existing.scriptName}" already exists in the Restricted Master List`,
      400
    );
  }

  const created = await RestrictedScript.create({
    scriptName: trimmedName,
    normalizedScriptName: normalized,
    isActive: Boolean(isActive),
    createdBy: userId,
    updatedBy: userId,
  });

  return await RestrictedScript.findById(created._id).populate(POPULATE_FIELDS);
};

export const updateRestrictedScriptService = async (id, { scriptName, isActive, userId }) => {
  const existingRecord = await RestrictedScript.findById(id);
  if (!existingRecord) {
    throw new AppErrorClass("Restricted script not found", 404);
  }

  if (scriptName !== undefined) {
    const trimmedName = typeof scriptName === "string" ? scriptName.trim() : "";
    const normalized = normalizeScriptName(trimmedName);

    if (!trimmedName || !normalized) {
      throw new AppErrorClass("Script name must contain at least one letter or number", 400);
    }

    const duplicate = await RestrictedScript.findOne({
      normalizedScriptName: normalized,
      _id: { $ne: id },
    });

    if (duplicate) {
      throw new AppErrorClass(
        `Script "${duplicate.scriptName}" already exists in the Restricted Master List`,
        400
      );
    }

    existingRecord.scriptName = trimmedName;
    existingRecord.normalizedScriptName = normalized;
  }

  if (typeof isActive === "boolean") {
    existingRecord.isActive = isActive;
  }

  existingRecord.updatedBy = userId;
  await existingRecord.save();

  return await RestrictedScript.findById(existingRecord._id).populate(POPULATE_FIELDS);
};

export const toggleRestrictedScriptStatusService = async (id, isActive, userId) => {
  const script = await RestrictedScript.findById(id);
  if (!script) {
    return null;
  }

  if (script.isActive === isActive) {
    return { alreadySame: true, script };
  }

  script.isActive = isActive;
  script.updatedBy = userId;
  await script.save();

  return await RestrictedScript.findById(script._id).populate(POPULATE_FIELDS);
};

export const deleteRestrictedScriptService = async (id) => {
  return await RestrictedScript.findByIdAndDelete(id);
};
