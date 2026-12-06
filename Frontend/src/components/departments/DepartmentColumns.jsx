
import {
  Eye,
  Pencil,
  Power,
  Building2,
} from "lucide-react";

import DepartmentStatusBadge from "./DepartmentStatusBadge";

function getDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getUserName(user) {
  if (!user) return "Not assigned";

  return (
    user.full_name ||
    user.name ||
    user.username ||
    user.email ||
    "Assigned user"
  );
}

function ActionButton({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition
        ${
          danger
            ? "border-[var(--tf-danger)]/20 text-[var(--tf-danger)] hover:bg-[var(--tf-danger)]/10"
            : "border-[var(--tf-border)] text-[var(--tf-muted)] hover:border-[var(--tf-primary)]/40 hover:bg-[var(--tf-primary)]/5 hover:text-[var(--tf-primary)]"
        }`}
    >
      <Icon size={15} />
    </button>
  );
}

export default function getDepartmentColumns({
  onView,
  onEdit,
  onToggleStatus,
}) {
  return [
    {
      key: "name",
      header: "Department",
      accessor: (row) => row.name,
      render: (_, row) => (
        <div className="flex min-w-[190px] items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <Building2 size={19} />
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-[var(--tf-text)]">
              {row.name}
            </p>

            <p className="mt-1 max-w-[220px] truncate text-xs text-[var(--tf-muted)]">
              {row.description || "No description"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "manager",
      header: "Team Manager",
      render: (_, row) => (
        <span className="text-sm">
          {getUserName(row.manager)}
        </span>
      ),
    },
    {
      key: "team_leader",
      header: "Team Leader",
      render: (_, row) => (
        <span className="text-sm">
          {getUserName(row.team_leader)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (_, row) => (
        <DepartmentStatusBadge isActive={row.is_active} />
      ),
    },
    {
      key: "created_at",
      header: "Created",
      render: (_, row) => (
        <span className="text-xs text-[var(--tf-muted)]">
          {getDate(row.created_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      headerClassName: "text-right",
      render: (_, row) => (
        <div className="flex items-center justify-end gap-2">
          <ActionButton
            icon={Eye}
            label="View department"
            onClick={() => onView(row)}
          />

          <ActionButton
            icon={Pencil}
            label="Edit department"
            onClick={() => onEdit(row)}
          />

          <ActionButton
            icon={Power}
            label={row.is_active ? "Deactivate" : "Activate"}
            danger={row.is_active}
            onClick={() => onToggleStatus(row)}
          />
        </div>
      ),
    },
  ];
}
