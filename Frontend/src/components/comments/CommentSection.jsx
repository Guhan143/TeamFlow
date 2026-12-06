
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MessageSquare,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  MessagesSquare,
} from "lucide-react";

import commentService from "../../services/commentService";
import { usersService } from "../../services/usersService";

import CommentForm from "./CommentForm";
import CommentList from "./CommentList";

function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getCommentId(comment) {
  return String(comment.id || comment._id || "");
}

export default function CommentSection({
  projectId,
  taskId = null,
  currentUser = null,
}) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadComments = useCallback(async () => {
    if (!projectId) {
      setComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await commentService.getProjectComments(projectId);

      const data = Array.isArray(response)
        ? response
        : response?.comments || [];

      // Keep project-level and task-level discussions separate.
      const filteredComments = taskId
        ? data.filter(
            (comment) => String(comment.task_id || "") === String(taskId),
          )
        : data.filter((comment) => !comment.task_id);

      setComments(filteredComments);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId, taskId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  // Resolve author IDs into readable user details.
  useEffect(() => {
    let cancelled = false;

    const resolveAuthors = async () => {
      if (!comments.length) return;

      const uniqueIds = [
        ...new Set(
          comments
            .map((comment) => String(comment.user_id))
            .filter(Boolean),
        ),
      ];

      const results = await Promise.all(
        uniqueIds.map(async (userId) => {
          try {
            const user = await usersService.getUserById(userId);
            return [userId, user];
          } catch {
            return [userId, null];
          }
        }),
      );

      if (cancelled) return;

      const usersById = Object.fromEntries(results);

      setComments((previous) =>
        previous.map((comment) => ({
          ...comment,
          author: usersById[String(comment.user_id)] || null,
        })),
      );
    };

    resolveAuthors();

    return () => {
      cancelled = true;
    };
  }, [comments.map((comment) => comment.user_id).join("|")]);

  const handleCreate = async (content) => {
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await commentService.createComment({
        project_id: projectId,
        task_id: taskId || null,
        content,
      });

      await loadComments();
      setSuccess("Comment posted successfully.");

      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (commentId, content) => {
    setError("");
    setSuccess("");

    try {
      await commentService.updateComment(commentId, content);

      setComments((previous) =>
        previous.map((comment) =>
          getCommentId(comment) === String(commentId)
            ? {
                ...comment,
                content,
                updated_at: new Date().toISOString(),
              }
            : comment,
        ),
      );

      setSuccess("Comment updated successfully.");

      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    }
  };

  const handleDelete = async (commentId) => {
    setError("");
    setSuccess("");

    try {
      await commentService.deleteComment(commentId);

      setComments((previous) =>
        previous.filter(
          (comment) => getCommentId(comment) !== String(commentId),
        ),
      );

      setSuccess("Comment deleted successfully.");

      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    }
  };

  const sortedComments = useMemo(
    () =>
      [...comments].sort(
        (a, b) =>
          new Date(a.created_at).getTime() -
          new Date(b.created_at).getTime(),
      ),
    [comments],
  );

  if (!projectId) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">
        <div className="rounded-xl bg-amber-500/10 p-2.5">
          <AlertCircle size={19} className="text-amber-500" />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[var(--tf-text)]">
            Discussion unavailable
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Project information is unavailable. Comments cannot be loaded.
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm">
      {/* Discussion header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tf-border)] px-5 py-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10">
            <MessagesSquare
              size={21}
              className="text-[var(--tf-primary)]"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-[var(--tf-text)]">
                {taskId ? "Task Discussion" : "Project Discussion"}
              </h3>

              <span className="rounded-full bg-[var(--tf-primary)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--tf-primary)]">
                {comments.length}
              </span>
            </div>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Collaborate, share updates, and keep everyone informed.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadComments}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--tf-text)] transition-colors hover:bg-[var(--tf-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        {/* Feedback messages */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3.5">
            <AlertCircle
              size={17}
              className="mt-0.5 shrink-0 text-red-500"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-red-500">
                Something went wrong
              </p>
              <p className="mt-1 break-words text-xs leading-5 text-red-500/90">
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              className="text-xs font-medium text-red-500 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-3">
            <CheckCircle2
              size={17}
              className="shrink-0 text-emerald-500"
            />
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              {success}
            </p>
          </div>
        )}

        {/* New comment */}
        <CommentForm
          onSubmit={handleCreate}
          submitting={submitting}
        />

        {/* Conversation */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-semibold text-[var(--tf-text)]">
                <MessageSquare
                  size={15}
                  className="text-[var(--tf-muted)]"
                />
                Conversation
              </h4>
              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Messages from your team
              </p>
            </div>

            <span className="rounded-lg bg-[var(--tf-surface-secondary)] px-2.5 py-1.5 text-xs text-[var(--tf-muted)]">
              Oldest first
            </span>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex animate-pulse gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-[var(--tf-surface-secondary)]" />

                  <div className="flex-1 space-y-3 rounded-2xl border border-[var(--tf-border)] p-4">
                    <div className="h-3 w-28 rounded bg-[var(--tf-surface-secondary)]" />
                    <div className="h-3 w-full rounded bg-[var(--tf-surface-secondary)]" />
                    <div className="h-3 w-2/3 rounded bg-[var(--tf-surface-secondary)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <CommentList
              comments={sortedComments}
              currentUser={currentUser}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>
    </section>
  );
}
