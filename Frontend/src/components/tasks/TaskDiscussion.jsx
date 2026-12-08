import { useCallback, useEffect, useState } from "react";
import { MessageSquare, RefreshCw, Send, AlertCircle } from "lucide-react";

import taskService from "../../services/taskService";

function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load task discussion."
  );
}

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

export default function TaskDiscussion({ taskId }) {
  const [comments, setComments] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadComments = useCallback(async () => {
    if (!taskId) {
      setComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await taskService.getTaskComments(taskId);

      const data = Array.isArray(response)
        ? response
        : response?.items || response?.comments || [];

      setComments(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

 
const handleSubmit = async (event) => {
  event.preventDefault();

  const trimmedMessage = message.trim();

  if (!trimmedMessage || submitting || !taskId) return;

  setSubmitting(true);
  setError("");

  try {
    const response = await taskService.addTaskComment(
      taskId,
      trimmedMessage,
    );

    const newComment = response?.comment || response;

    // A valid comment must contain its message and comment identity.
    if (
      (newComment?.id || newComment?._id) &&
      typeof newComment?.message === "string"
    ) {
      setComments((previous) => [...previous, newComment]);
      setMessage("");
    } else {
      // Backend returned a task or an unexpected response.
      // Reload comments from the comments endpoint.
      await loadComments();
      setMessage("");
    }
  } catch (err) {
    setError(getErrorMessage(err));
  } finally {
    setSubmitting(false);
  }
};


  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--tf-border)] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5">
            <MessageSquare size={19} className="text-[var(--tf-primary)]" />
          </div>

          <div>
            <h3 className="font-semibold text-[var(--tf-text)]">
              Task Discussion
            </h3>
            <p className="text-xs text-[var(--tf-muted)]">
              {comments.length} messages
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadComments}
          disabled={loading}
          aria-label="Refresh discussion"
          className="rounded-lg border border-[var(--tf-border)] p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="space-y-4 p-5">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p className="break-words">{error}</p>
          </div>
        )}

        {/* Comments */}
        {loading ? (
          <p className="py-5 text-center text-sm text-[var(--tf-muted)]">
            Loading discussion...
          </p>
        ) : comments.length === 0 ? (
          <div className="py-7 text-center">
            <MessageSquare
              size={25}
              className="mx-auto text-[var(--tf-muted)]"
            />
            <p className="mt-2 text-sm font-medium text-[var(--tf-text)]">
              No messages yet
            </p>
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Start the conversation with your team.
            </p>
          </div>
        ) : (
          <div className="max-h-80 space-y-4 overflow-y-auto">
            {[...comments]
              .sort(
                (a, b) =>
                  new Date(a.created_at).getTime() -
                  new Date(b.created_at).getTime(),
              )
              .map((comment) => (
                <div key={comment.id || comment._id} className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-sm font-semibold text-[var(--tf-primary)]">
                    {comment.author_name?.charAt(0)?.toUpperCase() || "U"}
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl border border-[var(--tf-border)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--tf-text)]">
                        {comment.author_name || "Unknown user"}
                      </p>

                      <span className="text-[11px] text-[var(--tf-muted)]">
                        {formatDate(comment.created_at)}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] capitalize text-[var(--tf-primary)]">
                      {(comment.author_role || "member").replaceAll("_", " ")}
                    </p>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--tf-text)]">
                      {comment.message}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* New comment */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--tf-border)] pt-4"
        >
          <label
            htmlFor="task-comment"
            className="mb-2 block text-xs font-semibold text-[var(--tf-text)]"
          >
            Add a message
          </label>

          <div className="flex items-end gap-2">
            <textarea
              id="task-comment"
              rows={2}
              maxLength={2000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write a message to your team..."
              disabled={submitting}
              className="min-w-0 flex-1 resize-y rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)] disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!message.trim() || submitting}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--tf-primary)] px-3.5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={15} />
              <span className="hidden sm:inline">
                {submitting ? "Sending..." : "Send"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
