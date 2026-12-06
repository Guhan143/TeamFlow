
import { MessageSquare, Users } from "lucide-react";

export default function CommentEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]/40 px-6 py-14 text-center">
      <div className="relative mb-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10 ring-8 ring-[var(--tf-primary)]/5">
          <MessageSquare
            size={28}
            strokeWidth={1.7}
            className="text-[var(--tf-primary)]"
          />
        </div>
        <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--tf-surface)] bg-[var(--tf-surface-secondary)]">
          <Users size={13} className="text-[var(--tf-muted)]" />
        </span>
      </div>

      <h3 className="text-base font-semibold text-[var(--tf-text)]">
        No comments yet
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--tf-muted)]">
        Every great collaboration starts with a conversation. Share an update,
        ask a question, or leave a note for your team.
      </p>

      <div className="mt-5 flex items-center gap-2 text-xs font-medium text-[var(--tf-primary)]">
        <MessageSquare size={14} />
        Start the conversation
      </div>
    </div>
  );
}
