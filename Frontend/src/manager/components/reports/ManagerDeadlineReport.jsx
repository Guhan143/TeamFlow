
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import Card from "../../../components/ui/Card";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const DeadlineList = ({ items, type }) => {
  if (!items?.length) {
    return (
      <div className="py-8 text-center text-sm text-[var(--tf-muted)]">
        No records found.
      </div>
    );
  }

  return (
    <div className="divide-y divide-[var(--tf-border)]">
      {items.map((item) => {
        const isProject = type.includes("project");
        const title = isProject
          ? item.project_name
          : item.title;

        const date = isProject
          ? item.deadline
          : item.due_date;

        const key = isProject
          ? item.project_id
          : item.task_id;

        return (
          <div
            key={key}
            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                {title || "Untitled"}
              </p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {isProject
                  ? item.team_names?.join(", ") || "No teams"
                  : `${item.project_name || "No project"} · ${item.team_name || "No team"}`}
              </p>

              {!isProject && (
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Assigned: {item.assigned_member_names?.join(", ") || "Unassigned"}
                </p>
              )}
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <p className="text-sm font-medium text-[var(--tf-text)]">
                {formatDate(date)}
              </p>
              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {item.status?.replaceAll("_", " ") || "—"}
                {isProject && item.progress !== undefined
                  ? ` · ${item.progress}% complete`
                  : ""}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default function ManagerDeadlineReport({ data = {} }) {
  const sections = [
    {
      key: "overdue_tasks",
      title: "Overdue Tasks",
      description: "Tasks that have passed their due date",
      icon: AlertTriangle,
      count: data.overdue_tasks?.length || 0,
      items: data.overdue_tasks || [],
      color: "text-red-500",
    },
    {
      key: "upcoming_tasks",
      title: "Upcoming Tasks",
      description: "Open tasks due within the next 30 days",
      icon: Clock3,
      count: data.upcoming_tasks?.length || 0,
      items: data.upcoming_tasks || [],
      color: "text-sky-500",
    },
    {
      key: "overdue_projects",
      title: "Overdue Projects",
      description: "Projects that have passed their deadline",
      icon: AlertTriangle,
      count: data.overdue_projects?.length || 0,
      items: data.overdue_projects || [],
      color: "text-red-500",
    },
    {
      key: "upcoming_projects",
      title: "Upcoming Projects",
      description: "Projects due within the next 30 days",
      icon: CalendarClock,
      count: data.upcoming_projects?.length || 0,
      items: data.upcoming_projects || [],
      color: "text-sky-500",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--tf-muted)]">
                Total Overdue
              </p>
              <p className="mt-2 text-2xl font-bold text-red-500">
                {data.overdue_count || 0}
              </p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--tf-muted)]">
                Total Upcoming
              </p>
              <p className="mt-2 text-2xl font-bold text-sky-500">
                {data.upcoming_count || 0}
              </p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-sky-500" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <Card key={section.key}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[var(--tf-text)]">
                    {section.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {section.description}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Icon className={`h-5 w-5 ${section.color}`} />
                  <span className="text-lg font-bold text-[var(--tf-text)]">
                    {section.count}
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <DeadlineList
                  items={section.items}
                  type={section.key}
                />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
