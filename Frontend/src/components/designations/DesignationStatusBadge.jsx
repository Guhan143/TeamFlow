import Badge from "../ui/Badge";

export default function DesignationStatusBadge({ isActive }) {
  return (
    <Badge variant={isActive ? "success" : "neutral"}>
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}