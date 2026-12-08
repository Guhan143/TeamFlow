
import {
  ClipboardCheck,
  History,
  UserRound,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";

export default function ProjectCompletionReview({
  reviewStatus,
  teamLeaderReviews = [],
  managerReview = null,
  managerStatus = "",
  managerComments = "",
  reviewHistory = [],
  formatLabel,
  formatDateTime,
  getStatusVariant,
}) {
  const renderReviewItem = (item, index, isManager = false) => {
    const status =
      item.status ||
      item.review_status ||
      "waiting";

    const reviewer =
      item.reviewer_name ||
      item.team_leader_name ||
      item.manager_name ||
      (isManager ? "Team Manager" : "Team Leader");

    const comments =
      item.comments ||
      item.review_comments ||
      "";

    const reviewedAt =
      item.reviewed_at ||
      item.created_at ||
      item.updated_at;

    return (
      <div
        key={item.id || item.team_id || index}
        className="rounded-xl border border-[var(--tf-border)] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
              <UserRound size={16} />
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--tf-text)]">
                {item.team_name ||
                  (isManager ? "Team Manager" : reviewer)}
              </p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {reviewer}
              </p>
            </div>
          </div>

          <Badge variant={getStatusVariant(status)}>
            {formatLabel(status)}
          </Badge>
        </div>

        {comments && (
          <div className="mt-3 rounded-lg bg-[var(--tf-bg)] p-3">
            <p className="text-xs font-medium text-[var(--tf-muted)]">
              Review Comments
            </p>

            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
              {comments}
            </p>
          </div>
        )}

        {reviewedAt && (
          <p className="mt-3 text-xs text-[var(--tf-muted)]">
            Reviewed: {formatDateTime(reviewedAt)}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* CURRENT REVIEW STATUS */}

      <Card>
        <div className="flex items-center gap-2">
          <ClipboardCheck
            size={18}
            className="text-[var(--tf-primary)]"
          />

          <h3 className="text-sm font-bold text-[var(--tf-text)]">
            Completion Review Status
          </h3>
        </div>

        <div className="mt-4 rounded-xl bg-[var(--tf-bg)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">
            Current Review Status
          </p>

          <div className="mt-2">
            <Badge variant={getStatusVariant(reviewStatus)}>
              {formatLabel(reviewStatus)}
            </Badge>
          </div>

          <p className="mt-3 text-xs leading-5 text-[var(--tf-muted)]">
            Review order: Team Leader approval first, followed by Team
            Manager verification. The project becomes officially
            completed only after both stages are approved.
          </p>
        </div>

        {/* TEAM LEADER REVIEWS */}

        {teamLeaderReviews.length > 0 && (
          <div className="mt-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--tf-muted)]">
              Team Leader Reviews
            </h4>

            {teamLeaderReviews.map((item, index) =>
              renderReviewItem(item, index)
            )}
          </div>
        )}

        {/* MANAGER REVIEW */}

        {(managerReview || managerStatus) && (
          <div className="mt-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--tf-muted)]">
              Team Manager Review
            </h4>

            {managerReview ? (
              renderReviewItem(managerReview, "manager", true)
            ) : (
              <div className="rounded-xl border border-[var(--tf-border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--tf-text)]">
                    Team Manager
                  </p>

                  <Badge variant={getStatusVariant(managerStatus)}>
                    {formatLabel(managerStatus)}
                  </Badge>
                </div>

                {managerComments && (
                  <p className="mt-3 text-sm leading-6 text-[var(--tf-muted)]">
                    {managerComments}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* REVIEW HISTORY */}

      {reviewHistory.length > 0 && (
        <Card>
          <div className="flex items-center gap-2">
            <History
              size={18}
              className="text-[var(--tf-primary)]"
            />

            <h3 className="text-sm font-bold text-[var(--tf-text)]">
              Review History
            </h3>
          </div>

          <div className="mt-5 space-y-4">
            {reviewHistory.map((item, index) => {
              const action = item.action || item.status;

              return (
                <div
                  key={item.id || index}
                  className="border-l-2 border-[var(--tf-primary)] pl-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--tf-text)]">
                      {item.performer_name ||
                        item.reviewer_name ||
                        item.user_name ||
                        "Member"}
                    </p>

                    <Badge variant={getStatusVariant(action)}>
                      {formatLabel(action)}
                    </Badge>
                  </div>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {formatLabel(item.role || "Member")}
                    {(item.created_at || item.timestamp) &&
                      ` • ${formatDateTime(
                        item.created_at || item.timestamp
                      )}`}
                  </p>

                  {(item.comments || item.message) && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-muted)]">
                      {item.comments || item.message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
