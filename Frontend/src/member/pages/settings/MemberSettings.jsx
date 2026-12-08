
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Check,
  Palette,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

import { useThemeStore } from "../../../stores/themeStore";

export default function MemberSettings() {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const isDark = theme === "dark";

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Settings"
        description="Customize the appearance of your TeamFlow workspace."
        icon={Settings}
      />

      {/* Appearance heading */}
      <div>
        <div className="flex items-center gap-2">
          <Palette
            size={18}
            className="text-[var(--tf-primary)]"
          />
          <h2 className="text-base font-semibold text-[var(--tf-text)]">
            Appearance
          </h2>
        </div>

        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Personalize how TeamFlow looks on your device.
        </p>
      </div>

      {/* Current theme */}
      <Card>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              {isDark ? <Moon size={26} /> : <Sun size={26} />}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-[var(--tf-text)]">
                  Current Appearance
                </h3>

                <Badge variant="success">Active</Badge>
              </div>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                {isDark
                  ? "You are currently using Dark Mode."
                  : "You are currently using Light Mode."}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            onClick={toggleTheme}
          >
            {isDark ? (
              <>
                <Sun size={16} className="mr-2" />
                Switch to Light
              </>
            ) : (
              <>
                <Moon size={16} className="mr-2" />
                Switch to Dark
              </>
            )}
          </Button>
        </div>
      </Card>

      {/* Theme selection */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Light theme */}
        <button
          type="button"
          onClick={() => {
            if (isDark) toggleTheme();
          }}
          className={`group rounded-2xl border p-4 text-left transition-all ${
            !isDark
              ? "border-[var(--tf-primary)] ring-2 ring-[var(--tf-primary)]/20"
              : "border-[var(--tf-border)] hover:border-[var(--tf-primary)]/50"
          }`}
        >
          <div className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3">
            <div className="flex gap-2">
              <div className="h-24 w-1/4 rounded-lg bg-white shadow-sm" />
              <div className="flex-1 space-y-2">
                <div className="h-5 rounded bg-white" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-8 rounded bg-white" />
                  <div className="h-8 rounded bg-white" />
                </div>
                <div className="h-8 rounded bg-white" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sun size={18} className="text-amber-500" />
              <span className="font-semibold text-[var(--tf-text)]">
                Light Mode
              </span>
            </div>

            {!isDark && (
              <Check size={19} className="text-[var(--tf-primary)]" />
            )}
          </div>

          <p className="mt-2 text-xs text-[var(--tf-muted)]">
            A clean and bright workspace for everyday productivity.
          </p>
        </button>

        {/* Dark theme */}
        <button
          type="button"
          onClick={() => {
            if (!isDark) toggleTheme();
          }}
          className={`group rounded-2xl border p-4 text-left transition-all ${
            isDark
              ? "border-[var(--tf-primary)] ring-2 ring-[var(--tf-primary)]/20"
              : "border-[var(--tf-border)] hover:border-[var(--tf-primary)]/50"
          }`}
        >
          <div className="mb-4 overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-3">
            <div className="flex gap-2">
              <div className="h-24 w-1/4 rounded-lg bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-5 rounded bg-slate-800" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-8 rounded bg-slate-800" />
                  <div className="h-8 rounded bg-slate-800" />
                </div>
                <div className="h-8 rounded bg-slate-800" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon size={18} className="text-indigo-400" />
              <span className="font-semibold text-[var(--tf-text)]">
                Dark Mode
              </span>
            </div>

            {isDark && (
              <Check size={19} className="text-[var(--tf-primary)]" />
            )}
          </div>

          <p className="mt-2 text-xs text-[var(--tf-muted)]">
            A comfortable dark workspace with reduced brightness.
          </p>
        </button>
      </div>

      {/* Theme information */}
      <Card>
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
            <Monitor size={21} />
          </div>

          <div>
            <h3 className="font-semibold text-[var(--tf-text)]">
              Your Workspace Preference
            </h3>

            <p className="mt-1 text-sm leading-6 text-[var(--tf-muted)]">
              Your appearance preference is managed through TeamFlow's
              theme store. Changing the theme updates your workspace
              immediately. Your existing theme persistence behavior
              remains unchanged.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
