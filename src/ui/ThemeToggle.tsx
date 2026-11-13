import { useEffect, useState } from "react";
import { getCurrentTheme, isTheme, setTheme, THEMES, type Theme } from "./theme.ts";

export function ThemeToggle(): React.ReactElement {
  const [theme, setThemeState] = useState<Theme>(() => getCurrentTheme());

  useEffect(() => {
    setThemeState(getCurrentTheme());
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>): void => {
    const next = e.target.value;
    if (!isTheme(next)) return;
    setTheme(next);
    setThemeState(next);
  };

  return (
    <select
      value={theme}
      onChange={handleChange}
      title="Theme"
      aria-label="Theme"
      className="archik-input"
      style={{ cursor: "pointer", fontWeight: 500 }}
    >
      {THEMES.map((t) => (
        <option key={t.id} value={t.id}>
          {t.label}
        </option>
      ))}
    </select>
  );
}
