
import { useEffect, useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";

import Button from "../ui/Button";

export default function CommentForm({
  onSubmit,
  initialValue = "",
  isEditing = false,
  onCancel,
  submitting = false,
}) {
  const [content, setContent] = useState(initialValue);

  useEffect(() => {
    setContent(initialValue);
  }, [initialValue]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent) return;

    const success = await onSubmit(trimmedContent);

    if (success && !isEditing) {
      setContent("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div
        className={`overflow-hidden rounded-2xl border bg-[var(--tf-surface)] transition-all duration-200 ${
          isEditing
            ? "border-[var(--tf-primary)]/50 shadow-sm shadow-[var(--tf-primary)]/5"
            : "border-[var(--tf-border)] focus-within:border-[var(--tf-primary)]/60 focus-within:shadow-sm"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--tf-primary)]/10">
              <MessageSquare
                size={15}
                className="text-[var(--tf-primary)]"
              />
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--tf-text)]">
                {isEditing ? "Edit comment" : "Add to the discussion"}
              </p>
              <p className="text-xs text-[var(--tf-muted)]">
                {isEditing
                  ? "Update your comment"
                  : "Share something with your team"}
              </p>
            </div>
          </div>

          {isEditing && (
            <span className="rounded-full bg-[var(--tf-primary)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--tf-primary)]">
              Editing
            </span>
          )}
        </div>

        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write your comment here..."
          rows={isEditing ? 3 : 4}
          maxLength={2000}
          required
          disabled={submitting}
          className="min-h-[100px] w-full resize-y bg-transparent px-4 py-4 text-sm leading-6 text-[var(--tf-text)] outline-none placeholder:text-[var(--tf-muted)] disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]/40 px-4 py-3">
          <span
            className={`text-xs ${
              content.length >= 1900
                ? "text-amber-500"
                : "text-[var(--tf-muted)]"
            }`}
          >
            {content.length}/2000 characters
          </span>

          <div className="flex items-center gap-2">
            {isEditing && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onCancel}
                disabled={submitting}
              >
                <X size={15} />
                Cancel
              </Button>
            )}

            <Button
              type="submit"
              size="sm"
              variant="primary"
              disabled={!content.trim() || submitting}
              loading={submitting}
            >
              <Send size={14} />
              {isEditing ? "Save Changes" : "Post Comment"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
