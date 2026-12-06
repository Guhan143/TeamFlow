
import {
  Boxes,
  CheckCircle2,
  Users,
  Archive,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

const cards = [
  {
    key: "total",
    title: "Total Allocations",
    description: "All allocation records",
    icon: Boxes,
    iconColor: "primary",
  },
  {
    key: "active",
    title: "Active Allocations",
    description: "Currently active allocations",
    icon: CheckCircle2,
    iconColor: "success",
  },
  {
    key: "released",
    title: "Released",
    description: "Previously released allocations",
    icon: Archive,
    iconColor: "danger",
  },
  {
    key: "members",
    title: "Allocated Members",
    description: "Across active allocations",
    icon: Users,
    iconColor: "info",
  },
];

export default function AllocationStats({ allocations = [] }) {
  const stats = {
    total: allocations.length,

    active: allocations.filter(
      (item) => item.status?.toLowerCase() === "active"
    ).length,

    released: allocations.filter(
      (item) => item.status?.toLowerCase() === "released"
    ).length,

    members: allocations
      .filter((item) => item.status?.toLowerCase() === "active")
      .reduce(
        (total, item) => total + (item.member_ids?.length || 0),
        0
      ),
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <KpiCard
            key={card.key}
            title={card.title}
            value={stats[card.key].toLocaleString("en-IN")}
            description={card.description}
            icon={Icon}
            iconColor={card.iconColor}
          />
        );
      })}
    </div>
  );
}
