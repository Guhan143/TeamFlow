
import {
  X,
  CalendarDays,
  FolderKanban,
  UsersRound,
  ClipboardList,
  FileText,
  Clock3,
  Paperclip,
  UserRound,
  Code2,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";

import TaskDiscussion from "../../../components/tasks/TaskDiscussion";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "In Review",
  changes_requested: "Changes Requested",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_VARIANTS = {
  todo: "neutral",
  in_progress: "info",
  review: "warning",
  changes_requested: "danger",
  completed: "success",
  cancelled: "neutral",
};

const PRIORITY_VARIANTS = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "danger",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function getId(value) {
  if (value === null || value === undefined) return "";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (typeof value === "object") {
    const id =
      value.id ??
      value._id ??
      value.$oid ??
      value.user_id ??
      value.member_id ??
      value.project_id ??
      value.team_id;

    return id ? getId(id) : "";
  }

  return "";
}

function getName(value, fallback = "") {
  if (!value) return fallback;

  if (typeof value === "string") {
    return value;
  }

  return (
    value.name ||
    value.full_name ||
    value.username ||
    value.display_name ||
    value.project_name ||
    value.team_name ||
    fallback
  );
}

function formatDate(value, includeTime = false) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  });
}

// --------------------------------------------------
// DETAIL ITEM
// --------------------------------------------------

function DetailItem({
  label,
  value,
  fallback = "—",
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[var(--tf-muted)]">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-[var(--tf-text)]">
        {value || fallback}
      </p>
    </div>
  );
}

// --------------------------------------------------
// MEMBER NORMALIZATION
// --------------------------------------------------

function normalizeMember(member) {
  if (!member) return null;

  if (typeof member === "string") {
    return {
      id: member,
      name: "Unknown Member",
      email: "",
      designation: "",
      skills: [],
    };
  }

  const id = getId(member);

  if (!id) return null;

  return {
    id,
    name: getName(member, "Unknown Member"),
    email: member.email || "",
    designation:
      member.designation ||
      member.designation_name ||
      "",
    skills: Array.isArray(member.skills)
      ? member.skills
      : [],
  };
}

// --------------------------------------------------
// GET TEAM MEMBERS
// --------------------------------------------------

function getTeamMembers(task) {
  const members = Array.isArray(task.team_members)
    ? task.team_members
    : Array.isArray(task.team?.members)
      ? task.team.members
      : [];

  return members
    .map(normalizeMember)
    .filter(Boolean);
}

// --------------------------------------------------
// GET ASSIGNED MEMBERS
// --------------------------------------------------

function getAssignedMembers(task) {
  const assignedIds = Array.isArray(task.assigned_member_ids)
    ? task.assigned_member_ids.map(getId).filter(Boolean)
    : [];

  const populatedMembers = Array.isArray(task.assigned_members)
    ? task.assigned_members
    : [];

  const teamMembers = getTeamMembers(task);

  const memberLookup = new Map();

  [...teamMembers, ...populatedMembers]
    .map(normalizeMember)
    .filter(Boolean)
    .forEach((member) => {
      memberLookup.set(member.id, member);
    });

  return assignedIds
    .map((id) => memberLookup.get(id))
    .filter(Boolean);
}

// --------------------------------------------------
// TEAM LEADER
// --------------------------------------------------

function getTeamLeader(task) {
  const leader =
    task.team_leader ||
    task.team?.team_leader ||
    null;

  const name =
    getName(leader, "") ||
    task.team_leader_name ||
    task.team?.team_leader_name ||
    "";

  const designation =
    leader?.designation ||
    task.team_leader_designation ||
    "";

  return {
    id: getId(leader),
    name: name || "Not assigned",
    designation,
  };
}

// --------------------------------------------------
// PROJECT AND TEAM NAMES
// --------------------------------------------------

function getProjectDisplayName(task) {
  return (
    task.project_name ||
    getName(task.project, "") ||
    task.project_details?.name ||
    task.project_details?.project_name ||
    "Project details unavailable"
  );
}

function getTeamDisplayName(task) {
  return (
    task.team_name ||
    getName(task.team, "") ||
    task.team_details?.name ||
    task.team_details?.team_name ||
    "Team details unavailable"
  );
}

// --------------------------------------------------
// PERSON ITEM
// --------------------------------------------------

function PersonItem({
  person,
  icon: Icon = UserRound,
}) {
  const displayName = person.name || "Name unavailable";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary-soft)] text-sm font-semibold text-[var(--tf-primary)]">
        {initials || <Icon size={18} />}
      </div>

      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-[var(--tf-text)]">
          {displayName}
        </p>

        {person.designation && (
          <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
            {person.designation}
          </p>
        )}

        {person.email && (
          <p className="mt-0.5 break-all text-xs text-[var(--tf-muted)]">
            {person.email}
          </p>
        )}

        {person.skills?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {person.skills.map((skill, index) => (
              <Badge
                key={`${skill}-${index}`}
                variant="neutral"
              >
                {skill}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function ManagerTaskDetails({
  task,
  onClose,
}) {
  if (!task) return null;

  const taskId = getId(task.id || task._id);

  const teamMembers = getTeamMembers(task);
  const assignedMembers = getAssignedMembers(task);
  const teamLeader = getTeamLeader(task);

  const submission = task.submission || null;

  const attachments = Array.isArray(submission?.attachment_urls)
    ? submission.attachment_urls
    : [];

  const projectName = getProjectDisplayName(task);
  const teamName = getTeamDisplayName(task);

  const reviewedOn =
    task.reviewed_at ||
    submission?.reviewed_at ||
    null;

  const reviewNote =
    task.review_note ||
    submission?.review_note ||
    "";

  const isReviewed = Boolean(reviewedOn || task.reviewed_by);

  const assignedIds = Array.isArray(task.assigned_member_ids)
    ? task.assigned_member_ids
    : [];

  const assignedCount = assignedIds.length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close task details"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[var(--tf-border)] bg-[var(--tf-bg)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--tf-border)] p-5">
          <div className="flex min-w-0 items-start gap-3">
            <div className="rounded-xl bg-[var(--tf-primary-soft)] p-3 text-[var(--tf-primary)]">
              <ClipboardList size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-[var(--tf-text)]">
                Task Details
              </h2>

              <p className="mt-1 break-all text-xs text-[var(--tf-muted)]">
                Task ID: {taskId || "Unavailable"}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            title="Close"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Task Information */}
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-[var(--tf-text)]">
                  {task.title || "Untitled Task"}
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
                  {task.description || "No task description provided."}
                </p>
              </div>

              <Badge
                variant={STATUS_VARIANTS[task.status] || "neutral"}
              >
                {STATUS_LABELS[task.status] || task.status || "Unknown"}
              </Badge>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Badge
                variant={PRIORITY_VARIANTS[task.priority] || "neutral"}
              >
                {task.priority || "medium"} priority
              </Badge>

              {task.status === "review" && (
                <Badge variant="warning">
                  Awaiting review
                </Badge>
              )}

              {task.status === "changes_requested" && (
                <Badge variant="danger">
                  Changes requested
                </Badge>
              )}
            </div>
          </Card>

          {/* Progress */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-[var(--tf-text)]">
                Task Progress
              </h3>

              <span className="text-sm font-semibold text-[var(--tf-text)]">
                {Number(task.progress) || 0}%
              </span>
            </div>

            <ProgressBar
              value={Number(task.progress) || 0}
              showLabel={false}
              height={8}
            />
          </Card>

          {/* Project and Team */}
          <Card>
            <h3 className="mb-4 font-semibold text-[var(--tf-text)]">
              Project & Team
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <FolderKanban
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--tf-primary)]"
                />

                <DetailItem
                  label="Project"
                  value={projectName}
                />
              </div>

              <div className="flex items-start gap-3">
                <UsersRound
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--tf-primary)]"
                />

                <DetailItem
                  label="Team"
                  value={teamName}
                />
              </div>
            </div>
          </Card>

          {/* Team Leader */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <UserRound
                size={18}
                className="text-[var(--tf-primary)]"
              />

              <h3 className="font-semibold text-[var(--tf-text)]">
                Team Leader
              </h3>
            </div>

            {teamLeader.name !== "Not assigned" ? (
              <PersonItem
                person={teamLeader}
                icon={UserRound}
              />
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No Team Leader assigned to this team.
              </p>
            )}
          </Card>

          {/* All Team Members */}
          <Card>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[var(--tf-text)]">
                  Team Members
                </h3>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  All members belonging to this team.
                </p>
              </div>

              <Badge variant="info">
                {teamMembers.length}{" "}
                {teamMembers.length === 1 ? "Member" : "Members"}
              </Badge>
            </div>

            {teamMembers.length > 0 ? (
              <div className="space-y-3">
                {teamMembers.map((member) => (
                  <PersonItem
                    key={member.id}
                    person={member}
                    icon={UserRound}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No team members found.
              </p>
            )}
          </Card>

          {/* Assigned Task Members */}
          <Card>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[var(--tf-text)]">
                  Assigned Members
                </h3>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Members assigned specifically to this task.
                </p>
              </div>

              <Badge variant="info">
                {assignedCount}{" "}
                {assignedCount === 1 ? "Member" : "Members"}
              </Badge>
            </div>

            {assignedMembers.length > 0 ? (
              <div className="space-y-3">
                {assignedMembers.map((member) => (
                  <PersonItem
                    key={member.id}
                    person={member}
                    icon={UserRound}
                  />
                ))}
              </div>
            ) : assignedCount > 0 ? (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="text-sm font-medium text-amber-600">
                  Member names are unavailable
                </p>

                <p className="mt-1 text-xs text-amber-600/80">
                  {assignedCount} member(s) are assigned, but their
                  profiles could not be matched with the team member list.
                </p>
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No members assigned to this task yet.
              </p>
            )}
          </Card>

          {/* Timeline */}
          <Card>
            <h3 className="mb-4 font-semibold text-[var(--tf-text)]">
              Timeline
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <CalendarDays
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--tf-primary)]"
                />

                <DetailItem
                  label="Due Date"
                  value={formatDate(task.due_date)}
                />
              </div>

              <div className="flex items-start gap-3">
                <Clock3
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--tf-primary)]"
                />

                <DetailItem
                  label="Created On"
                  value={formatDate(task.created_at)}
                />
              </div>
            </div>
          </Card>

          {/* Submission */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <FileText
                size={18}
                className="text-[var(--tf-primary)]"
              />

              <h3 className="font-semibold text-[var(--tf-text)]">
                Submission
              </h3>
            </div>

            {submission ? (
              <div className="space-y-4">
                <DetailItem
                  label="Submitted On"
                  value={formatDate(submission.submitted_at, true)}
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Submission Note
                  </p>

                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--tf-text)]">
                    {submission.submission_note || "No submission note."}
                  </p>
                </div>

                {attachments.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <Paperclip
                        size={15}
                        className="text-[var(--tf-muted)]"
                      />

                      <p className="text-xs font-medium text-[var(--tf-muted)]">
                        Attachments ({attachments.length})
                      </p>
                    </div>

                    <div className="space-y-2">
                      {attachments.map((url, index) => (
                        <a
                          key={`${url}-${index}`}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="block break-all rounded-lg border border-[var(--tf-border)] px-3 py-2 text-sm text-[var(--tf-primary)] transition hover:bg-[var(--tf-surface-secondary)] hover:underline"
                        >
                          Attachment {index + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No submission has been received yet.
              </p>
            )}
          </Card>

          {/* Task Discussion */}
          <TaskDiscussion taskId={taskId} />

          {/* Review Information */}
          {submission && (
            <Card>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[var(--tf-text)]">
                    Review Information
                  </h3>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    Reviewer feedback and submission review status.
                  </p>
                </div>

                <Badge variant={isReviewed ? "success" : "neutral"}>
                  {isReviewed ? "Reviewed" : "Not reviewed"}
                </Badge>
              </div>

              <div className="space-y-4">
                <DetailItem
                  label="Reviewed On"
                  value={
                    reviewedOn
                      ? formatDate(reviewedOn, true)
                      : "Not reviewed yet"
                  }
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Reviewer Feedback
                  </p>

                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--tf-text)]">
                    {reviewNote ||
                      (isReviewed
                        ? "No feedback was provided by the reviewer."
                        : "Feedback will appear here after the assigned reviewer reviews the submission.")}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--tf-border)] p-4">
          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
