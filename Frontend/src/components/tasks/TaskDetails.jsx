import {
  X,
  CalendarDays,
  Users,
  User,
  FolderKanban,
  UsersRound,
  Clock3,
  Flag,
  CheckCircle2,
  Paperclip,
  ClipboardList,
} from "lucide-react";

import ActivityTimeline from "../activities/ActivityTimeline";
import TaskDiscussion from "./TaskDiscussion";

const statusConfig = {
  todo: {
    label: "To Do",
    style: "bg-slate-500/10 text-slate-500",
  },
  in_progress: {
    label: "In Progress",
    style: "bg-sky-500/10 text-sky-500",
  },
  review: {
    label: "In Review",
    style: "bg-amber-500/10 text-amber-600",
  },
  changes_requested: {
    label: "Changes Requested",
    style: "bg-orange-500/10 text-orange-500",
  },
  completed: {
    label: "Completed",
    style: "bg-emerald-500/10 text-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    style: "bg-red-500/10 text-red-500",
  },
};

const priorityConfig = {
  low: "bg-slate-500/10 text-slate-500",
  medium: "bg-sky-500/10 text-sky-500",
  high: "bg-orange-500/10 text-orange-500",
  urgent: "bg-red-500/10 text-red-500",
};

function getId(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value.id || value._id || "");
  }

  return String(value);
}

function getDisplayName(value) {
  if (!value) return "";

  if (typeof value === "string") return value;

  return (
    value.name ||
    value.full_name ||
    [value.first_name, value.last_name].filter(Boolean).join(" ") ||
    value.username ||
    value.email ||
    ""
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function InfoItem({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="rounded-lg bg-[var(--tf-surface-secondary)] p-2 text-[var(--tf-muted)]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">{label}</p>

        <div className="mt-1 break-words text-sm font-medium text-[var(--tf-text)]">
          {children || "—"}
        </div>
      </div>
    </div>
  );
}

function PersonItem({ member }) {
  const name = getDisplayName(member);

  if (!name) return null;

  return (
    <div className="flex items-center gap-3 rounded-lg border border-[var(--tf-border)] p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-sm font-semibold text-[var(--tf-primary)]">
        {name.charAt(0).toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
          {name}
        </p>

        {member.designation && (
          <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
            {member.designation}
          </p>
        )}
      </div>
    </div>
  );
}

export default function TaskDetails({ task, onClose, currentUser }) {
  if (!task) return null;

  const taskId = getId(task.id || task._id);

  const status = statusConfig[task.status] || {
    label: task.status || "Unknown",
    style: "bg-slate-500/10 text-slate-500",
  };

  const priorityStyle = priorityConfig[task.priority] || priorityConfig.medium;

  const progress = Math.min(100, Math.max(0, Number(task.progress) || 0));

  // Use information already present in the task response.
  const projectName =
    getDisplayName(task.project) ||
    task.project_name ||
    "Project details unavailable";

  const teamName =
    getDisplayName(task.team) || task.team_name || "Team details unavailable";

  const creatorName =
    getDisplayName(task.created_by_user) ||
    task.created_by_name ||
    (getId(task.created_by) && getId(task.created_by) === getId(currentUser)
      ? getDisplayName(currentUser)
      : "") ||
    "Creator details unavailable";

  const assignedMembers = Array.isArray(task.assigned_members)
    ? task.assigned_members
    : [];

  const assignedCount = Array.isArray(task.assigned_member_ids)
    ? task.assigned_member_ids.length
    : assignedMembers.length;

  const attachments = Array.isArray(task.submission?.attachment_urls)
    ? task.submission.attachment_urls
    : [];

  const submissionRole =
    task.submission?.submitted_by_role === "team_leader"
      ? "Team Leader"
      : task.submission?.submitted_by_role === "member"
        ? "Member"
        : "Team Member";
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--tf-text)]">
              Task details
            </h2>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              View task information, progress and submissions.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]"
            aria-label="Close task details"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-7 overflow-y-auto p-6">
          {/* Task title and status */}
          <section>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}
              >
                {status.label}
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${priorityStyle}`}
              >
                {task.priority || "Medium"} Priority
              </span>
            </div>

            <h3 className="mt-4 text-xl font-bold text-[var(--tf-text)]">
              {task.title}
            </h3>

            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
              {task.description || "No description provided."}
            </p>
          </section>

          {/* Progress */}
          <section className="rounded-xl border border-[var(--tf-border)] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock3 size={17} className="text-[var(--tf-muted)]" />

                <span className="text-sm font-semibold text-[var(--tf-text)]">
                  Task progress
                </span>
              </div>

              <span className="text-sm font-bold text-[var(--tf-primary)]">
                {progress}%
              </span>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
              <div
                className="h-full rounded-full bg-[var(--tf-primary)] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-[var(--tf-muted)]">
              {task.status === "review"
                ? "Your work is waiting for review."
                : task.status === "completed"
                  ? "This task has been completed."
                  : task.status === "changes_requested"
                    ? "Changes have been requested. Update your work and resubmit."
                    : `${progress}% of the task completed.`}
            </p>
          </section>

          {/* Task information */}
          <section>
            <div className="mb-5 flex items-center gap-2">
              <ClipboardList size={18} className="text-[var(--tf-primary)]" />

              <h4 className="font-semibold text-[var(--tf-text)]">
                Task information
              </h4>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <InfoItem icon={Flag} label="Priority">
                <span className="capitalize">{task.priority || "Medium"}</span>
              </InfoItem>

              <InfoItem icon={CalendarDays} label="Due date">
                {formatDate(task.due_date)}
              </InfoItem>

              <InfoItem icon={FolderKanban} label="Project">
                {projectName}
              </InfoItem>

              <InfoItem icon={UsersRound} label="Team">
                {teamName}
              </InfoItem>

              <InfoItem icon={User} label="Created by">
                {creatorName}
              </InfoItem>

              <InfoItem icon={Users} label="Assigned members">
                {assignedCount} members
              </InfoItem>
            </div>
          </section>

          {/* Assigned member names when populated */}
          {assignedMembers.length > 0 && (
            <section>
              <h4 className="mb-3 font-semibold text-[var(--tf-text)]">
                Assigned Members
              </h4>

              <div className="space-y-2">
                {assignedMembers.map((member) => (
                  <PersonItem key={getId(member)} member={member} />
                ))}
              </div>
            </section>
          )}

          {/* Submission */}
          {task.submission && (
            <section className="rounded-xl border border-[var(--tf-border)] p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-500" />

                <h4 className="font-semibold text-[var(--tf-text)]">
                  Submission
                </h4>
              </div>

              <p className="mt-4 text-xs font-medium text-[var(--tf-muted)]">
                SUBMISSION NOTE
              </p>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
                {task.submission.submission_note || "No submission note."}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--tf-muted)]">
                <span>Submitted by: {submissionRole}</span>

                {task.submission.submitted_at && (
                  <span>{formatDateTime(task.submission.submitted_at)}</span>
                )}
              </div>

              {attachments.length > 0 && (
                <div className="mt-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Paperclip size={16} />

                    <p className="text-sm font-semibold text-[var(--tf-text)]">
                      Attachments
                    </p>
                  </div>

                  <div className="space-y-2">
                    {attachments.map((url, index) => (
                      <a
                        key={`${url}-${index}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block break-all rounded-lg bg-[var(--tf-surface-secondary)] p-3 text-sm text-[var(--tf-primary)] hover:underline"
                      >
                        Attachment {index + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Review feedback */}
          {(task.review_note || task.reviewed_at) && (
            <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <h4 className="font-semibold text-[var(--tf-text)]">
                Review feedback
              </h4>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
                {task.review_note || "No additional review comments."}
              </p>

              {task.reviewed_at && (
                <p className="mt-3 text-xs text-[var(--tf-muted)]">
                  Reviewed on: {formatDateTime(task.reviewed_at)}
                </p>
              )}
            </section>
          )}

          {/* Task Activity History */}
          <ActivityTimeline taskId={taskId} />

          {/* Task Discussion */}
          <TaskDiscussion taskId={taskId} />
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--tf-border)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-[var(--tf-border)] px-4 py-2.5 text-sm font-semibold text-[var(--tf-text)] hover:bg-[var(--tf-surface-secondary)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
