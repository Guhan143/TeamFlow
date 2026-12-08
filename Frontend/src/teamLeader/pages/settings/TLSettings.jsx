
import {
  Sun,
  Moon,
  Palette,
  Settings,
  Monitor,
  Bell,
  ShieldCheck,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";

import { useThemeStore } from "../../../stores/themeStore";

function SectionTitle({ title, description, icon: Icon }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
        <Icon size={19} />
      </div>

      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function TLSettings() {
  const { theme, toggleTheme } = useThemeStore();

  const isDark = theme === "dark";

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Settings"
        description="Manage your TeamFlow workspace preferences."
        icon={Settings}
      />

      {/* Appearance settings */}
      <Card>
        <SectionTitle
          title="Appearance"
          description="Customize how TeamFlow looks on your device."
          icon={Palette}
        />

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              {isDark ? <Moon size={25} /> : <Sun size={25} />}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">
                  {isDark ? "Dark Mode" : "Light Mode"}
                </h3>

                <Badge variant="success">Active</Badge>
              </div>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                {isDark
                  ? "You are currently using the dark appearance."
                  : "You are currently using the light appearance."}
              </p>
            </div>
          </div>

          <Button variant="secondary" onClick={toggleTheme}>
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

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--tf-border)] pt-5 sm:grid-cols-2">
          <div
            className={`rounded-xl border p-4 ${
              !isDark
                ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                : "border-[var(--tf-border)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <Sun size={20} className="text-amber-500" />
              <div>
                <p className="font-medium">Light Theme</p>
                <p className="text-xs text-[var(--tf-muted)]">
                  Bright and clean workspace
                </p>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isDark
                ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                : "border-[var(--tf-border)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <Moon size={20} className="text-indigo-400" />
              <div>
                <p className="font-medium">Dark Theme</p>
                <p className="text-xs text-[var(--tf-muted)]">
                  Comfortable low-light workspace
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Notification information */}
      <Card>
        <SectionTitle
          title="Notifications"
          description="Stay informed about your team's activities."
          icon={Bell}
        />

        <div className="flex items-start gap-3 rounded-xl border border-[var(--tf-border)] p-4">
          <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
            <Bell size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-medium">TeamFlow Notifications</h3>
            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              You can view and manage received notifications from the
              Notifications section in your Team Leader workspace.
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-[var(--tf-muted)]">
          Individual notification preferences can be added when a
          notification preferences API is available.
        </p>
      </Card>

      {/* Account preferences */}
      <Card>
        <SectionTitle
          title="Account Preferences"
          description="General information about your workspace account."
          icon={ShieldCheck}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--tf-border)] p-4">
            <div className="flex items-center gap-3">
              <Monitor
                size={19}
                className="text-[var(--tf-primary)]"
              />
              <div>
                <p className="text-sm font-medium">Theme Preference</p>
                <p className="mt-1 text-sm text-[var(--tf-muted)]">
                  {isDark ? "Dark Mode" : "Light Mode"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--tf-border)] p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck
                size={19}
                className="text-[var(--tf-primary)]"
              />
              <div>
                <p className="text-sm font-medium">Workspace Role</p>
                <p className="mt-1 text-sm text-[var(--tf-muted)]">
                  Team Leader
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
