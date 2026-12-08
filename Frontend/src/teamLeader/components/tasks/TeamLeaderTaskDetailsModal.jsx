
import { useEffect, useState } from "react";
import {
  X,
  CalendarDays,
  UsersRound,
  FolderKanban,
  MessageSquare,
  Send,
  Clock3,
} from "lucide-react";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

export default function TeamLeaderTaskDetailsModal({
  task,
  onClose,
  onProgressUpdate,
  onLoadComments,
  onAddComment,
  savingProgress = false,
}) {
  const [progress, setProgress] = useState(task?.progress || 0);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    if (!task) return;

    setProgress(task.progress || 0);
    setComments([]);
    setComment("");
    setCommentError("");

    let active = true;

    const load = async () => {
      setLoadingComments(true);
      try {
        const result = await onLoadComments(task.id || task._id);
        if (active) {
          const items = result?.items || result?.comments || result || [];
          setComments(Array.isArray(items) ? items : []);
        }
      } catch (err) {
        if (active) {
          setCommentError(
            err?.response?.data?.detail || "Unable to load comments."
          );
        }
      } finally {
        if (active) setLoadingComments(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [task, onLoadComments]);

  if (!task) return null;

  const taskId = task.id || task._id;
  const locked = ["completed", "cancelled", "review"].includes(task.status);

  const handleProgress = async () => {
    await onProgressUpdate(taskId, Number(progress));
  };

  const handleComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;

    setSendingComment(true);
    setCommentError("");

    try {
      const result = await onAddComment(taskId, comment.trim());
      const newComment = result?.comment || result;

      if (newComment && typeof newComment === "object") {
        setComments((previous) => [...previous, newComment]);
      } else {
        const refreshed = await onLoadComments(taskId);
        setComments(refreshed?.items || refreshed?.comments || refreshed || []);
      }

      setComment("");
    } catch (err) {
      setCommentError(
        err?.response?.data?.detail ||
        err?.message ||
        "Unable to add comment."
      );
    } finally {
      setSendingComment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-surface)] px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
              Task Details
            </p>
            <h2 className="mt-1 text-lg font-bold text-[var(--tf-text)]">
              {task.title}
            </h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]">
            <X size={19} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <Info icon={FolderKanban} label="Project" value={task.project_name || task.project?.name} />
            <Info icon={UsersRound} label="Team" value={task.team_name || task.team?.name} />
            <Info icon={CalendarDays} label="Deadline" value={formatDate(task.due_date)} />
            <Info icon={Clock3} label="Created" value={formatDate(task.created_at)} />
          </div>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-[var(--tf-text)]">Description</h3>
            <p className="whitespace-pre-wrap rounded-xl bg-[var(--tf-surface-secondary)] p-4 text-sm leading-6 text-[var(--tf-muted)]">
              {task.description || "No description provided."}
            </p>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--tf-text)]">Task Progress</h3>
              <span className="text-sm font-bold text-[var(--tf-primary)]">{progress}%</span>
            </div>

            <input
              type="range"
              min="0"
              max="99"
              step="5"
              disabled={locked}
              value={Math.min(99, progress)}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[var(--tf-primary)]"
            />

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-[var(--tf-muted)]">
                {locked ? "Progress cannot be changed in this status." : "Update progress below 100%; submit separately for review."}
              </span>
              {!locked && (
                <button
                  type="button"
                  onClick={handleProgress}
                  disabled={savingProgress || progress === task.progress}
                  className="rounded-lg bg-[var(--tf-primary)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {savingProgress ? "Updating..." : "Update Progress"}
                </button>
              )}
            </div>
          </section>

          {task.submission && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-[var(--tf-text)]">Latest Submission</h3>
              <div className="rounded-xl border border-[var(--tf-border)] p-4">
                <p className="whitespace-pre-wrap text-sm text-[var(--tf-text)]">
                  {task.submission.submission_note || "No submission note."}
                </p>
                <p className="mt-3 text-xs text-[var(--tf-muted)]">
                  Submitted by {task.submission.submitted_by_name || "—"} · {formatDate(task.submission.submitted_at)}
                </p>
                {task.review_note && (
                  <p className="mt-3 rounded-lg bg-orange-500/10 p-3 text-sm text-orange-600">
                    Review feedback: {task.review_note}
                  </p>
                )}
              </div>
            </section>
          )}

          <section>
            <div className="mb-3 flex items-center gap-2">
              <MessageSquare size={17} className="text-[var(--tf-primary)]" />
              <h3 className="text-sm font-semibold text-[var(--tf-text)]">Comments</h3>
            </div>

            {loadingComments ? (
              <p className="text-sm text-[var(--tf-muted)]">Loading comments...</p>
            ) : comments.length ? (
              <div className="mb-4 max-h-52 space-y-3 overflow-y-auto">
                {comments.map((item, index) => (
                  <div key={item.id || item._id || index} className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
                    <div className="flex justify-between gap-3">
                      <span className="text-xs font-semibold text-[var(--tf-text)]">
                        {item.user_name || item.author_name || item.created_by_name || "Team member"}
                      </span>
                      <span className="text-[10px] text-[var(--tf-muted)]">
                        {formatDate(item.created_at)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--tf-muted)]">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mb-3 text-sm text-[var(--tf-muted)]">
                No comments yet.
              </p>
            )}

            {commentError && (
              <p className="mb-3 text-xs text-red-500">{commentError}</p>
            )}

            <form onSubmit={handleComment} className="flex gap-2">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment..."
                className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]"
              />
              <button
                type="submit"
                disabled={sendingComment || !comment.trim()}
                className="flex items-center gap-2 rounded-xl bg-[var(--tf-primary)] px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Send size={15} />
                Send
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[var(--tf-border)] p-3">
      <Icon size={17} className="mt-0.5 text-[var(--tf-primary)]" />
      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">{label}</p>
        <p className="mt-1 truncate text-sm font-medium text-[var(--tf-text)]">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}
