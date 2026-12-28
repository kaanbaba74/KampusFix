"use client";

import { useId, useSyncExternalStore } from "react";

type Theme = "system" | "light" | "dark";

const labels: Record<Theme, string> = { system: "Sistem", light: "Açık", dark: "Koyu" };

function toTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

function applyTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

function saveTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    // Depolama kapalıysa seçim yalnızca bu sayfada geçerli olur.
  }
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const onStorage = (event: StorageEvent) => {
    if (event.key === "theme" || event.key === null) applyTheme(toTheme(event.newValue));
  };
  window.addEventListener("storage", onStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

export function ThemeSelect() {
  const id = useId();
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    () => toTheme(document.documentElement.dataset.theme),
    () => "system",
  );

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id}>Tema</label>
      <select
        id={id}
        value={theme}
        onChange={(event) => {
          const next = toTheme(event.target.value);
          saveTheme(next);
          applyTheme(next);
        }}
        className="min-h-touch rounded-control border border-input bg-card px-3 text-card-foreground"
      >
        {Object.entries(labels).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
