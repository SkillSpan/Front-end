import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a dialog while it is open.
 * - On open: moves focus to the first control in the dialog (or the dialog).
 * - Tab / Shift+Tab wrap inside the dialog.
 * - Escape calls onEscape (if given).
 * - On close: returns focus to the element that had it before the dialog opened.
 *
 * Usage: const ref = useFocusTrap(isOpen, close); <div ref={ref} role="dialog" tabIndex={-1}>
 */
export function useFocusTrap(active, onEscape) {
  const ref = useRef(null);
  const escapeRef = useRef(onEscape);

  // Keep the latest handler without re-running the focus effect on every render.
  useEffect(() => {
    escapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!active) return undefined;
    const opener = document.activeElement;
    const node = ref.current;
    if (node) {
      const first = node.querySelector(FOCUSABLE);
      (first || node).focus();
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        if (escapeRef.current) {
          event.stopPropagation();
          escapeRef.current(event);
        }
        return;
      }
      if (event.key !== "Tab" || !ref.current) return;
      const items = [...ref.current.querySelectorAll(FOCUSABLE)];
      if (items.length === 0) {
        event.preventDefault();
        ref.current.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
    };
  }, [active]);

  return ref;
}
