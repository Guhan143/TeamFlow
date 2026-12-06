
import Badge from "../ui/Badge";

export default function DepartmentStatusBadge({ isActive }) {
  return (
    <Badge variant={isActive ? "success" : "neutral"}>
      <span className="inline-flex items-center gap-1.5">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isActive ? "bg-[var(--tf-success)]" : "bg-[var(--tf-muted)]"
          }`}
        />
        {isActive ? "Active" : "Inactive"}
      </span>
    </Badge>
  );
}
