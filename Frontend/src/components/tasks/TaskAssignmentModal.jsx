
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

const fieldClass =
  "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]";

const getId = (item) =>
  String(item?.id || item?._id || item || "");

const getItems = (response) => {
  if (Array.isArray(response)) return response;
  return response?.items || response?.data?.items || [];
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
  saving,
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
        (task.assigned_member_ids || []).map((id) => String(id))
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

        const team = teamResponse?.team || teamResponse;
        const teamMemberIds = (
          team?.member_ids || team?.members || []
        )
          .map((member) => getId(member))
          .filter(Boolean);

        const activeMembers = getItems(usersResponse);

        const filteredMembers = activeMembers.filter((member) =>
          teamMemberIds.includes(getId(member))
        );

        setTeamName(team?.name || team?.team_name || "Selected team");
        setMembers(filteredMembers);
      } catch (err) {
        if (cancelled) return;

        console.error("Failed to load team members:", err);

        setError(
          err.response?.data?.detail ||
            "Unable to load team members. Please try again."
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
    setSelectedIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const removeMember = (memberId) => {
    setSelectedIds((prev) =>
      prev.filter((id) => id !== memberId)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!selectedIds.length) {
      setError("Please select at least one team member.");
      return;
    }

    onSave(selectedIds);
  };

  if (!task) return null;

  const selectedMembers = members.filter((member) =>
    selectedIds.includes(getId(member))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div className="my-auto flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--tf-text)]">
              Assign members
            </h2>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Select members for this task.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-[var(--tf-surface-secondary)]"
          >
            <X size={20} />
          </button>
        </div>

        {/* Task information */}
        <div className="mt-5 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
          <p className="text-xs text-[var(--tf-muted)]">Task</p>
          <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
            {task.title}
          </p>

          <p className="mt-3 text-xs text-[var(--tf-muted)]">Team</p>
          <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
            {teamName || "Loading team..."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 flex min-h-0 flex-1 flex-col"
        >
          {/* Selected members */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-semibold text-[var(--tf-text)]">
                Selected members
              </label>

              <span className="rounded-full bg-[var(--tf-primary)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--tf-primary)]">
                {selectedIds.length} selected
              </span>
            </div>

            {selectedMembers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selectedMembers.map((member) => (
                  <span
                    key={getId(member)}
                    className="flex items-center gap-2 rounded-full bg-[var(--tf-primary)]/10 px-3 py-1.5 text-xs font-medium text-[var(--tf-primary)]"
                  >
                    {getName(member)}

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => removeMember(getId(member))}
                      className="rounded-full hover:bg-[var(--tf-primary)]/20"
                      aria-label={`Remove ${getName(member)}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-[var(--tf-border)] p-3 text-center text-xs text-[var(--tf-muted)]">
                No members selected yet.
              </p>
            )}
          </div>

          {/* Search */}
          <label className="mb-3 block text-sm font-semibold text-[var(--tf-text)]">
            Team members

            <div className="relative mt-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
              />

              <input
                type="search"
                className={`${fieldClass} pl-9`}
                placeholder="Search member name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                disabled={loading || saving}
              />
            </div>
          </label>

          {/* Member list */}
          <div className="min-h-[150px] flex-1 space-y-2 overflow-y-auto rounded-lg border border-[var(--tf-border)] p-2">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--tf-muted)]">
                <LoaderCircle size={18} className="animate-spin" />
                Loading team members...
              </div>
            ) : error && members.length === 0 ? (
              <div className="flex items-center gap-2 p-3 text-sm text-red-500">
                <AlertCircle size={17} />
                {error}
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-10 text-center">
                <Users
                  size={25}
                  className="mx-auto text-[var(--tf-muted)]"
                />
                <p className="mt-2 text-sm text-[var(--tf-muted)]">
                  {members.length === 0
                    ? "No active members found in this team."
                    : "No matching members found."}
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
                    className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                      selected
                        ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                        : "border-transparent hover:bg-[var(--tf-surface-secondary)]"
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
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
                      className={`flex h-5 w-5 items-center justify-center rounded border ${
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
            <p className="mt-2 text-xs text-red-500">{error}</p>
          )}

          {/* Footer */}
          <div className="mt-5 flex justify-end gap-3 border-t border-[var(--tf-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[var(--tf-border)] px-4 py-2 text-sm text-[var(--tf-text)]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || loading || members.length === 0}
              className="rounded-lg bg-[var(--tf-primary)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Assigning..." : "Save assignments"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
