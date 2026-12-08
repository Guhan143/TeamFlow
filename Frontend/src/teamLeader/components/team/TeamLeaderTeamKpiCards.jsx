
import {
  UsersRound,
  UserCheck,
  UserX,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function TeamLeaderTeamKpiCards({
  members = [],
}) {
  const totalMembers = members.length;

  const statusAvailable = members.some(
    (member) => typeof member.is_active === "boolean"
  );

  const activeMembers = members.filter(
    (member) => member.is_active === true
  ).length;

  const inactiveMembers = members.filter(
    (member) => member.is_active === false
  ).length;

  const activeValue =
    totalMembers === 0 || statusAvailable ? activeMembers : "—";

  const inactiveValue =
    totalMembers === 0 || statusAvailable ? inactiveMembers : "—";

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <KpiCard
        title="Total Members"
        value={totalMembers}
        description="Members assigned to this team"
        icon={UsersRound}
        iconColor="primary"
      />

      <KpiCard
        title="Active Members"
        value={activeValue}
        description={
          totalMembers === 0
            ? "No members assigned"
            : statusAvailable
              ? "Currently active members"
              : "Active status not provided by API"
        }
        icon={UserCheck}
        iconColor="success"
      />

      <KpiCard
        title="Inactive Members"
        value={inactiveValue}
        description={
          totalMembers === 0
            ? "No members assigned"
            : statusAvailable
              ? "Currently inactive members"
              : "Inactive status not provided by API"
        }
        icon={UserX}
        iconColor="warning"
      />
    </div>
  );
}
