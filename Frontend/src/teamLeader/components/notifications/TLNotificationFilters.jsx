import { Search, RotateCcw } from "lucide-react";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";

export default function TLNotificationFilters({
  search = "",
  filter = "all",
  onSearchChange,
  onFilterChange,
  onReset,
}) {
  return (
    <Card padding="p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_auto]">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
          />

          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search notifications..."
            className="pl-10"
          />
        </div>

        <select
          value={filter}
          onChange={(event) => onFilterChange(event.target.value)}
          className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
        >
          <option value="all">All Notifications</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>

        <Button variant="outline" onClick={onReset}>
          <RotateCcw size={15} className="mr-2" />
          Reset
        </Button>
      </div>
    </Card>
  );
}