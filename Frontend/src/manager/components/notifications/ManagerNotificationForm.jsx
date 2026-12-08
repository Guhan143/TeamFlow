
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
  recipient_ids: [],
  title: "",
  message: "",
  notification_type: "announcement",
  project_id: "",
  task_id: "",
};

export default function ManagerNotificationForm({
  teams = [],
  projects = [],
  tasks = [],
  onSend,
  sending = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const selectedTeam = useMemo(
    () => teams.find((team) => team.id === form.team_id || team._id === form.team_id),
    [teams, form.team_id]
  );

  const teamLeaderId = selectedTeam?.team_leader_id
    ? String(selectedTeam.team_leader_id)
    : "";

  const members = selectedTeam?.members || [];

  const recipients = useMemo(() => {
    if (!selectedTeam) return [];

    if (form.recipient_mode === "leader") {
      if (!teamLeaderId) return [];

      return [{
        id: teamLeaderId,
        name: selectedTeam.team_leader_name || "Team Leader",
        role: "Team Leader",
      }];
    }

    if (form.recipient_mode === "members") {
      return members.map((member) => ({
        id: String(member.id || member._id),
        name: member.name || member.full_name || "Member",
        role: "Member",
      }));
    }

    const teamRecipients = [];

    if (teamLeaderId) {
      teamRecipients.push({
        id: teamLeaderId,
        name: selectedTeam.team_leader_name || "Team Leader",
        role: "Team Leader",
      });
    }

    members.forEach((member) => {
      const id = String(member.id || member._id);

      if (id && !teamRecipients.some((item) => item.id === id)) {
        teamRecipients.push({
          id,
          name: member.name || member.full_name || "Member",
          role: "Member",
        });
      }
    });

    return teamRecipients;
  }, [
    selectedTeam,
    form.recipient_mode,
    teamLeaderId,
    members,
  ]);

  const selectedProject = projects.find(
    (project) => String(project.id || project._id) === form.project_id
  );

  const availableTasks = tasks.filter((task) => {
    if (!form.project_id) return true;

    return String(task.project_id) === form.project_id;
  });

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
      recipient_ids: [],
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.team_id) {
      setError("Please select a team.");
      return;
    }

    if (!recipients.length) {
      setError("No eligible recipients found for this selection.");
      return;
    }

    if (!form.title.trim() || !form.message.trim()) {
      setError("Please enter both a title and a message.");
      return;
    }

    try {
      await onSend({
        recipient_ids: recipients.map((recipient) => recipient.id),
        title: form.title.trim(),
        message: form.message.trim(),
        notification_type: form.notification_type,
        ...(form.project_id ? { project_id: form.project_id } : {}),
        ...(form.task_id ? { task_id: form.task_id } : {}),
      });

      setForm(initialForm);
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
            Send an update or announcement to your managed team.
          </p>
        </div>

        <Badge variant="info">Manager</Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
              Select Team
            </label>

            <select
              value={form.team_id}
              onChange={(event) => handleTeamChange(event.target.value)}
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
            >
              <option value="">Choose a team</option>
              {teams.map((team) => {
                const id = String(team.id || team._id);

                return (
                  <option key={id} value={id}>
                    {team.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
              Recipients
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
              <option value="leader">Team Leader Only</option>
              <option value="members">Team Members Only</option>
            </select>
          </div>
        </div>

        {selectedTeam && (
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
                <Users size={16} />
                Recipient Preview
              </div>

              <Badge variant="info">
                {recipients.length} recipient{recipients.length !== 1 ? "s" : ""}
              </Badge>
            </div>

            {recipients.length ? (
              <div className="flex flex-wrap gap-2">
                {recipients.map((recipient) => (
                  <span
                    key={recipient.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-card)] px-3 py-2 text-xs text-[var(--tf-text)]"
                  >
                    {recipient.role === "Team Leader" ? (
                      <UserRound size={13} />
                    ) : (
                      <Users size={13} />
                    )}
                    {recipient.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No recipients available for this selection.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
              Notification Type
            </label>

            <select
              value={form.notification_type}
              onChange={(event) =>
                updateField("notification_type", event.target.value)
              }
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
            >
              <option value="announcement">Announcement</option>
              <option value="project">Project Update</option>
              <option value="task">Task Update</option>
              <option value="reminder">Reminder</option>
              <option value="general">General Message</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
              Related Project (Optional)
            </label>

            <select
              value={form.project_id}
              onChange={(event) => {
                setForm((previous) => ({
                  ...previous,
                  project_id: event.target.value,
                  task_id: "",
                }));
              }}
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
            >
              <option value="">No project linked</option>
              {projects.map((project) => {
                const id = String(project.id || project._id);

                return (
                  <option key={id} value={id}>
                    {project.name || project.title || "Project"}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
            <ListTodo size={15} />
            Related Task (Optional)
          </label>

          <select
            value={form.task_id}
            onChange={(event) => updateField("task_id", event.target.value)}
            className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
          >
            <option value="">No task linked</option>
            {availableTasks.map((task) => {
              const id = String(task.id || task._id);

              return (
                <option key={id} value={id}>
                  {task.title}
                </option>
              );
            })}
          </select>
        </div>

        <Input
          label="Notification Title"
          value={form.title}
          onChange={(event) => updateField("title", event.target.value)}
          placeholder="Enter a clear notification title"
          maxLength={150}
          required
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
            Message
          </label>

          <textarea
            value={form.message}
            onChange={(event) => updateField("message", event.target.value)}
            placeholder="Write your message to the team..."
            rows={5}
            maxLength={2000}
            required
            className="w-full resize-y rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-3 text-sm text-[var(--tf-text)] outline-none transition focus:border-primary"
          />

          <div className="mt-1 text-right text-xs text-[var(--tf-muted)]">
            {form.message.length}/2000
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-[var(--tf-border)] pt-5 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setForm(initialForm);
              setError("");
            }}
            disabled={sending}
          >
            Clear Form
          </Button>

          <Button
            type="submit"
            disabled={sending || recipients.length === 0}
          >
            {sending ? (
              <>
                <LoaderCircle size={16} className="mr-2 animate-spin" />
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
