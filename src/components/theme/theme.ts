export type Theme = "system" | "light" | "dark";

export function toTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

export function applyTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

export function readStoredTheme(): Theme {
  try {
    return toTheme(localStorage.getItem("theme"));
  } catch {
    return "system";
  }
}

export function saveTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    // Depolama kapalıysa seçim yalnızca bu sayfada geçerli olur.
  }
}
