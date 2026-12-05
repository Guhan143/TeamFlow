import { useCallback, useEffect, useMemo, useState } from "react";
import { MessageSquare, RefreshCw, AlertCircle } from "lucide-react";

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

function getUserId(user) {
  if (!user) return "";

  return String(user.id || user._id || user.user_id || "");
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

      // The backend returns project and task comments together.
      // Filter here when this component is used in TaskDetails.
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

  // Resolve comment author IDs into readable names.
  useEffect(() => {
    let cancelled = false;

    const resolveAuthors = async () => {
      if (!comments.length) return;

      const uniqueIds = [
        ...new Set(
          comments.map((comment) => String(comment.user_id)).filter(Boolean),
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
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      ),
    [comments],
  );

  if (!projectId) {
    return (
      <div className="rounded-xl border border-[var(--tf-border)] p-5 text-sm text-[var(--tf-muted)]">
        Project information is unavailable. Comments cannot be loaded.
      </div>
    );
  }

  return (
    <section className="space-y-5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3">
            <MessageSquare size={21} className="text-[var(--tf-primary)]" />
          </div>

          <div>
            <h3 className="font-semibold text-[var(--tf-text)]">
              {taskId ? "Task Discussion" : "Project Discussion"}
            </h3>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {comments.length} {comments.length === 1 ? "comment" : "comments"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadComments}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--tf-border)] px-3 py-2 text-sm text-[var(--tf-text)] hover:bg-[var(--tf-surface-secondary)] disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-600">
          {success}
        </div>
      )}

      {/* Comment form */}
      <CommentForm onSubmit={handleCreate} submitting={submitting} />

      {/* Comments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[var(--tf-text)]">
            Conversation
          </h4>

          <span className="text-xs text-[var(--tf-muted)]">Oldest first</span>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex gap-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-[var(--tf-surface-secondary)]" />

                <div className="flex-1 space-y-2 rounded-xl border border-[var(--tf-border)] p-4">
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
    </section>
  );
}
