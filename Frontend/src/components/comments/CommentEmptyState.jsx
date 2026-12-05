
import { MessageSquare } from "lucide-react";

export default function CommentEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--tf-border)] px-6 py-12 text-center">
      <div className="mb-4 rounded-full bg-[var(--tf-surface-secondary)] p-4">
        <MessageSquare
          size={25}
          className="text-[var(--tf-muted)]"
        />
      </div>

      <h3 className="font-semibold text-[var(--tf-text)]">
        No comments yet
      </h3>

      <p className="mt-2 max-w-sm text-sm text-[var(--tf-muted)]">
        Start the conversation. Share updates, ask questions,
        and collaborate with your team.
      </p>
    </div>
  );
}
