/*
  Theme choice: "device" follows the operating system, "light" and "dark" pin it.

  The choice lives in localStorage and is applied to <html data-theme> by a small
  script in app/layout.tsx that runs before the first paint, so the page never
  flashes the wrong colours. "device" stores nothing and removes the attribute,
  which lets the prefers-color-scheme rules in globals.css take over.
*/

export type Theme = "device" | "light" | "dark";

export const THEME_STORAGE_KEY = "rotasnap:theme";

export const THEMES: readonly Theme[] = ["device", "light", "dark"];

export function isTheme(value: unknown): value is Theme {
  return value === "device" || value === "light" || value === "dark";
}

/** The stored choice, or "device" when nothing is stored or storage is blocked. */
export function readStoredTheme(): Theme {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(raw) ? raw : "device";
  } catch {
    // Private mode, or storage disabled: fall back to following the device.
    return "device";
  }
}

export function storeTheme(theme: Theme): void {
  try {
    if (theme === "device") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Nothing to do: the choice still applies for this page view.
  }
}

/** Puts the choice on <html> so the CSS can act on it. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "device") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

/**
 * Runs before the page paints. Kept to one line of plain ES5 with its own
 * try/catch, because it is inlined into <head> and must never throw.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}})()`;
