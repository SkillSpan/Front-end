import { getCurrentLang } from "./currentLang";

/**
 * The Intl locale for showing dates and times in the UI language. Arabic keeps
 * Latin digits, like the company screens (company/dashboard/format.js).
 */
export const dateLocale = (lang = getCurrentLang()) => (lang === "ar" ? "ar-u-nu-latn" : "en-GB");
