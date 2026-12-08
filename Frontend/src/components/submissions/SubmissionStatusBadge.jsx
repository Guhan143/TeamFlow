
import Badge from "../ui/Badge";

const STATUS_CONFIG = {
  review: {
    label: "Waiting for Review",
    variant: "warning",
  },
  pending: {
    label: "Pending",
    variant: "warning",
  },
  changes_requested: {
    label: "Changes Requested",
    variant: "danger",
  },
  completed: {
    label: "Approved",
    variant: "success",
  },
  approved: {
    label: "Approved",
    variant: "success",
  },
  cancelled: {
    label: "Cancelled",
    variant: "neutral",
  },
  todo: {
    label: "To Do",
    variant: "neutral",
  },
  in_progress: {
    label: "In Progress",
    variant: "info",
  },
};

export default function SubmissionStatusBadge({ status }) {
  const config =
    STATUS_CONFIG[String(status || "").toLowerCase()] ?? {
      label: status || "Unknown",
      variant: "neutral",
    };

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
