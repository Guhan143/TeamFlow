
import {
  Boxes,
  CheckCircle2,
  Users,
  Archive,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value.id || value._id || "");
  }

  return String(value);
};

const getStatus = (allocation) =>
  String(allocation?.status || "").trim().toLowerCase();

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
    title: "Released Allocations",
    description: "Previously released allocations",
    icon: Archive,
    iconColor: "danger",
  },
  {
    key: "members",
    title: "Allocated Members",
    description: "Unique members in active allocations",
    icon: Users,
    iconColor: "info",
  },
];

export default function AllocationStats({ allocations = [] }) {
  const safeAllocations = Array.isArray(allocations)
    ? allocations
    : [];

  const activeAllocations = safeAllocations.filter(
    (item) => getStatus(item) === "active"
  );

  const releasedAllocations = safeAllocations.filter(
    (item) => getStatus(item) === "released"
  );

  const uniqueMemberIds = new Set();

  activeAllocations.forEach((allocation) => {
    const members = Array.isArray(allocation?.member_ids)
      ? allocation.member_ids
      : [];

    members.forEach((member) => {
      const memberId = getId(member);

      if (memberId) {
        uniqueMemberIds.add(memberId);
      }
    });
  });

  const stats = {
    total: safeAllocations.length,
    active: activeAllocations.length,
    released: releasedAllocations.length,
    members: uniqueMemberIds.size,
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KpiCard
          key={card.key}
          title={card.title}
          value={stats[card.key].toLocaleString("en-IN")}
          description={card.description}
          icon={card.icon}
          iconColor={card.iconColor}
        />
      ))}
    </div>
  );
}
