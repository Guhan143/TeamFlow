
import {
  UsersRound,
  UserCheck,
  UserX,
  Layers3,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerTeamStats({
  total = 0,
  active = 0,
  inactive = 0,
  members = 0,
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Total Teams"
        value={total}
        description="Teams assigned to you"
        icon={Layers3}
        iconColor="primary"
      />

      <KpiCard
        title="Active Teams"
        value={active}
        description="Currently active teams"
        icon={UserCheck}
        iconColor="success"
      />

      <KpiCard
        title="Inactive Teams"
        value={inactive}
        description="Deactivated teams"
        icon={UserX}
        iconColor="warning"
      />

      <KpiCard
        title="Team Members"
        value={members}
        description="Members in the loaded teams"
        icon={UsersRound}
        iconColor="primary"
      />
    </div>
  );
}
