
import {
  FolderKanban,
  UserRound,
  CalendarDays,
  Flag,
  FileText,
  ExternalLink,
  ClipboardCheck,
  Clock,
  Users,
  ShieldCheck,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";
import SectionHeader from "../../../components/ui/SectionHeader";

const normalizeStatus = (status) =>
  String(status || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const formatStatus = (status) => {
  if (!status) return "Not Available";

  return String(status)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
};

const getStatusVariant = (status) => {
  const variants = {
    waiting: "warning",
    "on hold": "warning",
    approved: "success",
    completed: "success",
    "changes requested": "danger",
    "tl review": "info",
    "manager review": "info",
    "not submitted": "neutral",
  };

  return variants[normalizeStatus(status)] || "neutral";
};

const formatDateTime = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-[var(--tf-text)]">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function ReviewStage({
  title,
  subtitle,
  status,
  reviewer,
  reviewedAt,
  comments,
}) {
  return (
    <div className="rounded-xl border border-[var(--tf-border)] p-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <ClipboardCheck size={18} />
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--tf-text)]">
              {title}
            </h4>

            {subtitle && (
              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <Badge variant={getStatusVariant(status)}>
          {formatStatus(status)}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-[var(--tf-muted)]">
            Reviewed By
          </p>

          <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
            {reviewer || "Not reviewed yet"}
          </p>
        </div>

        <div>
          <p className="text-xs text-[var(--tf-muted)]">
            Reviewed At
          </p>

          <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
            {reviewedAt
              ? formatDateTime(reviewedAt)
              : "Pending"}
          </p>
        </div>
      </div>

      {comments && (
        <div className="mt-4 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
          <p className="text-xs font-semibold text-[var(--tf-muted)]">
            Review Comments
          </p>

          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
            {comments}
          </p>
        </div>
      )}
    </div>
  );
}

export default function TeamLeaderCompletionDetails({
  project,
  onReview,
  onClose,
}) {
  if (!project) return null;

  const completion = project.completion_review || {};

  const teamLeaderReviews =
    completion.team_leader_reviews || [];

  const managerReview =
    completion.manager_review || {};

  const evidenceLinks =
    completion.evidence_links || [];

  const myReview = project.my_team_leader_review;

  const approvedReviews = teamLeaderReviews.filter(
    (review) =>
      normalizeStatus(review.status) === "approved"
  ).length;

  const totalReviews = teamLeaderReviews.length;

  const approvalPercentage =
    totalReviews > 0
      ? Math.round(
          (approvedReviews / totalReviews) * 100
        )
      : 0;

  const overallStatus = normalizeStatus(
    completion.status
  );

  const myStatus = normalizeStatus(myReview?.status);

  const canReview =
    overallStatus === "tl review" &&
    ["waiting", "on hold"].includes(myStatus);

  return (
    <div className="space-y-5">
      {/* Project heading */}
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <FolderKanban size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[var(--tf-text)]">
                {project.name || project.project_name || "Untitled Project"}
              </h2>

              <p className="mt-1 text-sm leading-6 text-[var(--tf-muted)]">
                {project.description ||
                  "No project description available."}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant={getStatusVariant(completion.status)}>
                  {formatStatus(completion.status)}
                </Badge>

                {project.priority && (
                  <Badge variant="neutral">
                    {formatStatus(project.priority)} Priority
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {onClose && (
              <Button
                variant="outline"
                onClick={onClose}
              >
                Close
              </Button>
            )}

            {canReview && (
              <Button onClick={() => onReview?.(project)}>
                <ClipboardCheck size={16} />
                Review Submission
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Project information */}
      <Card>
        <SectionHeader
          title="Project Information"
          description="Project details and submission information"
          icon={FolderKanban}
        />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <InfoItem
            icon={UserRound}
            label="Submitted By"
            value={completion.submitted_by_name}
          />

          <InfoItem
            icon={CalendarDays}
            label="Submitted Date"
            value={formatDateTime(completion.submitted_at)}
          />

          <InfoItem
            icon={Flag}
            label="Project Progress"
            value={`${Number(project.progress) || 0}%`}
          />

          <InfoItem
            icon={CalendarDays}
            label="Start Date"
            value={formatDateTime(project.start_date)}
          />

          <InfoItem
            icon={CalendarDays}
            label="End Date"
            value={formatDateTime(project.end_date)}
          />

          <InfoItem
            icon={Users}
            label="Assigned Teams"
            value={`${teamLeaderReviews.length} team(s)`}
          />
        </div>
      </Card>

      {/* Completion notes */}
      <Card>
        <SectionHeader
          title="Completion Summary"
          description="Notes submitted by the member"
          icon={FileText}
        />

        <div className="mt-4 rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--tf-text)]">
            {completion.completion_notes ||
              "No completion notes provided."}
          </p>
        </div>

        <div className="mt-5">
          <h4 className="text-sm font-semibold text-[var(--tf-text)]">
            Supporting Evidence
          </h4>

          {evidenceLinks.length > 0 ? (
            <div className="mt-3 space-y-2">
              {evidenceLinks.map((link, index) => (
                <a
                  key={`${link}-${index}`}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--tf-border)] p-3 text-sm text-[var(--tf-primary)] transition-colors hover:bg-[var(--tf-primary)]/5"
                >
                  <span className="min-w-0 truncate">
                    Evidence {index + 1}
                  </span>

                  <ExternalLink
                    size={15}
                    className="shrink-0"
                  />
                </a>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--tf-muted)]">
              No evidence links submitted.
            </p>
          )}
        </div>
      </Card>

      {/* Team Leader approval progress */}
      <Card>
        <SectionHeader
          title="Team Leader Approval"
          description="Approval progress across all assigned teams"
          icon={Users}
        />

        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--tf-text)]">
              {approvedReviews} of {totalReviews} teams approved
            </p>

            <span className="text-sm font-bold text-[var(--tf-primary)]">
              {approvalPercentage}%
            </span>
          </div>

          <ProgressBar
            value={approvalPercentage}
            color={
              approvalPercentage === 100
                ? "success"
                : "primary"
            }
          />
        </div>

        <div className="mt-5 space-y-3">
          {teamLeaderReviews.length > 0 ? (
            teamLeaderReviews.map((review, index) => (
              <ReviewStage
                key={`${review.team_id || index}-${index}`}
                title={review.team_name || `Team ${index + 1}`}
                subtitle={`Team Leader: ${
                  review.team_leader_name || "Not available"
                }`}
                status={review.status}
                reviewer={review.reviewer_name}
                reviewedAt={review.reviewed_at}
                comments={review.comments}
              />
            ))
          ) : (
            <p className="text-sm text-[var(--tf-muted)]">
              No Team Leader review records available.
            </p>
          )}
        </div>
      </Card>

      {/* Manager approval */}
      <Card>
        <SectionHeader
          title="Manager Verification"
          description="Final project completion approval"
          icon={ShieldCheck}
        />

        <div className="mt-4">
          <ReviewStage
            title="Team Manager Review"
            subtitle="Final verification after all Team Leaders approve"
            status={managerReview.status || "waiting"}
            reviewer={
              managerReview.reviewer_name ||
              managerReview.reviewer ||
              null
            }
            reviewedAt={managerReview.reviewed_at}
            comments={managerReview.comments}
          />
        </div>
      </Card>
    </div>
  );
}
