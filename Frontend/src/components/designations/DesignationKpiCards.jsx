import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  CirclePause,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

export default function DesignationKpiCards({ stats = {} }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Total Designations"
        value={stats.total ?? 0}
        description="All registered designations"
        icon={BriefcaseBusiness}
        iconColor="primary"
      />

      <KpiCard
        title="Active"
        value={stats.active ?? 0}
        description="Currently available"
        icon={CheckCircle2}
        iconColor="success"
      />

      <KpiCard
        title="Inactive"
        value={stats.inactive ?? 0}
        description="Currently unavailable"
        icon={CirclePause}
        iconColor="warning"
      />

      <KpiCard
        title="Departments"
        value={stats.departments ?? 0}
        description="Active departments"
        icon={Building2}
        iconColor="info"
      />
    </div>
  );
}