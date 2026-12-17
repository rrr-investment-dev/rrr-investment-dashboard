/**
 * Normalize a script/stock name for case-insensitive, special-character-free matching.
 * Removes all non-alphanumeric characters (spaces, symbols, punctuation) and lowercases.
 *
 * @param {string} value
 * @returns {string}
 */
export const normalizeScriptName = (value = "") => {
  if (typeof value !== "string") return "";
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
};
