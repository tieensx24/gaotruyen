const THEME_STORAGE_KEY = "doctruyen_theme";

export function getInitialTheme() {
  if (typeof window !== "undefined") {
    try {
      const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (storedTheme === "light" || storedTheme === "dark") {
        return storedTheme;
      }
    } catch {
      // Ignore storage access issues and fall back to system preference.
    }

    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  }

  return "light";
}

export function applyTheme(theme) {
  const nextTheme = theme === "dark" ? "dark" : "light";

  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = nextTheme;
  }

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage write failures so theme switching still works in memory.
    }
  }
}

export function toggleTheme(currentTheme) {
  return currentTheme === "dark" ? "light" : "dark";
}
