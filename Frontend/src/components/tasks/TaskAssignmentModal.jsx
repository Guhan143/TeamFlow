
import { useEffect, useMemo, useState } from "react";
import {
  X,
  Search,
  Users,
  UserRound,
  LoaderCircle,
  AlertCircle,
  Check,
} from "lucide-react";

import { getTeamById } from "../../services/teamService";
import { usersService } from "../../services/usersService";

import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Badge from "../ui/Badge";

const getId = (item) =>
  String(item?.id || item?._id || item || "");

const getItems = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) {
    return response.data.items;
  }
  if (Array.isArray(response?.data)) return response.data;

  return [];
};

const getName = (user) => {
  const fullName = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ");

  return (
    user?.name ||
    user?.full_name ||
    fullName ||
    user?.username ||
    user?.email ||
    "Unnamed member"
  );
};

export default function TaskAssignmentModal({
  task,
  onClose,
  onSave,
  saving = false,
}) {
  const [members, setMembers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [teamName, setTeamName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!task) return;

    let cancelled = false;

    const loadMembers = async () => {
      setLoading(true);
      setError("");
      setMembers([]);
      setTeamName("");
      setSearch("");

      setSelectedIds(
        (task.assigned_member_ids || []).map((id) => String(id)),
      );

      try {
        const [teamResponse, usersResponse] = await Promise.all([
          getTeamById(task.team_id),
          usersService.getUsers({
            role: "member",
            is_active: true,
            skip: 0,
            limit: 100,
          }),
        ]);

        if (cancelled) return;

        const team = teamResponse?.team || teamResponse?.data?.team || teamResponse?.data || teamResponse;

        const teamMemberIds = (
          team?.member_ids || team?.members || []
        )
          .map((member) => getId(member))
          .filter(Boolean);

        const activeMembers = getItems(usersResponse);

        const filteredMembers = activeMembers.filter((member) =>
          teamMemberIds.includes(getId(member)),
        );

        setTeamName(
          team?.name || team?.team_name || "Selected team",
        );

        setMembers(filteredMembers);
      } catch (err) {
        if (cancelled) return;

        console.error("Failed to load team members:", err);

        setError(
          err.response?.data?.detail ||
            "Unable to load team members. Please try again.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [task?.id, task?.team_id]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return members;

    return members.filter((member) => {
      const name = getName(member).toLowerCase();
      const email = (member.email || "").toLowerCase();

      return name.includes(query) || email.includes(query);
    });
  }, [members, search]);

  const toggleMember = (memberId) => {
    setError("");

    setSelectedIds((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId],
    );
  };

  const removeMember = (memberId) => {
    setSelectedIds((previous) =>
      previous.filter((id) => id !== memberId),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!selectedIds.length) {
      setError("Please select at least one team member.");
      return;
    }

    onSave(selectedIds);
  };

  if (!task) return null;

  const selectedMembers = members.filter((member) =>
    selectedIds.includes(getId(member)),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
      <Card className="my-auto flex max-h-[90vh] w-full max-w-lg flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <Users size={20} />
            </div>

            <div>
              <h2 className="text-base font-bold text-[var(--tf-text)]">
                Assign Members
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Select team members for this task.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={saving}
            className="h-8 w-8 !p-0"
            aria-label="Close modal"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Task information */}
        <div className="mt-5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs font-medium text-[var(--tf-muted)]">
            Task
          </p>

          <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
            {task.title}
          </p>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--tf-muted)]">
                Team
              </p>

              <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                {teamName || (loading ? "Loading team..." : "—")}
              </p>
            </div>

            <Badge variant="info">
              {selectedIds.length} selected
            </Badge>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 flex min-h-0 flex-1 flex-col"
        >
          {/* Selected members */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-semibold text-[var(--tf-text)]">
                Selected Members
              </label>

              <span className="text-xs text-[var(--tf-muted)]">
                {selectedMembers.length} selected
              </span>
            </div>

            {selectedMembers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selectedMembers.map((member) => (
                  <span
                    key={getId(member)}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--tf-primary)]/10 px-3 py-1.5 text-xs font-medium text-[var(--tf-primary)]"
                  >
                    {getName(member)}

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => removeMember(getId(member))}
                      className="rounded-full transition hover:bg-[var(--tf-primary)]/20 disabled:opacity-50"
                      aria-label={`Remove ${getName(member)}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--tf-border)] px-3 py-4 text-center">
                <p className="text-xs text-[var(--tf-muted)]">
                  No members selected yet.
                </p>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="mb-3">
            <label className="mb-2 block text-sm font-semibold text-[var(--tf-text)]">
              Team Members
            </label>

            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
              />

              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search member name or email..."
                className="pl-9"
                disabled={loading || saving}
              />
            </div>
          </div>

          {/* Member list */}
          <div className="min-h-[150px] flex-1 space-y-2 overflow-y-auto rounded-xl border border-[var(--tf-border)] p-2">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--tf-muted)]">
                <LoaderCircle size={18} className="animate-spin" />
                Loading team members...
              </div>
            ) : error && members.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg bg-[var(--tf-danger)]/5 p-3 text-sm text-[var(--tf-danger)]">
                <AlertCircle size={17} className="shrink-0" />
                {error}
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-10 text-center">
                <Users
                  size={25}
                  className="mx-auto text-[var(--tf-muted)]"
                />

                <p className="mt-2 text-sm font-medium text-[var(--tf-text)]">
                  {members.length === 0
                    ? "No active members found in this team."
                    : "No matching members found."}
                </p>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  {members.length === 0
                    ? "Add active members to this team before assigning tasks."
                    : "Try another search term."}
                </p>
              </div>
            ) : (
              filteredMembers.map((member) => {
                const id = getId(member);
                const selected = selectedIds.includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    disabled={saving}
                    onClick={() => toggleMember(id)}
                    className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                      selected
                        ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                        : "border-transparent hover:bg-[var(--tf-surface-secondary)]"
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
                      <UserRound size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                        {getName(member)}
                      </p>

                      <p className="truncate text-xs text-[var(--tf-muted)]">
                        {member.email || "Team member"}
                      </p>
                    </div>

                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        selected
                          ? "border-[var(--tf-primary)] bg-[var(--tf-primary)] text-white"
                          : "border-[var(--tf-border)]"
                      }`}
                    >
                      {selected && <Check size={13} />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Error */}
          {error && members.length > 0 && (
            <p className="mt-2 flex items-center gap-2 text-xs text-[var(--tf-danger)]">
              <AlertCircle size={14} />
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="mt-5 flex justify-end gap-3 border-t border-[var(--tf-border)] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              disabled={loading || members.length === 0}
            >
              Save Assignments
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
