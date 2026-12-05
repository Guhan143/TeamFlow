
import {
  UsersRound,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

export default function TeamStats({ stats = {} }) {
  const cards = [
    {
      title: "Total Teams",
      value: stats.total ?? 0,
      description: "All registered teams",
      icon: UsersRound,
      iconColor: "primary",
    },
    {
      title: "Active Teams",
      value: stats.active ?? 0,
      description: "Currently active teams",
      icon: UserCheck,
      iconColor: "success",
    },
    {
      title: "Inactive Teams",
      value: stats.inactive ?? 0,
      description: "Currently inactive teams",
      icon: UserX,
      iconColor: "warning",
    },
    {
      title: "Total Members",
      value: stats.members ?? 0,
      description: "Members assigned to teams",
      icon: Users,
      iconColor: "primary",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KpiCard
          key={card.title}
          title={card.title}
          value={card.value}
          description={card.description}
          icon={card.icon}
          iconColor={card.iconColor}
        />
      ))}
    </div>
  );
}
