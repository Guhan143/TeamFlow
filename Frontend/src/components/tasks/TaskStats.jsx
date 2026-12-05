import {
  ClipboardList,
  Circle,
  Clock,
  Eye,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const cards = [
  {
    key: "total",
    label: "Total Tasks",
    icon: ClipboardList,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    key: "todo",
    label: "To Do",
    icon: Circle,
    color: "text-slate-500",
    bg: "bg-slate-500/10",
  },
  {
    key: "in_progress",
    label: "In Progress",
    icon: Clock,
    color: "text-sky-500",
    bg: "bg-sky-500/10",
  },
  {
    key: "review",
    label: "In Review",
    icon: Eye,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  {
    key: "completed",
    label: "Completed",
    icon: CheckCircle2,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    key: "overdue",
    label: "Overdue",
    icon: AlertCircle,
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
];

export default function TaskStats({ tasks = [], total = 0 }) {
  const now = new Date();

  const stats = {
    total,
    todo: tasks.filter((t) => t.status === "todo").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    review: tasks.filter((t) => t.status === "review").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    overdue: tasks.filter(
      (t) =>
        t.due_date &&
        new Date(t.due_date) < now &&
        !["completed", "cancelled"].includes(t.status),
    ).length,
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map(({ key, label, icon: Icon, color, bg }) => (
        <div
          key={key}
          className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--tf-muted)]">{label}</span>
            <span className={`rounded-lg p-2 ${bg} ${color}`}>
              <Icon size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[var(--tf-text)]">
            {stats[key]}
          </p>
        </div>
      ))}
    </div>
  );
}
