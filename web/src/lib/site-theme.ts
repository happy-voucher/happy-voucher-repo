// One theme setting for the whole site: landing, subpages and admin panel.
//   light  — 2026, jasny
//   dark   — 2026, ciemny
//   retro  — lata 90.
// Stored per browser; without a choice the system light/dark setting wins.
// Reflected as <html data-theme="…"> (+ data-retro for the 90s skin).
export const THEMES = ["light", "dark", "retro"] as const;
export type SiteTheme = (typeof THEMES)[number];
const isTheme = (value: unknown): value is SiteTheme =>
  THEMES.includes(value as SiteTheme);
export const THEME_EVENT = "hv-theme";
const KEY = "hv-theme";

function stored(): SiteTheme | null {
  try {
    const value = localStorage.getItem(KEY);
    if (isTheme(value)) return value;
    // older separate switches
    if (localStorage.getItem("hv-retro") === "1") return "retro";
    const admin = localStorage.getItem("chwila-admin-theme");
    if (admin === "dark") return "dark";
  } catch {
    /* storage blocked */
  }
  return null;
}
function system(): SiteTheme {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function getTheme(): SiteTheme {
  if (typeof window === "undefined") return "light";
  return stored() || system();
}

export function applyTheme(theme: SiteTheme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.toggleAttribute("data-retro", theme === "retro");
  root.style.colorScheme = theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: string) {
  if (!isTheme(theme)) return;
  try {
    localStorage.setItem(KEY, theme);
    localStorage.removeItem("hv-retro");
  } catch {
    /* not persisted, still applied */
  }
  applyTheme(theme);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
}

// Same tab (custom event), other tabs (storage) and system changes while
// the visitor has not picked anything.
export function onThemeChange(callback: (theme: SiteTheme) => void) {
  const emit = () => {
    const theme = getTheme();
    applyTheme(theme);
    callback(theme);
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) emit();
  };
  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (!stored()) emit();
  };
  window.addEventListener(THEME_EVENT, emit);
  window.addEventListener("storage", onStorage);
  media?.addEventListener?.("change", onSystem);
  return () => {
    window.removeEventListener(THEME_EVENT, emit);
    window.removeEventListener("storage", onStorage);
    media?.removeEventListener?.("change", onSystem);
  };
}

// Runs in <head> before the page paints, so a dark/90s visitor never sees
// a flash of the light theme. Its hash is added to the CSP at build time.
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark"&&t!=="retro"){t=localStorage.getItem("hv-retro")==="1"?"retro":localStorage.getItem("chwila-admin-theme")==="dark"||matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}var h=document.documentElement;h.setAttribute("data-theme",t);if(t==="retro")h.setAttribute("data-retro","");h.style.colorScheme=t==="dark"?"dark":"light"}catch(e){}})();`;
