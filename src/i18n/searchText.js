/**
 * A copy of a text made for matching only: lower-cased, without Arabic
 * diacritics / tatweel, and with the common alef and ya spellings unified.
 */
export function searchText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}
