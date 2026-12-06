
import { useState } from "react";
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  Clock3,
  UserRound,
  Check,
} from "lucide-react";

import CommentForm from "./CommentForm";

function getUserId(user) {
  if (!user) return "";

  return String(user.id || user._id || user.user_id || "");
}

function getAuthorName(comment) {
  const user = comment.author;

  if (!user) {
    return `User ${String(comment.user_id || "").slice(-6)}`;
  }

  const fullName = [user.first_name, user.last_name]
    .filter(Boolean)
    .join(" ");

  return (
    user.full_name ||
    user.name ||
    fullName ||
    user.username ||
    user.email ||
    "Team Member"
  );
}

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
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

  const authorName = getAuthorName(comment);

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

  return (
    <article className="group flex gap-3 sm:gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--tf-primary)]/15 bg-[var(--tf-primary)]/10 text-xs font-bold text-[var(--tf-primary)]">
        {authorName !== "Team Member" && authorName
          ? getInitials(authorName)
          : <UserRound size={18} />}
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={`rounded-2xl border bg-[var(--tf-surface)] p-4 transition-all duration-200 sm:p-5 ${
            editing
              ? "border-[var(--tf-primary)]/40 shadow-sm"
              : "border-[var(--tf-border)] hover:border-[var(--tf-primary)]/25 hover:shadow-sm"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="break-words text-sm font-semibold text-[var(--tf-text)]">
                  {authorName}
                </h4>

                {isOwner && (
                  <span className="rounded-full bg-[var(--tf-primary)]/10 px-2 py-0.5 text-[10px] font-medium text-[var(--tf-primary)]">
                    You
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--tf-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Clock3 size={12} />
                  {formatDate(comment.created_at)}
                </span>

                {comment.updated_at && (
                  <span className="inline-flex items-center gap-1 text-[var(--tf-primary)]">
                    <Check size={12} />
                    Edited
                  </span>
                )}
              </div>
            </div>

            {isOwner && !editing && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setMenuOpen((previous) => !previous)}
                  className="rounded-lg p-2 text-[var(--tf-muted)] transition-colors hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
                  aria-label="Comment actions"
                  aria-expanded={menuOpen}
                >
                  <MoreHorizontal size={19} />
                </button>

                {menuOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close comment menu"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setMenuOpen(false)}
                    />

                    <div className="absolute right-0 top-10 z-20 w-40 overflow-hidden rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-1.5 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(true);
                          setMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-[var(--tf-text)] transition-colors hover:bg-[var(--tf-surface-secondary)]"
                      >
                        <Pencil size={14} />
                        Edit comment
                      </button>

                      <button
                        type="button"
                        onClick={handleDelete}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-red-500 transition-colors hover:bg-red-500/10"
                      >
                        <Trash2 size={14} />
                        Delete comment
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {!editing && (
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-[var(--tf-text)]">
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
