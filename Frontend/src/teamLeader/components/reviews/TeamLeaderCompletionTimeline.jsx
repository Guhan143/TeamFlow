
import {
  Clock,
  Send,
  ClipboardCheck,
  ShieldCheck,
  AlertCircle,
  PauseCircle,
  CheckCircle2,
  RefreshCcw,
  History,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import SectionHeader from "../../../components/ui/SectionHeader";

const normalizeStatus = (status) =>
  String(status || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const formatStatus = (status) => {
  if (!status) return "Update";

  return String(status)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const getStatusConfig = (status) => {
  const normalized = normalizeStatus(status);

  if (normalized === "approved" || normalized === "completed") {
    return {
      icon: CheckCircle2,
      color: "text-[var(--tf-success)]",
      background: "bg-[var(--tf-success)]/10",
      badge: "success",
    };
  }

  if (normalized === "changes requested") {
    return {
      icon: AlertCircle,
      color: "text-[var(--tf-danger)]",
      background: "bg-[var(--tf-danger)]/10",
      badge: "danger",
    };
  }

  if (normalized === "on hold") {
    return {
      icon: PauseCircle,
      color: "text-[var(--tf-warning)]",
      background: "bg-[var(--tf-warning)]/10",
      badge: "warning",
    };
  }

  if (
    normalized === "submitted" ||
    normalized === "resubmitted"
  ) {
    return {
      icon: Send,
      color: "text-[var(--tf-primary)]",
      background: "bg-[var(--tf-primary)]/10",
      badge: "info",
    };
  }

  return {
    icon: Clock,
    color: "text-[var(--tf-muted)]",
    background: "bg-[var(--tf-surface-secondary)]",
    badge: "neutral",
  };
};

const formatDateTime = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getEventTitle = (event) => {
  if (event.action) {
    return formatStatus(event.action);
  }

  if (event.stage === "team_leader") {
    return `Team Leader ${formatStatus(
      event.decision || event.status
    )}`;
  }

  if (event.stage === "manager") {
    return `Manager ${formatStatus(
      event.decision || event.status
    )}`;
  }

  return formatStatus(event.status || event.type);
};

const getEventDescription = (event) => {
  if (event.description) return event.description;

  const action = normalizeStatus(event.action);

  if (action.includes("resubmitted")) {
    return "The member submitted the project again after making the requested changes.";
  }

  if (action.includes("submitted")) {
    return "The member submitted the project for completion review.";
  }

  if (event.stage === "team_leader") {
    return "Team Leader reviewed the project completion submission.";
  }

  if (event.stage === "manager") {
    return "Team Manager reviewed the project completion submission.";
  }

  return "Project completion review activity was recorded.";
};

// Backend history uses performer_name and role.
const getActorName = (event, submittedBy) => {
  const isSystemEvent =
    event.role === "system" ||
    event.performed_by === "system";

  if (isSystemEvent) {
    return "System";
  }

  const actorName =
    event.performer_name ||
    event.reviewer_name ||
    event.actor_name ||
    event.performed_by_name;

  if (actorName) {
    return actorName;
  }

  const action = normalizeStatus(event.action);

  if (
    action.includes("submitted") ||
    action.includes("resubmitted")
  ) {
    return submittedBy || "Member";
  }

  return "Unknown";
};

export default function TeamLeaderCompletionTimeline({
  history = [],
  submittedAt,
  submittedBy,
}) {
  const events = [...history]
    .filter(Boolean)
    .map((event, index) => ({
      ...event,
      _key: event.id || event._id || index,
      _date:
        event.created_at ||
        event.reviewed_at ||
        event.timestamp,
    }))
    .sort((first, second) => {
      const firstDate = new Date(first._date || 0).getTime();
      const secondDate = new Date(second._date || 0).getTime();

      return (
        (Number.isNaN(firstDate) ? 0 : firstDate) -
        (Number.isNaN(secondDate) ? 0 : secondDate)
      );
    });

  return (
    <Card>
      <SectionHeader
        title="Review History"
        description="Chronological activity for this project completion"
        icon={History}
      />

      {events.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={History}
            title="No review history available"
            description="Review activities will appear here when a submission or decision is recorded."
          />
        </div>
      ) : (
        <div className="mt-6">
          <div className="relative space-y-0">
            {events.map((event, index) => {
              const config = getStatusConfig(
                event.decision ||
                  event.status ||
                  event.action
              );

              const Icon =
                event.role === "system" ||
                event.performed_by === "system"
                  ? RefreshCcw
                  : event.stage === "manager"
                    ? ShieldCheck
                    : event.stage === "team_leader"
                      ? ClipboardCheck
                      : config.icon;

              const isLast = index === events.length - 1;

              return (
                <div
                  key={event._key}
                  className="relative flex gap-4 pb-7 last:pb-0"
                >
                  {!isLast && (
                    <div className="absolute bottom-0 left-[17px] top-10 w-px bg-[var(--tf-border)]" />
                  )}

                  <div
                    className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${config.background} ${config.color}`}
                  >
                    <Icon size={17} />
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl border border-[var(--tf-border)] p-4">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <div>
                        <h4 className="text-sm font-semibold text-[var(--tf-text)]">
                          {getEventTitle(event)}
                        </h4>

                        <p className="mt-1 text-xs text-[var(--tf-muted)]">
                          {getActorName(event, submittedBy)}
                        </p>
                      </div>

                      <Badge variant={config.badge}>
                        {formatStatus(
                          event.decision ||
                            event.status ||
                            event.action
                        )}
                      </Badge>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-[var(--tf-muted)]">
                      {getEventDescription(event)}
                    </p>

                    {event.comments && (
                      <div className="mt-3 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
                        <p className="text-xs font-semibold text-[var(--tf-muted)]">
                          Comments
                        </p>

                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
                          {event.comments}
                        </p>
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-2 text-xs text-[var(--tf-muted)]">
                      <Clock size={13} />
                      {formatDateTime(event._date)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {submittedAt && (
        <div className="mt-5 flex items-start gap-3 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
          <RefreshCcw
            size={16}
            className="mt-0.5 text-[var(--tf-muted)]"
          />

          <p className="text-xs leading-5 text-[var(--tf-muted)]">
            Latest submission recorded on{" "}
            <span className="font-semibold text-[var(--tf-text)]">
              {formatDateTime(submittedAt)}
            </span>
          </p>
        </div>
      )}
    </Card>
  );
}
