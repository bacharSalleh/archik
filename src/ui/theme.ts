export type Theme = "light" | "dark" | "soft-mint";

/** Every selectable theme, in selector order, with its display name. */
export const THEMES: ReadonlyArray<{ id: Theme; label: string }> = [
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
  { id: "soft-mint", label: "Soft Mint" },
];

const STORAGE_KEY = "archik-theme";

export function isTheme(value: unknown): value is Theme {
  return THEMES.some((t) => t.id === value);
}

export function getCurrentTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  return isTheme(attr) ? attr : "dark";
}

export function setTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors (private mode, quota, etc.).
  }
}

export function toggleTheme(): Theme {
  const next: Theme = getCurrentTheme() === "dark" ? "light" : "dark";
  setTheme(next);
  return next;
}
