
import {
  X,
  Building2,
  Users,
  UserRound,
  CalendarDays,
  Layers3,
} from "lucide-react";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import DepartmentStatusBadge from "./DepartmentStatusBadge";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getName(user) {
  if (!user) return "Not assigned";

  return (
    user.full_name ||
    user.name ||
    user.username ||
    user.email ||
    "Assigned user"
  );
}

function UsageCard({ title, value, active, icon: Icon }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[var(--tf-muted)]">
          {title}
        </p>

        <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
          <Icon size={17} />
        </div>
      </div>

      <h3 className="text-2xl font-bold text-[var(--tf-text)]">
        {Number(value || 0).toLocaleString("en-IN")}
      </h3>

      {active !== undefined && (
        <p className="text-xs text-[var(--tf-muted)]">
          {Number(active || 0).toLocaleString("en-IN")} active
        </p>
      )}
    </Card>
  );
}

export default function DepartmentDetails({
  department,
  onClose,
}) {
  if (!department) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="department-details-title"
        className="tf-anim-up my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <Building2 size={22} />
            </div>

            <div>
              <h2
                id="department-details-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                Department Details
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                View department information and usage.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h3 className="text-xl font-bold text-[var(--tf-text)]">
                {department.name}
              </h3>

              <p className="mt-2 text-sm leading-6 text-[var(--tf-muted)]">
                {department.description || "No description provided."}
              </p>
            </div>

            <DepartmentStatusBadge
              isActive={department.is_active}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <UsageCard
              title="Total Teams"
              value={department.total_teams}
              active={department.active_teams}
              icon={Layers3}
            />

            <UsageCard
              title="Total Members"
              value={department.total_members}
              active={department.active_members}
              icon={Users}
            />
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[var(--tf-text)]">
              Department Assignments
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--tf-border)] p-4">
                <div className="flex items-center gap-2 text-[var(--tf-muted)]">
                  <UserRound size={17} />
                  <span className="text-xs font-semibold">
                    Team Manager
                  </span>
                </div>

                <p className="mt-3 text-sm font-semibold text-[var(--tf-text)]">
                  {getName(department.manager)}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--tf-border)] p-4">
                <div className="flex items-center gap-2 text-[var(--tf-muted)]">
                  <UserRound size={17} />
                  <span className="text-xs font-semibold">
                    Team Leader
                  </span>
                </div>

                <p className="mt-3 text-sm font-semibold text-[var(--tf-text)]">
                  {getName(department.team_leader)}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[var(--tf-text)]">
              Record Information
            </h3>

            <div className="space-y-3 rounded-xl border border-[var(--tf-border)] p-4">
              <div className="flex items-center gap-3">
                <CalendarDays
                  size={17}
                  className="text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Created At
                  </p>

                  <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
                    {formatDate(department.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <CalendarDays
                  size={17}
                  className="text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Last Updated
                  </p>

                  <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
                    {formatDate(department.updated_at)}
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--tf-border)] pt-3">
                <p className="text-xs text-[var(--tf-muted)]">
                  Department ID
                </p>

                <p className="mt-1 break-all font-mono text-xs text-[var(--tf-text)]">
                  {department.id}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--tf-border)] p-5">
          <ButtonClose onClick={onClose} />
        </div>
      </div>
    </div>
  );
}

function ButtonClose({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-[var(--tf-border)] px-4 py-2 text-sm font-semibold text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)]"
    >
      Close
    </button>
  );
}
