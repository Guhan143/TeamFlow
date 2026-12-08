
import {
  ClipboardList,
  CheckCircle2,
  Clock3,
  AlertCircle,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";
import { getSubmissionKpis } from "./submissionUtils";

export default function SubmissionKpiCards({
  tasks = [],
  mode = "all",
}) {
  const kpis = getSubmissionKpis(tasks);

  const cards = [
    {
      title: "Total Submissions",
      value: kpis.total,
      description: "Submitted task records",
      icon: ClipboardList,
      iconColor: "primary",
    },
    {
      title: "Waiting for Review",
      value: kpis.waiting,
      description: "Awaiting a decision",
      icon: Clock3,
      iconColor: "warning",
    },
    {
      title: "Approved",
      value: kpis.approved,
      description: "Successfully approved",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Changes Requested",
      value: kpis.changesRequested,
      description: "Returned for updates",
      icon: AlertCircle,
      iconColor: "danger",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KpiCard key={card.title} {...card} />
      ))}
    </div>
  );
}
