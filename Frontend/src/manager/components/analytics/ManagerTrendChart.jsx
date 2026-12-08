
import  Card  from "../../../components/ui/Card";

const formatLabel = (value, period) => {
  if (!value) return "—";

  if (period === "monthly") {
    const date = new Date(`${value}-01T00:00:00`);

    return date.toLocaleDateString("en-IN", {
      month: "short",
      year: "2-digit",
    });
  }

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
};

export default function ManagerTrendChart({
  data = [],
  period = "daily",
}) {
  const maxValue = Math.max(
    1,
    ...data.flatMap((item) => [
      item.created_tasks || 0,
      item.completed_tasks || 0,
    ])
  );

  return (
    <Card>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[var(--tf-text)]">
              Task Activity Trends
            </h3>
            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Created and completed tasks over time.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <span className="flex items-center gap-2 text-[var(--tf-muted)]">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
              Created
            </span>

            <span className="flex items-center gap-2 text-[var(--tf-muted)]">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Completed
            </span>
          </div>
        </div>

        {data.length === 0 ? (
          <div className="flex min-h-56 items-center justify-center rounded-xl border border-dashed border-[var(--tf-border)]">
            <p className="text-sm text-[var(--tf-muted)]">
              No trend data available for this period.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="flex min-w-[560px] items-end gap-3 px-2 pb-2 pt-4">
              {data.map((item, index) => {
                const created = item.created_tasks || 0;
                const completed = item.completed_tasks || 0;

                const createdHeight = Math.max(
                  created > 0 ? 5 : 0,
                  (created / maxValue) * 150
                );

                const completedHeight = Math.max(
                  completed > 0 ? 5 : 0,
                  (completed / maxValue) * 150
                );

                return (
                  <div
                    key={`${item.date}-${index}`}
                    className="flex min-w-0 flex-1 flex-col items-center"
                  >
                    <div className="mb-2 flex h-[165px] w-full items-end justify-center gap-1 border-b border-[var(--tf-border)]">
                      <div
                        className="flex w-[38%] max-w-8 items-start justify-center rounded-t-md bg-sky-500 transition-all"
                        style={{ height: `${createdHeight}px` }}
                        title={`Created: ${created}`}
                      />

                      <div
                        className="flex w-[38%] max-w-8 items-start justify-center rounded-t-md bg-emerald-500 transition-all"
                        style={{ height: `${completedHeight}px` }}
                        title={`Completed: ${completed}`}
                      />
                    </div>

                    <p className="text-center text-[10px] text-[var(--tf-muted)] sm:text-xs">
                      {formatLabel(item.label || item.date, period)}
                    </p>

                    <p className="mt-1 text-[10px] font-medium text-[var(--tf-text)]">
                      {created}/{completed}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <p className="text-xs text-[var(--tf-muted)]">
          Each bar shows created tasks first and completed tasks second.
        </p>
      </div>
    </Card>
  );
}
