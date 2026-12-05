import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "../../stores/themeStore";

function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-3 text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)]"
    >
      {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
}

export default ThemeToggle;
