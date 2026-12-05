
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
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] focus-within:border-[var(--tf-primary)]">
        <div className="flex items-center gap-2 border-b border-[var(--tf-border)] px-4 py-3">
          <MessageSquare
            size={16}
            className="text-[var(--tf-muted)]"
          />

          <span className="text-sm font-medium text-[var(--tf-text)]">
            {isEditing ? "Edit comment" : "Write a comment"}
          </span>
        </div>

        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Share your thoughts with the team..."
          rows={3}
          maxLength={2000}
          required
          className="w-full resize-y bg-transparent px-4 py-3 text-sm text-[var(--tf-text)] outline-none placeholder:text-[var(--tf-muted)]"
        />

        <div className="flex items-center justify-between border-t border-[var(--tf-border)] px-4 py-2">
          <span className="text-xs text-[var(--tf-muted)]">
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
              <Send size={15} />
              {isEditing ? "Save Changes" : "Post Comment"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
