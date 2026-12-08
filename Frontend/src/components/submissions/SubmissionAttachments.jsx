
import { ExternalLink, FileText, Paperclip } from "lucide-react";

export default function SubmissionAttachments({
  attachments = [],
}) {
  const files = Array.isArray(attachments) ? attachments : [];

  if (files.length === 0) {
    return (
      <p className="text-xs text-[var(--tf-muted)]">
        No attachments submitted.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {files.map((attachment, index) => {
        const url =
          typeof attachment === "string"
            ? attachment
            : attachment?.url ?? attachment?.file_url;

        if (!url) return null;

        const name =
          typeof attachment === "object"
            ? attachment.name ?? attachment.filename
            : null;

        const displayName =
          name ||
          decodeURIComponent(url.split("/").pop()?.split("?")[0] || "") ||
          `Attachment ${index + 1}`;

        return (
          <a
            key={`${url}-${index}`}
            href={url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 transition-colors hover:border-[var(--tf-primary)]/50 hover:bg-[var(--tf-surface-secondary)]"
          >
            <span className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
              <FileText size={17} />
            </span>

            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[var(--tf-text)]">
              {displayName}
            </span>

            <ExternalLink
              size={15}
              className="shrink-0 text-[var(--tf-muted)]"
            />
          </a>
        );
      })}

      <p className="flex items-center gap-1 text-[11px] text-[var(--tf-muted)]">
        <Paperclip size={12} />
        {files.length} attachment{files.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
