
import { useMemo, useState } from "react";
import {
  Send,
  Megaphone,
  Users,
  UserRound,
  Building2,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Badge from "../../components/ui/Badge";

const INITIAL_FORM = {
  recipient_mode: "all",
  selected_team_ids: [],
  selected_user_ids: [],
  title: "",
  message: "",
  notification_type: "announcement",
};

const ROLE_LABELS = {
  admin: "Admin",
  team_manager: "Team Manager",
  team_leader: "Team Leader",
  member: "Member",
};

const getId = (item) =>
  String(item?.id || item?._id || "");

const getUserName = (user) =>
  user?.name ||
  user?.full_name ||
  user?.username ||
  user?.email ||
  "Unnamed user";

export default function AdminNotificationForm({
  users = [],
  teams = [],
  onSend,
  sending = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");

  const activeUsers = useMemo(
    () => users.filter((user) => user.is_active !== false),
    [users]
  );

  const activeTeams = useMemo(
    () => teams.filter((team) => team.is_active !== false),
    [teams]
  );

  const usersById = useMemo(() => {
    const map = new Map();

    activeUsers.forEach((user) => {
      const id = getId(user);
      if (id) map.set(id, user);
    });

    return map;
  }, [activeUsers]);

  const selectedTeams = useMemo(
    () =>
      activeTeams.filter((team) =>
        form.selected_team_ids.includes(getId(team))
      ),
    [activeTeams, form.selected_team_ids]
  );

  const recipients = useMemo(() => {
    let selectedUsers = [];

    switch (form.recipient_mode) {
      case "all":
        selectedUsers = activeUsers;
        break;

      case "team_manager":
      case "team_leader":
      case "member":
        selectedUsers = activeUsers.filter(
          (user) => user.role === form.recipient_mode
        );
        break;

      case "teams": {
        const recipientIds = new Set();

        selectedTeams.forEach((team) => {
          const memberIds = [
            ...(team.member_ids || []),
            ...(team.members || []).map(
              (member) => member?.id || member?._id
            ),
          ];

          [
            team.manager_id,
            team.team_leader_id,
            ...memberIds,
          ].forEach((id) => {
            if (id) recipientIds.add(String(id));
          });
        });

        selectedUsers = [...recipientIds]
          .map((id) => usersById.get(id))
          .filter(Boolean);

        break;
      }

      case "users":
        selectedUsers = form.selected_user_ids
          .map((id) => usersById.get(id))
          .filter(Boolean);
        break;

      default:
        selectedUsers = [];
    }

    // Prevent duplicate notifications when users belong to
    // more than one selected team.
    const uniqueUsers = new Map();

    selectedUsers.forEach((user) => {
      const id = getId(user);
      if (id) uniqueUsers.set(id, user);
    });

    return [...uniqueUsers.values()];
  }, [
    form.recipient_mode,
    form.selected_user_ids,
    activeUsers,
    selectedTeams,
    usersById,
  ]);

  const updateField = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  };

  const toggleSelection = (key, id) => {
    if (!id) return;

    setForm((previous) => {
      const current = previous[key];

      return {
        ...previous,
        [key]: current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id],
      };
    });

    setError("");
  };

  const handleModeChange = (mode) => {
    setForm((previous) => ({
      ...previous,
      recipient_mode: mode,
      selected_team_ids: [],
      selected_user_ids: [],
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!recipients.length) {
      setError("No active recipients found for this selection.");
      return;
    }

    if (!form.title.trim() || !form.message.trim()) {
      setError("Please enter both a notification title and message.");
      return;
    }

    const payload = {
      recipients: recipients.map((user) => ({
        id: getId(user),
        name: getUserName(user),
        role: user.role,
      })),
      title: form.title.trim(),
      message: form.message.trim(),
      notification_type: form.notification_type,
    };

    try {
      const result = await onSend(payload);

      // Do not clear the form if every request failed.
      if (result?.recipient_count > 0) {
        setForm(INITIAL_FORM);
      }
    } catch (err) {
      const detail = err?.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : err?.message || "Unable to send notifications."
      );
    }
  };

  const recipientModes = [
    { value: "all", label: "All Users", icon: Users },
    {
      value: "team_manager",
      label: "Team Managers",
      icon: Building2,
    },
    {
      value: "team_leader",
      label: "Team Leaders",
      icon: UserRound,
    },
    {
      value: "member",
      label: "Members",
      icon: Users,
    },
    {
      value: "teams",
      label: "Specific Teams",
      icon: Building2,
    },
    {
      value: "users",
      label: "Selected Users",
      icon: UserRound,
    },
  ];

  return (
    <Card>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary/10 p-2 text-primary">
              <Megaphone size={19} />
            </div>

            <h2 className="text-lg font-semibold text-[var(--tf-text)]">
              Send Notification
            </h2>
          </div>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Send announcements and updates to users across the organization.
          </p>
        </div>

        <Badge variant="info">Admin</Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <section>
          <label className="mb-3 block text-sm font-medium text-[var(--tf-text)]">
            Select Recipients
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {recipientModes.map((mode) => {
              const Icon = mode.icon;
              const selected = form.recipient_mode === mode.value;

              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => handleModeChange(mode.value)}
                  disabled={sending}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    selected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                      : "border-[var(--tf-border)] bg-[var(--tf-card)] hover:border-primary/50"
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      selected
                        ? "bg-primary/10 text-primary"
                        : "bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]"
                    }`}
                  >
                    <Icon size={17} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-[var(--tf-text)]">
                      {mode.label}
                    </span>
                  </span>

                  {selected && (
                    <CheckCircle2
                      size={17}
                      className="shrink-0 text-primary"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {form.recipient_mode === "teams" && (
          <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <label className="text-sm font-medium text-[var(--tf-text)]">
                Choose Teams
              </label>

              <Badge variant="info">
                {form.selected_team_ids.length} selected
              </Badge>
            </div>

            {activeTeams.length ? (
              <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {activeTeams.map((team) => {
                  const id = getId(team);
                  const checked = form.selected_team_ids.includes(id);

                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-card)] p-3"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleSelection("selected_team_ids", id)
                        }
                        disabled={sending}
                        className="h-4 w-4 accent-primary"
                      />

                      <span className="min-w-0 text-sm text-[var(--tf-text)]">
                        {team.name || "Unnamed team"}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No active teams available.
              </p>
            )}

            <p className="mt-3 text-xs text-[var(--tf-muted)]">
              Team recipients include the manager, Team Leader, and active
              members available in the loaded user list.
            </p>
          </section>
        )}

        {form.recipient_mode === "users" && (
          <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <label className="text-sm font-medium text-[var(--tf-text)]">
                Choose Individual Users
              </label>

              <Badge variant="info">
                {form.selected_user_ids.length} selected
              </Badge>
            </div>

            {activeUsers.length ? (
              <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {activeUsers.map((user) => {
                  const id = getId(user);
                  const checked = form.selected_user_ids.includes(id);

                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-card)] p-3"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleSelection("selected_user_ids", id)
                        }
                        disabled={sending}
                        className="h-4 w-4 accent-primary"
                      />

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-[var(--tf-text)]">
                          {getUserName(user)}
                        </span>

                        <span className="block text-xs text-[var(--tf-muted)]">
                          {ROLE_LABELS[user.role] || user.role || "User"}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No active users available.
              </p>
            )}
          </section>
        )}

        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
              <Users size={16} />
              Recipient Preview
            </div>

            <Badge variant="info">
              {recipients.length} recipient
              {recipients.length === 1 ? "" : "s"}
            </Badge>
          </div>

          {recipients.length ? (
            <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
              {recipients.slice(0, 30).map((user) => (
                <span
                  key={getId(user)}
                  className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-card)] px-3 py-2 text-xs text-[var(--tf-text)]"
                >
                  {getUserName(user)}
                  <span className="ml-1 text-[var(--tf-muted)]">
                    · {ROLE_LABELS[user.role] || user.role}
                  </span>
                </span>
              ))}

              {recipients.length > 30 && (
                <span className="px-2 py-2 text-xs text-[var(--tf-muted)]">
                  +{recipients.length - 30} more
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--tf-muted)]">
              Select a recipient group to see the recipients.
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
            Notification Type
          </label>

          <select
            value={form.notification_type}
            onChange={(event) =>
              updateField("notification_type", event.target.value)
            }
            disabled={sending}
            className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
          >
            <option value="announcement">Announcement</option>
            <option value="project">Project Update</option>
            <option value="task">Task Update</option>
            <option value="reminder">Reminder</option>
            <option value="general">General Message</option>
          </select>
        </div>

        <Input
          label="Notification Title"
          value={form.title}
          onChange={(event) => updateField("title", event.target.value)}
          placeholder="Enter a clear notification title"
          maxLength={150}
          required
          disabled={sending}
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
            Message
          </label>

          <textarea
            value={form.message}
            onChange={(event) => updateField("message", event.target.value)}
            placeholder="Write your notification message..."
            rows={5}
            maxLength={2000}
            required
            disabled={sending}
            className="w-full resize-y rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-3 text-sm text-[var(--tf-text)] outline-none transition focus:border-primary disabled:opacity-60"
          />

          <div className="mt-1 text-right text-xs text-[var(--tf-muted)]">
            {form.message.length}/2000
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-[var(--tf-border)] pt-5 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={sending}
            onClick={() => {
              setForm(INITIAL_FORM);
              setError("");
            }}
          >
            Clear Form
          </Button>

          <Button type="submit" disabled={sending || !recipients.length}>
            {sending ? (
              <>
                <LoaderCircle size={16} className="mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send size={16} className="mr-2" />
                Send to {recipients.length} User
                {recipients.length === 1 ? "" : "s"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
