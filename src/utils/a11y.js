// Keyboard helpers for the few places that cannot use a native <button> or
// <a> (a card or table row that holds block content). Prefer the native
// element everywhere else.

/**
 * Props that make a non-native element behave like a button: focusable, named
 * by its role, and activated by Enter or Space as well as a click.
 * `role` can be "button" (default), "checkbox", "radio", or "link".
 * Extra props (aria-checked, aria-label, …) are merged by the caller.
 */
export function clickableProps(onActivate, role = "button") {
  return {
    role,
    tabIndex: 0,
    onClick: onActivate,
    onKeyDown: (event) => {
      if (event.target !== event.currentTarget) return; // a nested control keeps its own keys
      if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        onActivate(event);
      }
    },
  };
}

/**
 * Props that expose a bar or ring as a value to assistive technology.
 * `value` is clamped to 0..max. `label` names what is measured ("Readiness"),
 * `text` is an optional spoken form ("Level 3 of 5, Intermediate").
 */
export function meterProps(value, label, { max = 100, text } = {}) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0;
  const props = {
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": safe,
    "aria-label": label,
  };
  if (text) props["aria-valuetext"] = text;
  return props;
}
