
import {
  Layers3,
  CheckCircle2,
  Archive,
} from "lucide-react";

const cards = [
  {
    key: "total",
    title: "Total Skills",
    description: "All registered skills",
    icon: Layers3,
    iconClass: "bg-indigo-500/10 text-indigo-500",
  },
  {
    key: "active",
    title: "Active Skills",
    description: "Available for assignment",
    icon: CheckCircle2,
    iconClass: "bg-emerald-500/10 text-emerald-500",
  },
  {
    key: "inactive",
    title: "Inactive Skills",
    description: "Currently unavailable",
    icon: Archive,
    iconClass: "bg-amber-500/10 text-amber-500",
  },
];

export default function SkillKpiCards({ stats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card, index) => {
        const Icon = card.icon;

        return (
          <div
            key={card.key}
            className="tf-card tf-anim-up rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--tf-muted)]">
                  {card.title}
                </p>

                <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--tf-text)]">
                  {stats[card.key] ?? 0}
                </p>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  {card.description}
                </p>
              </div>

              <div className={`rounded-xl p-3 ${card.iconClass}`}>
                <Icon size={21} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
