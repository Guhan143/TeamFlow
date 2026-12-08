
import {
  ClipboardCheck,
  Clock,
  CircleCheck,
  MessageSquareWarning,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

const normalizeStatus = (status) =>
  String(status || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

export default function TeamLeaderCompletionStats({
  projects = [],
  total = 0,
}) {
  const pending = projects.filter((project) => {
    const overallStatus = normalizeStatus(
      project.completion_review?.status
    );

    const myStatus = normalizeStatus(
      project.my_team_leader_review?.status
    );

    return (
      overallStatus === "tl review" &&
      ["waiting", "on hold"].includes(myStatus)
    );
  }).length;

  const onHold = projects.filter(
    (project) =>
      normalizeStatus(
        project.my_team_leader_review?.status
      ) === "on hold"
  ).length;

  const approved = projects.filter(
    (project) =>
      normalizeStatus(
        project.my_team_leader_review?.status
      ) === "approved"
  ).length;

  const changesRequested = projects.filter(
    (project) =>
      normalizeStatus(
        project.my_team_leader_review?.status
      ) === "changes requested" ||
      normalizeStatus(
        project.completion_review?.status
      ) === "changes requested"
  ).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Pending Reviews"
        value={pending}
        description="Projects awaiting your review"
        icon={ClipboardCheck}
        iconColor="primary"
      />

      <KpiCard
        title="On Hold"
        value={onHold}
        description="Reviews waiting for further action"
        icon={Clock}
        iconColor="warning"
      />

      <KpiCard
        title="Approved"
        value={approved}
        description="Projects approved by you"
        icon={CircleCheck}
        iconColor="success"
      />

      <KpiCard
        title="Changes Requested"
        value={changesRequested}
        description="Projects requiring changes"
        icon={MessageSquareWarning}
        iconColor="danger"
      />
    </div>
  );
}
