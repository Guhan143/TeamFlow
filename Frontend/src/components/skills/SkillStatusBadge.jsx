
import Badge from "../ui/Badge";

export default function SkillStatusBadge({ isActive }) {
  return (
    <Badge variant={isActive ? "success" : "neutral"}>
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
          isActive ? "bg-[var(--tf-success)]" : "bg-[var(--tf-muted)]"
        }`}
      />
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}
