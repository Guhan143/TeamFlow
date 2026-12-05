
import { useEffect, useMemo, useState } from "react";
import {
  X,
  UsersRound,
  Search,
  UserPlus,
  UserMinus,
  UserRound,
  Mail,
  Check,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Input from "../ui/Input";

export default function TeamMembersModal({
  open,
  onClose,
  team,
  availableMembers = [],
  onAddMember,
  onRemoveMember,
  loading = false,
}) {
  const [search, setSearch] = useState("");
  const [assignedIds, setAssignedIds] = useState([]);
  const [processingId, setProcessingId] = useState("");

  // =========================================
  // INITIALIZE MEMBERS
  // =========================================

  useEffect(() => {
    if (!open) return;

    setSearch("");
    setAssignedIds(
      (team?.member_ids || []).map(String)
    );
    setProcessingId("");
  }, [open, team]);

  // =========================================
  // HELPERS
  // =========================================

  const getId = (member) =>
    String(member?.id || member?._id || "");

  const getName = (member) =>
    member?.full_name ||
    member?.name ||
    member?.username ||
    member?.email ||
    "Unnamed Member";

  // =========================================
  // ASSIGNED MEMBERS
  // =========================================

  const assignedMembers = useMemo(
    () =>
      availableMembers.filter((member) =>
        assignedIds.includes(getId(member))
      ),
    [availableMembers, assignedIds]
  );

  // =========================================
  // FILTER MEMBERS
  // =========================================

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return availableMembers.filter((member) => {
      const matchesSearch =
        getName(member).toLowerCase().includes(query) ||
        (member.email || "").toLowerCase().includes(query) ||
        (member.designation || "").toLowerCase().includes(query);

      return matchesSearch;
    });
  }, [availableMembers, search]);

  const availableCount = availableMembers.filter(
    (member) => !assignedIds.includes(getId(member))
  ).length;

  // =========================================
  // ADD MEMBER
  // =========================================

  const handleAdd = async (member) => {
    const id = getId(member);

    if (
      !id ||
      assignedIds.includes(id) ||
      processingId ||
      loading
    ) {
      return;
    }

    try {
      setProcessingId(id);

      if (!onAddMember) return;

      await onAddMember(id, member);

      // Update local state only after API success.
      setAssignedIds((previous) =>
        previous.includes(id)
          ? previous
          : [...previous, id]
      );
    } catch (error) {
      console.error("Unable to add team member:", error);
    } finally {
      setProcessingId("");
    }
  };

  // =========================================
  // REMOVE MEMBER
  // =========================================

  const handleRemove = async (member) => {
    const id = getId(member);

    if (
      !id ||
      !assignedIds.includes(id) ||
      processingId ||
      loading
    ) {
      return;
    }

    try {
      setProcessingId(id);

      if (!onRemoveMember) return;

      await onRemoveMember(id, member);

      // Update local state only after API success.
      setAssignedIds((previous) =>
        previous.filter((item) => item !== id)
      );
    } catch (error) {
      console.error("Unable to remove team member:", error);
    } finally {
      setProcessingId("");
    }
  };

  // =========================================
  // MODAL
  // =========================================

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading &&
          !processingId
        ) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-members-title"
        className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >

        {/* HEADER */}

        <div className="flex items-start justify-between border-b border-[var(--tf-border)] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <UsersRound size={22} />
            </div>

            <div>
              <h2
                id="team-members-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                Manage Team Members
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {team?.name || "Team"} · Manage assigned members
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading || Boolean(processingId)}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={19} />
          </Button>
        </div>

        {/* SUMMARY */}

        <div className="grid grid-cols-2 gap-3 border-b border-[var(--tf-border)] p-5">
          <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
            <p className="text-xs text-[var(--tf-muted)]">
              Assigned Members
            </p>

            <p className="mt-1 text-xl font-bold text-[var(--tf-text)]">
              {assignedIds.length}
            </p>
          </div>

          <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
            <p className="text-xs text-[var(--tf-muted)]">
              Available Members
            </p>

            <p className="mt-1 text-xl font-bold text-[var(--tf-text)]">
              {availableCount}
            </p>
          </div>
        </div>

        {/* CONTENT */}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-2">

          {/* ASSIGNED MEMBERS */}

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                Assigned Members
              </h3>

              <Badge variant="success">
                {assignedIds.length} Assigned
              </Badge>
            </div>

            {assignedMembers.length > 0 ? (
              <div className="space-y-2">
                {assignedMembers.map((member) => {
                  const id = getId(member);

                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] p-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
                        <UserRound size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                          {getName(member)}
                        </p>

                        <p className="mt-0.5 truncate text-xs text-[var(--tf-muted)]">
                          {member.designation || "Team Member"}
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={
                          loading ||
                          Boolean(processingId)
                        }
                        loading={processingId === id}
                        onClick={() => handleRemove(member)}
                        title="Remove member"
                        aria-label={`Remove ${getName(member)}`}
                      >
                        <UserMinus
                          size={17}
                          className="text-[var(--tf-danger)]"
                        />
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--tf-border)] p-8 text-center">
                <UsersRound
                  size={25}
                  className="mx-auto text-[var(--tf-muted)]"
                />

                <p className="mt-3 text-sm font-medium text-[var(--tf-text)]">
                  No members assigned
                </p>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Add members from the available members list.
                </p>
              </div>
            )}
          </section>

          {/* AVAILABLE MEMBERS */}

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                Available Members
              </h3>

              <Badge variant="info">
                {filteredMembers.filter(
                  (member) => !assignedIds.includes(getId(member))
                ).length} Available
              </Badge>
            </div>

            {/* SEARCH */}

            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
              />

              <Input
                id="available-member-search"
                placeholder="Search members..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                className="pl-10"
                aria-label="Search available members"
              />
            </div>

            {/* MEMBER LIST */}

            <div className="space-y-2">
              {filteredMembers.length > 0 ? (
                filteredMembers.map((member) => {
                  const id = getId(member);
                  const isAssigned = assignedIds.includes(id);

                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] p-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
                        <UserRound size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                          {getName(member)}
                        </p>

                        <p className="mt-0.5 truncate text-xs text-[var(--tf-muted)]">
                          {member.designation || "Team Member"}
                        </p>

                        {member.email && (
                          <p className="mt-1 flex items-center gap-1 truncate text-xs text-[var(--tf-muted)]">
                            <Mail size={11} />
                            {member.email}
                          </p>
                        )}
                      </div>

                      {isAssigned ? (
                        <Badge variant="success">
                          <Check
                            size={12}
                            className="mr-1 inline"
                          />
                          Added
                        </Badge>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={
                            loading ||
                            Boolean(processingId)
                          }
                          loading={processingId === id}
                          onClick={() => handleAdd(member)}
                          title="Add member"
                          aria-label={`Add ${getName(member)}`}
                        >
                          <UserPlus
                            size={17}
                            className="text-[var(--tf-primary)]"
                          />
                        </Button>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--tf-border)] p-8 text-center">
                  <Search
                    size={23}
                    className="mx-auto text-[var(--tf-muted)]"
                  />

                  <p className="mt-3 text-sm font-medium text-[var(--tf-text)]">
                    No members found
                  </p>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    Try another search term.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* FOOTER */}

        <div className="flex justify-end border-t border-[var(--tf-border)] p-5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading || Boolean(processingId)}
          >
            Close
          </Button>
        </div>

      </div>
    </div>
  );
}
