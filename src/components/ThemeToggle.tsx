// Light/dark toggle. Sets data-theme on <html> (index.css swaps the colors)
// and saves the choice. index.html applies the saved theme before React loads,
// so the page doesn't flash the wrong theme.

import { useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? "light");

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // The theme still switches for this visit when storage is blocked.
    }
    setTheme(next);
  }

  return (
    <button className="secondary" onClick={toggle}>
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}