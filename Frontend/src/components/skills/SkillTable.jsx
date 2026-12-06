
import {
  Eye,
  Pencil,
  Power,
  Code2,
  Users,
} from "lucide-react";

import DataTable from "../ui/DataTable/DataTable";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import SkillStatusBadge from "./SkillStatusBadge";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function SkillTable({
  skills = [],
  loading,
  error,
  page,
  totalPages,
  total,
  onPageChange,
  onRetry,
  onView,
  onEdit,
  onToggleStatus,
  changingStatusId,
}) {
  const columns = [
    {
      key: "skill",
      header: "Skill",
      className: "min-w-[190px]",
      render: (_, skill) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <Code2 size={19} />
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-[var(--tf-text)]">
              {skill.name}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (value) => (
        <Badge variant="info">{value || "Uncategorized"}</Badge>
      ),
    },
    {
      key: "description",
      header: "Description",
      className: "min-w-[200px] max-w-[280px]",
      render: (value) => (
        <p className="truncate text-[var(--tf-muted)]" title={value || ""}>
          {value || "No description"}
        </p>
      ),
    },
    {
      key: "member_count",
      header: "Members",
      render: (value) => (
        <div className="inline-flex items-center gap-2 font-semibold">
          <Users size={15} className="text-[var(--tf-muted)]" />
          {(value ?? 0).toLocaleString("en-IN")}
        </div>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (value) => <SkillStatusBadge isActive={value} />,
    },
    {
      key: "created_at",
      header: "Created",
      render: (value) => (
        <span className="text-[var(--tf-muted)]">
          {formatDate(value)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      headerClassName: "text-right",
      render: (_, skill) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 px-0"
            title="View skill details"
            aria-label={`View ${skill.name}`}
            onClick={() => onView(skill)}
          >
            <Eye size={16} />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 px-0"
            title="Edit skill"
            aria-label={`Edit ${skill.name}`}
            onClick={() => onEdit(skill)}
          >
            <Pencil size={16} />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className={`h-9 w-9 px-0 ${
              skill.is_active
                ? "text-[var(--tf-danger)]"
                : "text-[var(--tf-success)]"
            }`}
            title={skill.is_active ? "Deactivate skill" : "Activate skill"}
            aria-label={`${skill.is_active ? "Deactivate" : "Activate"} ${skill.name}`}
            loading={changingStatusId === skill.id}
            disabled={Boolean(changingStatusId)}
            onClick={() => onToggleStatus(skill)}
          >
            <Power size={16} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={skills}
      loading={loading}
      error={error}
      currentPage={page}
      totalPages={totalPages}
      pageSize={10}
      totalItems={total}
      onPageChange={onPageChange}
      onRetry={onRetry}
      getRowId={(skill) => skill.id}
      emptyTitle="No skills found"
      emptyDescription="Try changing your search or filters, or add a new skill."
      minWidth="1050px"
    />
  );
}
