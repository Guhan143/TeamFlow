
import { useState } from "react";
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  Clock3,
  UserRound,
} from "lucide-react";

import CommentForm from "./CommentForm";

function getUserId(user) {
  if (!user) return "";

  return String(
    user.id || user._id || user.user_id || ""
  );
}

function getAuthorName(comment) {
  const user = comment.author;

  if (!user) return `User ${String(comment.user_id).slice(-6)}`;

  const fullName = [
    user.first_name,
    user.last_name,
  ].filter(Boolean).join(" ");

  return (
    user.full_name ||
    user.name ||
    fullName ||
    user.username ||
    user.email ||
    "Team Member"
  );
}

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CommentItem({
  comment,
  currentUser,
  onUpdate,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isOwner =
    getUserId(currentUser) === String(comment.user_id);

  const handleUpdate = async (content) => {
    setSubmitting(true);

    try {
      const success = await onUpdate(comment.id, content);

      if (success) {
        setEditing(false);
      }

      return success;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);

    if (!window.confirm("Delete this comment?")) return;

    await onDelete(comment.id);
  };

  const authorName = getAuthorName(comment);

  return (
    <article className="flex gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
        <UserRound size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="break-words text-sm font-semibold text-[var(--tf-text)]">
                {authorName}
              </h4>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--tf-muted)]">
                <Clock3 size={12} />
                <span>{formatDate(comment.created_at)}</span>

                {comment.updated_at && (
                  <span className="text-[var(--tf-primary)]">
                    Edited
                  </span>
                )}
              </div>
            </div>

            {isOwner && !editing && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((previous) => !previous)}
                  className="rounded-lg p-1.5 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]"
                  aria-label="Comment actions"
                >
                  <MoreHorizontal size={19} />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-9 z-20 w-36 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] p-1 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--tf-text)] hover:bg-[var(--tf-surface-secondary)]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {!editing && (
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--tf-text)]">
              {comment.content}
            </p>
          )}

          {editing && (
            <div className="mt-4">
              <CommentForm
                initialValue={comment.content}
                isEditing
                submitting={submitting}
                onSubmit={handleUpdate}
                onCancel={() => setEditing(false)}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
