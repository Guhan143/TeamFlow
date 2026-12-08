
import { useMemo, useState } from "react";
import {
  Send,
  Megaphone,
  Users,
  UserRound,
  BriefcaseBusiness,
  ListTodo,
  LoaderCircle,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Badge from "../../../components/ui/Badge";

const initialForm = {
  team_id: "",
  recipient_mode: "team",
  selected_member_ids: [],
  title: "",
  message: "",
  notification_type: "announcement",
  project_id: "",
  task_id: "",
};

export default function TLNotificationForm({
  teams = [],
  projects = [],
  tasks = [],
  onSend,
  sending = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  // Find selected team.
  const selectedTeam = useMemo(
    () =>
      teams.find(
        (team) =>
          String(team.id || team._id) === String(form.team_id)
      ) || null,
    [teams, form.team_id]
  );

  // Active members of selected team.
  const members = useMemo(() => {
    if (!Array.isArray(selectedTeam?.members)) return [];

    return selectedTeam.members
      .filter((member) => member.is_active !== false)
      .map((member) => ({
        id: String(member.id || member._id || ""),
        name: member.name || member.full_name || "Member",
        email: member.email || "",
      }))
      .filter((member) => member.id);
  }, [selectedTeam]);

  // Team Manager recipient.
  // TeamResponse provides manager_id, not a manager object.
  const managerRecipient = useMemo(() => {
    if (!selectedTeam?.manager_id) return null;

    return {
      id: String(selectedTeam.manager_id),
      name: selectedTeam.manager?.name || "Team Manager",
      role: "Team Manager",
    };
  }, [selectedTeam]);

  // Member recipients.
  const memberRecipients = useMemo(
    () =>
      members.map((member) => ({
        id: member.id,
        name: member.name,
        role: "Member",
      })),
    [members]
  );

  // Selected members.
  const selectedMemberRecipients = useMemo(
    () =>
      memberRecipients.filter((member) =>
        form.selected_member_ids.includes(member.id)
      ),
    [memberRecipients, form.selected_member_ids]
  );

  // Final recipients based on recipient mode.
  const recipients = useMemo(() => {
    if (!selectedTeam) return [];

    if (form.recipient_mode === "manager") {
      return managerRecipient ? [managerRecipient] : [];
    }

    if (form.recipient_mode === "members") {
      return memberRecipients;
    }

    if (form.recipient_mode === "selected") {
      return selectedMemberRecipients;
    }

    return [
      ...(managerRecipient ? [managerRecipient] : []),
      ...memberRecipients,
    ];
  }, [
    selectedTeam,
    form.recipient_mode,
    managerRecipient,
    memberRecipients,
    selectedMemberRecipients,
  ]);

  // Filter tasks by selected project.
  const availableTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (!form.project_id) return true;

        return (
          String(task.project_id) === String(form.project_id)
        );
      }),
    [tasks, form.project_id]
  );

  const updateField = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  };

  const handleTeamChange = (teamId) => {
    setForm((previous) => ({
      ...previous,
      team_id: teamId,
      selected_member_ids: [],
      recipient_mode: "team",
    }));

    setError("");
  };

  const toggleMember = (memberId) => {
    setForm((previous) => {
      const exists =
        previous.selected_member_ids.includes(memberId);

      return {
        ...previous,
        selected_member_ids: exists
          ? previous.selected_member_ids.filter(
              (id) => id !== memberId
            )
          : [...previous.selected_member_ids, memberId],
      };
    });

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.team_id) {
      setError("Please select your team.");
      return;
    }

    if (!recipients.length) {
      setError("No eligible recipients found.");
      return;
    }

    if (
      form.recipient_mode === "selected" &&
      !form.selected_member_ids.length
    ) {
      setError("Please select at least one Member.");
      return;
    }

    if (!form.title.trim() || !form.message.trim()) {
      setError("Please enter both title and message.");
      return;
    }

    if (typeof onSend !== "function") {
      setError("Notification send action is unavailable.");
      return;
    }

    const payload = {
      recipient_ids: recipients.map(
        (recipient) => recipient.id
      ),
      title: form.title.trim(),
      message: form.message.trim(),
      notification_type: form.notification_type,
      ...(form.project_id
        ? { project_id: form.project_id }
        : {}),
      ...(form.task_id ? { task_id: form.task_id } : {}),
    };

    try {
      await onSend(payload);
      setForm(initialForm);
      setError("");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to send notification."
      );
    }
  };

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
            Send messages to your assigned Manager or team Members.
          </p>
        </div>

        <Badge variant="info">Team Leader</Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Team */}
        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
            Select Team
          </label>

          <select
            value={form.team_id}
            onChange={(event) =>
              handleTeamChange(event.target.value)
            }
            className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
          >
            <option value="">Choose your team</option>

            {teams.map((team) => {
              const id = String(team.id || team._id);

              return (
                <option key={id} value={id}>
                  {team.name}
                </option>
              );
            })}
          </select>

          {!teams.length && (
            <p className="mt-2 text-xs text-[var(--tf-muted)]">
              No assigned teams available.
            </p>
          )}
        </div>

        {/* Recipient mode */}
        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
            Send To
          </label>

          <select
            value={form.recipient_mode}
            onChange={(event) =>
              updateField("recipient_mode", event.target.value)
            }
            disabled={!selectedTeam}
            className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary disabled:opacity-50"
          >
            <option value="team">Entire Team</option>
            <option value="manager">Team Manager Only</option>
            <option value="members">All Members</option>
            <option value="selected">Selected Members</option>
          </select>
        </div>

        {/* Select members */}
        {selectedTeam &&
          form.recipient_mode === "selected" && (
            <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-[var(--tf-text)]">
                  Choose Members
                </p>

                <Badge variant="info">
                  {form.selected_member_ids.length} selected
                </Badge>
              </div>

              <div className="space-y-3">
                {members.map((member) => (
                  <label
                    key={member.id}
                    className="flex cursor-pointer items-center gap-3 text-sm text-[var(--tf-text)]"
                  >
                    <input
                      type="checkbox"
                      checked={form.selected_member_ids.includes(
                        member.id
                      )}
                      onChange={() => toggleMember(member.id)}
                      className="h-4 w-4 accent-primary"
                    />

                    <span>{member.name}</span>
                  </label>
                ))}

                {!members.length && (
                  <p className="text-sm text-[var(--tf-muted)]">
                    No active Members available.
                  </p>
                )}
              </div>
            </div>
          )}

        {/* Recipient preview */}
        {selectedTeam && (
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
                <Users size={16} />
                Recipient Preview
              </div>

              <Badge variant="info">
                {recipients.length} recipients
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              {recipients.map((recipient) => (
                <span
                  key={recipient.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-xs text-[var(--tf-text)]"
                >
                  {recipient.role === "Team Manager" ? (
                    <UserRound size={13} />
                  ) : (
                    <Users size={13} />
                  )}

                  {recipient.name}
                </span>
              ))}
            </div>

            {!recipients.length && (
              <p className="text-sm text-[var(--tf-muted)]">
                No recipients available for this selection.
              </p>
            )}
          </div>
        )}

        {/* Notification details */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
              Notification Type
            </label>

            <select
              value={form.notification_type}
              onChange={(event) =>
                updateField(
                  "notification_type",
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
            >
              <option value="announcement">Announcement</option>
              <option value="general">General Message</option>
              <option value="project">Project Update</option>
              <option value="task">Task Update</option>
              <option value="reminder">Reminder</option>
              <option value="query">Query</option>
              <option value="leave">Leave / Holiday</option>
              <option value="work_update">Work Update</option>
            </select>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
              <BriefcaseBusiness size={15} />
              Related Project
            </label>

            <select
              value={form.project_id}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  project_id: event.target.value,
                  task_id: "",
                }))
              }
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
            >
              <option value="">No project linked</option>

              {projects.map((project) => {
                const id = String(project.id || project._id);

                return (
                  <option key={id} value={id}>
                    {project.name || project.title}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Related task */}
        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
            <ListTodo size={15} />
            Related Task
          </label>

          <select
            value={form.task_id}
            onChange={(event) =>
              updateField("task_id", event.target.value)
            }
            className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
          >
            <option value="">No task linked</option>

            {availableTasks.map((task) => {
              const id = String(task.id || task._id);

              return (
                <option key={id} value={id}>
                  {task.title || task.name}
                </option>
              );
            })}
          </select>
        </div>

        {/* Title */}
        <Input
          label="Notification Title"
          value={form.title}
          onChange={(event) =>
            updateField("title", event.target.value)
          }
          placeholder="Enter notification title"
          maxLength={150}
          required
        />

        {/* Message */}
        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
            Message
          </label>

          <textarea
            value={form.message}
            onChange={(event) =>
              updateField("message", event.target.value)
            }
            placeholder="Write your message..."
            rows={5}
            maxLength={2000}
            required
            className="w-full resize-y rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-3 text-sm text-[var(--tf-text)] outline-none transition focus:border-primary"
          />

          <div className="mt-1 text-right text-xs text-[var(--tf-muted)]">
            {form.message.length}/2000
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-[var(--tf-border)] pt-5 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={sending}
            onClick={() => {
              setForm(initialForm);
              setError("");
            }}
          >
            Clear Form
          </Button>

          <Button
            type="submit"
            disabled={sending || !recipients.length}
          >
            {sending ? (
              <>
                <LoaderCircle
                  size={16}
                  className="mr-2 animate-spin"
                />
                Sending...
              </>
            ) : (
              <>
                <Send size={16} className="mr-2" />
                Send Notification
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
