import { useEffect, useState } from "react";
import {
  X,
  CalendarDays,
  FolderKanban,
  UserRound,
  Clock3,
  MessageSquare,
  Send,
  Paperclip,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  FileText,
  Users,
  Crown,
  BriefcaseBusiness,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import Input from "../../../components/ui/Input";
import ProgressBar from "../../../components/ui/ProgressBar";
import LoadingState from "../../../components/ui/LoadingState";

import MemberTaskSubmission from "./MemberTaskSubmission";
import memberTaskService from "../../services/memberTaskService";

const statusConfig = {
  todo: { label: "To Do", variant: "neutral" },
  in_progress: { label: "In Progress", variant: "info" },
  review: { label: "In Review", variant: "warning" },
  changes_requested: {
    label: "Changes Requested",
    variant: "danger",
  },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

const priorityConfig = {
  low: { label: "Low", variant: "neutral" },
  medium: { label: "Medium", variant: "info" },
  high: { label: "High", variant: "warning" },
  urgent: { label: "Urgent", variant: "danger" },
};

function formatDate(value) {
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

// Never display a MongoDB ID as a person's or project's name.
function getDisplayName(value, fallback = "Not available") {
  if (!value) return fallback;

  if (typeof value === "object") {
    return (
      value.name || value.full_name || value.username || value.title || fallback
    );
  }

  const text = String(value);

  // MongoDB ObjectId is 24 hexadecimal characters.
  if (/^[a-f\d]{24}$/i.test(text)) {
    return fallback;
  }

  return text;
}

function getList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.comments)) return response.comments;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="shrink-0 rounded-lg bg-[var(--tf-surface-secondary)] p-2 text-[var(--tf-muted)]">
        <Icon size={16} />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--tf-muted)]">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-[var(--tf-text)]">
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

export default function MemberTaskDetails({
  task,
  loading = false,
  onClose,
  onUpdateProgress,
  onSubmitTask,
  onRefresh,
}) {
  const [progress, setProgress] = useState(0);
  const [savingProgress, setSavingProgress] = useState(false);
  const [progressError, setProgressError] = useState("");
  const [submissionOpen, setSubmissionOpen] = useState(false);

  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentSending, setCommentSending] = useState(false);
  const [commentError, setCommentError] = useState("");

  useEffect(() => {
    setProgress(Number(task?.progress) || 0);
    setProgressError("");
    setSubmissionOpen(false);
    setCommentText("");
    setCommentError("");
    setComments([]);

    if (!task?.id) return;

    let active = true;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);

        const response = await memberTaskService.getComments(task.id);

        if (active) {
          setComments(getList(response));
        }
      } catch (error) {
        if (active) {
          setCommentError(
            error?.response?.data?.detail ||
              error?.message ||
              "Unable to load task discussion.",
          );
        }
      } finally {
        if (active) setCommentsLoading(false);
      }
    };

    loadComments();

    return () => {
      active = false;
    };
  }, [task?.id]);

  if (!task && !loading) return null;

  const status = statusConfig[task?.status] || {
    label: task?.status || "Unknown",
    variant: "neutral",
  };

  const priority = priorityConfig[task?.priority] || {
    label: task?.priority || "Unknown",
    variant: "neutral",
  };

  const isEditable =
    task?.status !== "review" &&
    task?.status !== "completed" &&
    task?.status !== "cancelled";

  const canSubmit =
    task?.status === "todo" ||
    task?.status === "in_progress" ||
    task?.status === "changes_requested";

  const submission = task?.submission || {};

  const attachmentUrls = Array.isArray(submission.attachment_urls)
    ? submission.attachment_urls
    : [];

  // -------------------------------------
  // TASK DETAIL DISPLAY VALUES
  // -------------------------------------

  const projectName = getDisplayName(
    task?.project?.name || task?.project_name || task?.project,
  );

  const teamName = getDisplayName(
    task?.team?.name || task?.team_name || task?.team,
  );

  const createdByName = getDisplayName(
    task?.creator?.name || task?.created_by_name || task?.created_by,
  );

  const teamLeaderName = getDisplayName(
    task?.team_leader?.name ||
      task?.team?.team_leader?.name ||
      task?.team_leader_name ||
      task?.team?.team_leader,
  );

  const teamManagerName = getDisplayName(
    task?.team_manager?.name ||
      task?.team?.team_manager?.name ||
      task?.team_manager_name ||
      task?.team?.team_manager,
  );

  const reviewerName = getDisplayName(
    submission?.reviewer?.name ||
      submission?.reviewer_name ||
      submission?.reviewer_id,
  );

  const submitterName = getDisplayName(
    submission?.submitter?.name ||
      submission?.submitted_by_name ||
      submission?.submitted_by,
  );

  const handleProgressSave = async () => {
    if (!task?.id) return;

    const nextProgress = Number(progress);

    if (
      !Number.isInteger(nextProgress) ||
      nextProgress < 0 ||
      nextProgress > 99
    ) {
      setProgressError("Progress must be a whole number between 0 and 99.");
      return;
    }

    try {
      setSavingProgress(true);
      setProgressError("");

      await onUpdateProgress?.(task.id, nextProgress);
    } catch (error) {
      setProgressError(error.message || "Unable to update task progress.");
    } finally {
      setSavingProgress(false);
    }
  };

  const handleSubmission = async (data) => {
    if (!task?.id) return;
    await onSubmitTask?.(task.id, data);
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();

    const message = commentText.trim();

    if (!message || !task?.id) return;

    try {
      setCommentSending(true);
      setCommentError("");

      await memberTaskService.addComment(task.id, message);

      // Fetch the canonical comment response from the backend.
      const refreshed = await memberTaskService.getComments(task.id);

      setComments(getList(refreshed));
      setCommentText("");
    } catch (error) {
      setCommentError(
        error?.response?.data?.detail ||
          error?.message ||
          "Unable to send your comment.",
      );
    } finally {
      setCommentSending(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[60] flex justify-end bg-black/50 backdrop-blur-sm">
        <div className="tf-anim-fade h-full w-full max-w-2xl overflow-y-auto border-l border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-surface)]/95 px-5 py-4 backdrop-blur">
            <div>
              <p className="text-xs font-medium text-[var(--tf-muted)]">
                My Tasks / Details
              </p>

              <h2 className="mt-1 text-base font-bold text-[var(--tf-text)]">
                Task Details
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onRefresh}
                disabled={loading}
              >
                <RefreshCw size={15} />
                Refresh
              </Button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close task details"
                className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {loading || !task ? (
            <LoadingState message="Loading task details..." />
          ) : (
            <div className="space-y-5 p-5">
              {/* Task Overview */}
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={status.variant}>{status.label}</Badge>

                  <Badge variant={priority.variant}>
                    {priority.label} Priority
                  </Badge>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-[var(--tf-text)]">
                    {task.title}
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
                    {task.description || "No task description provided."}
                  </p>
                </div>

                {/* Task Information */}
                <div className="border-t border-[var(--tf-border)] pt-4">
                  <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
                    Task Information
                  </h3>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <InfoItem
                      icon={FolderKanban}
                      label="Project"
                      value={projectName}
                    />

                    <InfoItem icon={Users} label="Team" value={teamName} />

                    <InfoItem
                      icon={CalendarDays}
                      label="Due Date"
                      value={formatDate(task.due_date)}
                    />

                    <InfoItem
                      icon={UserRound}
                      label="Created By"
                      value={createdByName}
                    />

                    <InfoItem
                      icon={Crown}
                      label="Team Leader"
                      value={teamLeaderName}
                    />

                    <InfoItem
                      icon={BriefcaseBusiness}
                      label="Team Manager"
                      value={teamManagerName}
                    />

                    <InfoItem
                      icon={Clock3}
                      label="Last Updated"
                      value={formatDate(task.updated_at)}
                    />
                  </div>
                </div>
              </Card>

              {/* Task Progress */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--tf-text)]">
                    Task Progress
                  </h3>

                  <span className="text-sm font-bold text-[var(--tf-primary)]">
                    {task.progress ?? 0}%
                  </span>
                </div>

                <ProgressBar
                  value={task.progress ?? 0}
                  color={task.status === "completed" ? "success" : "primary"}
                />

                {isEditable && (
                  <div className="space-y-3 border-t border-[var(--tf-border)] pt-4">
                    <label
                      htmlFor="member-task-progress"
                      className="block text-xs font-semibold text-[var(--tf-text)]"
                    >
                      Update progress (0–99%)
                    </label>

                    <div className="flex items-center gap-3">
                      <input
                        id="member-task-progress"
                        type="range"
                        min="0"
                        max="99"
                        step="1"
                        value={Math.min(99, Math.max(0, progress))}
                        onChange={(event) => {
                          setProgress(Number(event.target.value));
                          setProgressError("");
                        }}
                        className="min-w-0 flex-1 accent-[var(--tf-primary)]"
                      />

                      <span className="w-12 text-right text-sm font-bold text-[var(--tf-text)]">
                        {progress}%
                      </span>
                    </div>

                    <p className="text-xs text-[var(--tf-muted)]">
                      When your work is complete, use Submit for Review instead
                      of setting progress to 100%.
                    </p>

                    {progressError && (
                      <p className="flex items-center gap-2 text-xs text-[var(--tf-danger)]">
                        <AlertCircle size={14} />
                        {progressError}
                      </p>
                    )}

                    <Button
                      size="sm"
                      onClick={handleProgressSave}
                      loading={savingProgress}
                      disabled={
                        savingProgress ||
                        progress === Number(task.progress ?? 0)
                      }
                    >
                      Save Progress
                    </Button>
                  </div>
                )}
              </Card>

              {/* Reviewer Feedback */}
              {task.status === "changes_requested" && task.review_note && (
                <div className="rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--tf-danger)]">
                    <AlertCircle size={17} />
                    Reviewer Feedback
                  </div>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
                    {task.review_note}
                  </p>

                  <p className="mt-2 text-xs text-[var(--tf-muted)]">
                    Reviewed on {formatDate(task.reviewed_at)}
                  </p>
                </div>
              )}

              {/* Approved */}
              {task.status === "completed" && (
                <div className="rounded-xl border border-[var(--tf-success)]/30 bg-[var(--tf-success)]/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--tf-success)]">
                    <CheckCircle2 size={17} />
                    Task Approved
                  </div>

                  {task.review_note && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--tf-text)]">
                      {task.review_note}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-[var(--tf-muted)]">
                    Reviewed on {formatDate(task.reviewed_at)}
                  </p>
                </div>
              )}

              {/* Latest Submission */}
              {submission.submission_note && (
                <Card className="space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText size={17} className="text-[var(--tf-primary)]" />

                    <h3 className="text-sm font-bold text-[var(--tf-text)]">
                      Latest Submission
                    </h3>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
                    {submission.submission_note}
                  </p>

                  <p className="text-xs text-[var(--tf-muted)]">
                    Submitted on {formatDate(submission.submitted_at)}
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <InfoItem
                      icon={UserRound}
                      label="Submitted By"
                      value={submitterName}
                    />

                    <InfoItem
                      icon={Crown}
                      label="Assigned Reviewer"
                      value={reviewerName}
                    />
                  </div>

                  {attachmentUrls.length > 0 && (
                    <div className="space-y-2 border-t border-[var(--tf-border)] pt-3">
                      <p className="text-xs font-semibold text-[var(--tf-text)]">
                        Attachments
                      </p>

                      {attachmentUrls.map((url, index) => (
                        <a
                          key={`${url}-${index}`}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 break-all text-xs text-[var(--tf-primary)] hover:underline"
                        >
                          <Paperclip size={13} className="shrink-0" />
                          {url}
                        </a>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {/* Submit Task */}
              {canSubmit && (
                <Card className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--tf-text)]">
                      {task.status === "changes_requested"
                        ? "Resubmit Updated Task"
                        : "Finished Your Work?"}
                    </h3>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      Submit your work to your Team Leader for review.
                    </p>
                  </div>

                  <Button onClick={() => setSubmissionOpen(true)}>
                    <Send size={15} />
                    Submit for Review
                  </Button>
                </Card>
              )}

              {/* Task Discussion */}
              <Card className="space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare
                    size={17}
                    className="text-[var(--tf-primary)]"
                  />

                  <h3 className="text-sm font-bold text-[var(--tf-text)]">
                    Task Discussion
                  </h3>

                  <Badge>{comments.length}</Badge>
                </div>

                {commentError && (
                  <div className="rounded-lg bg-[var(--tf-danger)]/5 p-3 text-xs text-[var(--tf-danger)]">
                    {commentError}
                  </div>
                )}

                {commentsLoading ? (
                  <p className="text-xs text-[var(--tf-muted)]">
                    Loading discussion...
                  </p>
                ) : comments.length === 0 ? (
                  <p className="rounded-lg bg-[var(--tf-surface-secondary)] p-4 text-center text-xs text-[var(--tf-muted)]">
                    No comments yet. Start the discussion.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-3 overflow-y-auto">
                    {comments.map((comment, index) => (
                      <div
                        key={comment.id || comment._id || index}
                        className="rounded-xl bg-[var(--tf-surface-secondary)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[var(--tf-text)]">
                            {comment.author_name || "Team member"}
                          </p>

                          <p className="text-[10px] text-[var(--tf-muted)]">
                            {formatDate(comment.created_at)}
                          </p>
                        </div>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-[var(--tf-muted)]">
                          {comment.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleCommentSubmit}
                  className="flex items-end gap-2 border-t border-[var(--tf-border)] pt-4"
                >
                  <div className="min-w-0 flex-1">
                    <Input
                      value={commentText}
                      onChange={(event) => setCommentText(event.target.value)}
                      placeholder="Write a comment..."
                      maxLength={3000}
                      aria-label="Write a task comment"
                    />
                  </div>

                  <Button
                    type="submit"
                    size="md"
                    loading={commentSending}
                    disabled={!commentText.trim() || commentSending}
                  >
                    <Send size={15} />
                    Send
                  </Button>
                </form>
              </Card>
            </div>
          )}
        </div>
      </div>

      <MemberTaskSubmission
        task={task}
        open={submissionOpen}
        onClose={() => setSubmissionOpen(false)}
        onSubmit={handleSubmission}
      />
    </>
  );
}
