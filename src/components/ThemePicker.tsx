"use client";

import { useEffect, useState } from "react";

const icons = {
  light: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
  dark: "M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z",
  system: "M4 4h16a1 1 0 0 1 1 1v11H3V5a1 1 0 0 1 1-1ZM12 16v4m-4 0h8",
};

type Theme = keyof typeof icons;

function applyTheme(choice?: string | null): Theme {
  const preference = choice === "light" || choice === "dark" ? choice : "system";
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const root = document.documentElement;
  root.dataset.preference = preference;
  root.dataset.theme = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  return preference;
}

export default function ThemePicker() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function apply() {
      setTheme(applyTheme(root.dataset.preference));
    }

    function sync(event: StorageEvent) {
      if (event.key === "theme" || event.key === null) {
        setTheme(applyTheme(event.newValue));
      }
    }

    apply();
    media.addEventListener("change", apply);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function choose(value: Theme) {
    setTheme(applyTheme(value));
    try {
      localStorage.setItem("theme", value);
    } catch {
      // The in-page choice still works when browser storage is disabled.
    }
  }

  return (
    <label className="relative flex shrink-0 items-center justify-center gap-1.5 h-9 w-9 sm:h-10 sm:w-10 lg:w-auto lg:px-2 rounded-lg text-brand-dark hover:bg-brand-surface focus-within:ring-2 focus-within:ring-brand-green">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={icons[theme]} />
      </svg>
      <span aria-hidden="true" className="hidden lg:block min-w-11 font-body text-sm capitalize">
        {theme}
      </span>
      <svg aria-hidden="true" className="hidden lg:block" width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {/* Keep native keyboard and touch behavior without relying on native select padding. */}
      <select
        aria-label="Color theme"
        title="Color theme"
        value={theme}
        onChange={(event) => choose(event.target.value as Theme)}
        className="absolute inset-0 w-full h-full cursor-pointer opacity-0"
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">System</option>
      </select>
    </label>
  );
}
