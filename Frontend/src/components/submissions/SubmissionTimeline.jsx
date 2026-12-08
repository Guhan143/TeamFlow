
import {
  CheckCircle2,
  Clock3,
  FileText,
  MessageSquare,
  RefreshCcw,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import Badge from "../ui/Badge";
import SubmissionAttachments from "./SubmissionAttachments";

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getDecision = (entry) =>
  entry?.review?.decision ??
  entry?.decision ??
  null;

export default function SubmissionTimeline({
  history = [],
  currentSubmission,
}) {
  const entries = Array.isArray(history) ? [...history] : [];

  // Display a current submission if the backend has not yet
  // migrated older records into submission_history.
  if (
    entries.length === 0 &&
    currentSubmission
  ) {
    entries.push({
      attempt: 1,
      submitted_by_name: currentSubmission.submitted_by_name,
      submitted_by_role: currentSubmission.submitted_by_role,
      submission_note: currentSubmission.submission_note,
      attachment_urls: currentSubmission.attachment_urls ?? [],
      submitted_at: currentSubmission.submitted_at,
      reviewer_name: currentSubmission.reviewer_name,
      reviewer_role: currentSubmission.reviewer_role,
      review: currentSubmission.review ?? null,
    });
  }

  entries.sort(
    (a, b) => Number(a.attempt ?? 0) - Number(b.attempt ?? 0),
  );

  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--tf-border)] p-6 text-center">
        <Clock3
          size={22}
          className="mx-auto text-[var(--tf-muted)]"
        />
        <p className="mt-2 text-sm font-semibold text-[var(--tf-text)]">
          No submission history
        </p>
        <p className="mt-1 text-xs text-[var(--tf-muted)]">
          Submission attempts will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="relative space-y-5">
      {entries.map((entry, index) => {
        const review = entry.review;
        const decision = getDecision(entry);
        const isAdminOverride =
          Boolean(review?.is_admin_override) ||
          Boolean(entry.is_admin_override);

        return (
          <div
            key={`${entry.attempt ?? index}-${entry.submitted_at ?? index}`}
            className="relative pl-9"
          >
            {index !== entries.length - 1 && (
              <div className="absolute bottom-[-22px] left-[11px] top-7 w-px bg-[var(--tf-border)]" />
            )}

            <div className="absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              {index === 0 ? (
                <FileText size={13} />
              ) : (
                <RefreshCcw size={13} />
              )}
            </div>

            <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[var(--tf-text)]">
                    Submission attempt {entry.attempt ?? index + 1}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--tf-muted)]">
                    {formatDate(entry.submitted_at)}
                  </p>
                </div>

                {decision ? (
                  <Badge
                    variant={
                      decision === "approved"
                        ? "success"
                        : "danger"
                    }
                  >
                    {decision === "approved"
                      ? "Approved"
                      : "Changes Requested"}
                  </Badge>
                ) : (
                  <Badge variant="warning">Awaiting Review</Badge>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--tf-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <UserRound size={13} />
                  {entry.submitted_by_name || "Submitter"}
                </span>

                {entry.submitted_by_role && (
                  <span className="capitalize">
                    {entry.submitted_by_role.replaceAll("_", " ")}
                  </span>
                )}
              </div>

              {entry.submission_note && (
                <div className="mt-3 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--tf-muted)]">
                    Submission note
                  </p>
                  <p className="whitespace-pre-wrap text-xs leading-5 text-[var(--tf-text)]">
                    {entry.submission_note}
                  </p>
                </div>
              )}

              {entry.attachment_urls?.length > 0 && (
                <div className="mt-3">
                  <SubmissionAttachments
                    attachments={entry.attachment_urls}
                  />
                </div>
              )}

              {review && (
                <div className="mt-4 border-t border-[var(--tf-border)] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-xs font-bold text-[var(--tf-text)]">
                      {isAdminOverride ? (
                        <ShieldCheck
                          size={15}
                          className="text-[var(--tf-primary)]"
                        />
                      ) : (
                        <CheckCircle2
                          size={15}
                          className="text-[var(--tf-success)]"
                        />
                      )}

                      {isAdminOverride
                        ? "Admin override"
                        : "Review decision"}
                    </p>

                    <span className="text-[11px] text-[var(--tf-muted)]">
                      {formatDate(review.reviewed_at)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[var(--tf-muted)]">
                    Reviewed by{" "}
                    <span className="font-semibold text-[var(--tf-text)]">
                      {review.reviewed_by_name ||
                        entry.reviewed_by_name ||
                        entry.reviewer_name ||
                        (isAdminOverride ? "Admin" : "Reviewer")}
                    </span>
                  </p>

                  {review.review_note && (
                    <div className="mt-3 flex gap-2 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
                      <MessageSquare
                        size={14}
                        className="mt-0.5 shrink-0 text-[var(--tf-muted)]"
                      />
                      <p className="whitespace-pre-wrap text-xs leading-5 text-[var(--tf-text)]">
                        {review.review_note}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
