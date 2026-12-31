// Display-only helpers for records that carry an Arabic twin of a text field
// (`name` + `name_ar`). The original value is what the app keeps, sends, filters
// and uses as a key; these only decide what is *shown*.

/** A usable text value: a non-blank string (numbers are accepted), else ''. */
export function asText(value) {
  if (typeof value === "number") return String(value);
  return typeof value === "string" && value.trim() ? value : "";
}

/** `record.field`, or its Arabic twin when the UI is Arabic and it has one. */
export function localizedField(record, field, lang, fallback = "") {
  if (!record || typeof record !== "object") return fallback;
  if (lang === "ar") {
    const camel = field.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    const arabic = asText(record[`${field}_ar`]) || asText(record[`${camel}Ar`]);
    if (arabic) return arabic;
  }
  return asText(record[field]) || fallback;
}
