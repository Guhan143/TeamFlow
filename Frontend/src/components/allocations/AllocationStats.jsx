
import {
  Boxes,
  CheckCircle2,
  Users,
  Archive,
} from "lucide-react";

const cards = [
  {
    key: "total",
    label: "Total Allocations",
    icon: Boxes,
    description: "All allocation records",
  },
  {
    key: "active",
    label: "Active Allocations",
    icon: CheckCircle2,
    description: "Currently active",
  },
  {
    key: "released",
    label: "Released",
    icon: Archive,
    description: "Previously released",
  },
  {
    key: "members",
    label: "Allocated Members",
    icon: Users,
    description: "Across active allocations",
  },
];

const iconStyles = {
  total: {
    backgroundColor:
      "color-mix(in srgb, var(--tf-primary) 12%, transparent)",
    color: "var(--tf-primary)",
  },
  active: {
    backgroundColor:
      "color-mix(in srgb, var(--tf-success) 12%, transparent)",
    color: "var(--tf-success)",
  },
  released: {
    backgroundColor:
      "color-mix(in srgb, var(--tf-danger) 10%, transparent)",
    color: "var(--tf-danger)",
  },
  members: {
    backgroundColor: "var(--tf-surface-secondary)",
    color: "var(--tf-muted)",
  },
};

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
          <div
            key={card.key}
            className="rounded-xl border p-5 shadow-sm transition-colors"
            style={{
              backgroundColor: "var(--tf-surface)",
              borderColor: "var(--tf-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p
                  className="text-sm font-medium"
                  style={{ color: "var(--tf-muted)" }}
                >
                  {card.label}
                </p>

                <h2
                  className="mt-2 text-3xl font-semibold"
                  style={{ color: "var(--tf-text)" }}
                >
                  {stats[card.key]}
                </h2>
              </div>

              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={iconStyles[card.key]}
              >
                <Icon size={23} />
              </div>
            </div>

            <p
              className="mt-3 text-xs"
              style={{ color: "var(--tf-muted)" }}
            >
              {card.description}
            </p>
          </div>
        );
      })}
    </div>
  );
}
