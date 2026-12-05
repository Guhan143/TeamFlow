import { useEffect, useState } from "react";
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

import projectService from "../../services/projectService";
import { getTeamById } from "../../services/teamService";
import { usersService } from "../../services/usersService";

import ActivityTimeline from "../activities/ActivityTimeline";
import CommentSection from "../comments/CommentSection";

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

function getDisplayName(data, type) {
  if (!data) return null;

  if (type === "project") {
    return (
      data.project_name || data.name || data.title || data.project?.name || null
    );
  }

  if (type === "team") {
    return data.team_name || data.name || data.team?.name || null;
  }

  const fullName = [data.first_name, data.last_name].filter(Boolean).join(" ");

  return (
    data.full_name ||
    data.name ||
    fullName ||
    data.username ||
    data.email ||
    null
  );
}

function InfoItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-[var(--tf-surface-secondary)] p-2 text-[var(--tf-muted)]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">{label}</p>

        <div className="mt-1 break-all text-sm font-medium text-[var(--tf-text)]">
          {children || "—"}
        </div>
      </div>
    </div>
  );
}

export default function TaskDetails({ task, onClose, currentUser }) {
  const [relatedNames, setRelatedNames] = useState({
    project: "",
    team: "",
    creator: "",
  });

  const [namesLoading, setNamesLoading] = useState(false);

  useEffect(() => {
    if (!task) return;

    let cancelled = false;

    const fetchRelatedNames = async () => {
      setNamesLoading(true);

      const [projectResult, teamResult, creatorResult] =
        await Promise.allSettled([
          task.project_id
            ? projectService.getProjectById(task.project_id)
            : Promise.resolve(null),

          task.team_id ? getTeamById(task.team_id) : Promise.resolve(null),

          task.created_by
            ? usersService.getUserById(task.created_by)
            : Promise.resolve(null),
        ]);

      if (cancelled) return;

      setRelatedNames({
        project:
          projectResult.status === "fulfilled"
            ? getDisplayName(projectResult.value, "project")
            : null,

        team:
          teamResult.status === "fulfilled"
            ? getDisplayName(teamResult.value, "team")
            : null,

        creator:
          creatorResult.status === "fulfilled"
            ? getDisplayName(creatorResult.value, "user")
            : null,
      });

      setNamesLoading(false);
    };

    fetchRelatedNames();

    return () => {
      cancelled = true;
    };
  }, [task?.id, task?._id, task?.project_id, task?.team_id, task?.created_by]);

  if (!task) return null;

  const taskId = String(task.id || task._id || "");
  const projectId =
    typeof task.project_id === "object"
      ? String(task.project_id?.id || task.project_id?._id || "")
      : String(task.project_id || "");
  const status = statusConfig[task.status] || {
    label: task.status || "Unknown",
    style: "bg-slate-500/10 text-slate-500",
  };

  const priorityStyle = priorityConfig[task.priority] || priorityConfig.medium;

  const progress = Math.min(100, Math.max(0, Number(task.progress) || 0));

  const dueDate = task.due_date
    ? new Date(task.due_date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—";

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
              View task information and submission details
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
          {/* Task title */}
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
              {progress === 100
                ? "Work submitted for review."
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
                {dueDate}
              </InfoItem>

              <InfoItem icon={FolderKanban} label="Project">
                {namesLoading
                  ? "Loading..."
                  : relatedNames.project || "Project unavailable"}
              </InfoItem>

              <InfoItem icon={UsersRound} label="Team">
                {namesLoading
                  ? "Loading..."
                  : relatedNames.team || "Team unavailable"}
              </InfoItem>

              <InfoItem icon={User} label="Created by">
                {namesLoading
                  ? "Loading..."
                  : relatedNames.creator || "User unavailable"}
              </InfoItem>
              <InfoItem icon={Users} label="Assigned members">
                {task.assigned_member_ids?.length || 0} members
              </InfoItem>
            </div>
          </section>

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

              {task.submission.attachment_urls?.length > 0 && (
                <div className="mt-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Paperclip size={16} />

                    <p className="text-sm font-semibold text-[var(--tf-text)]">
                      Attachments
                    </p>
                  </div>

                  <div className="space-y-2">
                    {task.submission.attachment_urls.map((url, index) => (
                      <a
                        key={`${url}-${index}`}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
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
          {task.review_note && (
            <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <h4 className="font-semibold text-[var(--tf-text)]">
                Review feedback
              </h4>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
                {task.review_note}
              </p>

              {task.reviewed_at && (
                <p className="mt-3 text-xs text-[var(--tf-muted)]">
                  Reviewed on:{" "}
                  {new Date(task.reviewed_at).toLocaleDateString("en-IN")}
                </p>
              )}
            </section>
          )}

          {/* Task Activity History */}
          <ActivityTimeline taskId={taskId} />

          {/* Task Comments */}
          <CommentSection
            projectId={projectId}
            taskId={taskId}
            currentUser={currentUser}
          />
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
