
import { useEffect, useMemo, useState } from "react";
import {
  X,
  Plus,
  Users,
  FileText,
  FolderKanban,
  UsersRound,
  Search,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

// -----------------------------------------
// Helpers
// -----------------------------------------

const createInitialForm = () => ({
  resource_request_id: "",
  project_id: "",
  team_id: "",
  member_ids: [],
  notes: "",
});

const getId = (value) => {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    return String(value.id || value._id || "");
  }

  return String(value);
};

const getName = (item) =>
  item?.full_name ||
  item?.name ||
  item?.username ||
  item?.email ||
  "Unknown";

const getProjectName = (project) =>
  project?.name ||
  project?.project_name ||
  project?.title ||
  "Unnamed Project";

const getTeamName = (team) =>
  team?.name ||
  team?.team_name ||
  "Unnamed Team";

const getSkillIds = (item) => {
  const values = item?.skill_ids || item?.skills || [];

  if (!Array.isArray(values)) return [];

  return values.map(getId).filter(Boolean);
};

const getErrorMessage = (err) => {
  const detail = err?.response?.data?.detail;
  const message = err?.response?.data?.message;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || item.message || "Validation error")
      .join(", ");
  }

  if (typeof detail === "string") return detail;
  if (typeof message === "string") return message;
  if (typeof err?.message === "string") return err.message;

  return "Unable to create allocation. Please try again.";
};

const getTeamMemberIds = (team) => {
  if (!team) return [];

  const members = team.members || team.member_ids || [];

  if (!Array.isArray(members)) return [];

  return members.map(getId).filter(Boolean);
};

// -----------------------------------------
// Component
// -----------------------------------------

export default function AllocationFormModal({
  open,
  onClose,
  onSubmit,
  projects = [],
  teams = [],
  users = [],
  resourceRequests = [],
  skills = [],
  loading = false,
}) {
  const [form, setForm] = useState(createInitialForm);
  const [error, setError] = useState("");
  const [memberSearch, setMemberSearch] = useState("");

  // -----------------------------------------
  // Reset form when opened
  // -----------------------------------------

  useEffect(() => {
    if (open) {
      setForm(createInitialForm());
      setError("");
      setMemberSearch("");
    }
  }, [open]);

  // -----------------------------------------
  // Escape key
  // -----------------------------------------

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, loading, onClose]);

  // -----------------------------------------
  // Approved resource requests
  // -----------------------------------------

  const approvedRequests = useMemo(
    () =>
      resourceRequests.filter(
        (request) =>
          request.status?.toLowerCase() === "approved" &&
          request.is_deleted !== true
      ),
    [resourceRequests]
  );

  // -----------------------------------------
  // Selected request
  // -----------------------------------------

  const selectedRequest = useMemo(
    () =>
      approvedRequests.find(
        (request) => getId(request) === form.resource_request_id
      ),
    [approvedRequests, form.resource_request_id]
  );

  // -----------------------------------------
  // Selected project
  // -----------------------------------------

  const selectedProject = useMemo(
    () =>
      projects.find(
        (project) => getId(project) === form.project_id
      ),
    [projects, form.project_id]
  );

  // -----------------------------------------
  // Available teams for selected project
  // -----------------------------------------

  const availableTeams = useMemo(() => {
    if (!selectedProject) return [];

    const projectTeamIds = (
      selectedProject.team_ids || []
    )
      .map(getId)
      .filter(Boolean);

    if (projectTeamIds.length === 0) return [];

    return teams.filter((team) => {
      const isActive =
        team.is_active !== false &&
        team.is_deleted !== true;

      return (
        isActive &&
        projectTeamIds.includes(getId(team))
      );
    });
  }, [teams, selectedProject]);

  // -----------------------------------------
  // Selected team
  // -----------------------------------------

  const selectedTeam = useMemo(
    () =>
      availableTeams.find(
        (team) => getId(team) === form.team_id
      ),
    [availableTeams, form.team_id]
  );

  // -----------------------------------------
  // Team member IDs
  // -----------------------------------------

  const teamMemberIds = useMemo(
    () => new Set(getTeamMemberIds(selectedTeam)),
    [selectedTeam]
  );

  // -----------------------------------------
  // Eligible active team members
  // -----------------------------------------

  const activeMembers = useMemo(() => {
    if (!selectedTeam || teamMemberIds.size === 0) {
      return [];
    }

    return users.filter((user) => {
      const isMember =
        user.role?.toLowerCase() === "member";

      const isActive =
        user.is_active !== false &&
        user.is_deleted !== true;

      const belongsToTeam = teamMemberIds.has(getId(user));

      return isMember && isActive && belongsToTeam;
    });
  }, [users, selectedTeam, teamMemberIds]);

  // -----------------------------------------
  // Search members
  // -----------------------------------------

  const filteredMembers = useMemo(() => {
    const value = memberSearch.trim().toLowerCase();

    if (!value) return activeMembers;

    return activeMembers.filter((member) => {
      const searchableText = [
        getName(member),
        member.email || "",
        member.username || "",
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(value);
    });
  }, [activeMembers, memberSearch]);

  // -----------------------------------------
  // Selected members
  // -----------------------------------------

  const selectedMembers = useMemo(
    () =>
      activeMembers.filter((member) =>
        form.member_ids.includes(getId(member))
      ),
    [activeMembers, form.member_ids]
  );

  // -----------------------------------------
  // Requested member count
  // -----------------------------------------

  const requestedMemberCount = Number(
    selectedRequest?.requested_members || 0
  );

  const selectedMemberCount = form.member_ids.length;

  const memberCountSatisfied =
    requestedMemberCount > 0 &&
    selectedMemberCount === requestedMemberCount;

  // -----------------------------------------
  // Required skills
  // -----------------------------------------

  const requiredSkills = useMemo(
    () => getSkillIds(selectedRequest),
    [selectedRequest]
  );

  // -----------------------------------------
  // Skills covered by selected members
  // -----------------------------------------

  const coveredSkills = useMemo(() => {
    const skillSet = new Set();

    selectedMembers.forEach((member) => {
      getSkillIds(member).forEach((skillId) => {
        skillSet.add(skillId);
      });
    });

    return skillSet;
  }, [selectedMembers]);

  const missingSkills = requiredSkills.filter(
    (skillId) => !coveredSkills.has(skillId)
  );

  const skillsCovered = missingSkills.length === 0;

  // -----------------------------------------
  // Skill names for display
  // -----------------------------------------

  const getSkillName = (skillId) => {
    const skill = skills.find(
      (item) => getId(item) === skillId
    );

    return (
      skill?.name ||
      skill?.skill_name ||
      skill?.title ||
      `Skill (${skillId.slice(0, 8)})`
    );
  };

  // -----------------------------------------
  // Update form field
  // -----------------------------------------

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  };

  // -----------------------------------------
  // Resource request change
  // -----------------------------------------

  const handleRequestChange = (requestId) => {
    const request = approvedRequests.find(
      (item) => getId(item) === requestId
    );

    const projectId = getId(request?.project_id);

    setForm((previous) => ({
      ...previous,
      resource_request_id: requestId,
      project_id: projectId,
      team_id: "",
      member_ids: [],
    }));

    setMemberSearch("");
    setError("");
  };

  // -----------------------------------------
  // Team change
  // -----------------------------------------

  const handleTeamChange = (teamId) => {
    setForm((previous) => ({
      ...previous,
      team_id: teamId,
      member_ids: [],
    }));

    setMemberSearch("");
    setError("");
  };

  // -----------------------------------------
  // Toggle member
  // -----------------------------------------

  const toggleMember = (memberId) => {
    setForm((previous) => {
      const alreadySelected =
        previous.member_ids.includes(memberId);

      return {
        ...previous,
        member_ids: alreadySelected
          ? previous.member_ids.filter(
              (id) => id !== memberId
            )
          : [...previous.member_ids, memberId],
      };
    });

    setError("");
  };

  // -----------------------------------------
  // Submit validation
  // -----------------------------------------

  const validateForm = () => {
    if (!form.resource_request_id || !selectedRequest) {
      return "Please select a valid approved resource request.";
    }

    if (
      selectedRequest.status?.toLowerCase() !== "approved"
    ) {
      return "This resource request is no longer approved.";
    }

    if (!form.project_id || !selectedProject) {
      return "Project information is unavailable.";
    }

    if (!form.team_id || !selectedTeam) {
      return "Please select a valid team.";
    }

    const projectTeamIds = (
      selectedProject.team_ids || []
    ).map(getId);

    if (!projectTeamIds.includes(getId(selectedTeam))) {
      return "The selected team does not belong to this project.";
    }

    if (activeMembers.length === 0) {
      return "No eligible active members are available in this team.";
    }

    if (form.member_ids.length === 0) {
      return "Please select members for this allocation.";
    }

    if (selectedMemberCount !== requestedMemberCount) {
      return `Please select exactly ${requestedMemberCount} members for this resource request.`;
    }

    if (selectedMembers.length !== form.member_ids.length) {
      return "One or more selected members are no longer eligible for this team.";
    }

    if (!skillsCovered) {
      return "Selected members do not cover all required skills.";
    }

    if (form.notes.length > 1000) {
      return "Allocation notes cannot exceed 1000 characters.";
    }

    return "";
  };

  // -----------------------------------------
  // Submit allocation
  // -----------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      resource_request_id: form.resource_request_id,
      project_id: form.project_id,
      team_id: form.team_id,
      member_ids: [...form.member_ids],
      notes: form.notes.trim() || null,
    };

    try {
      setError("");
      await onSubmit(payload);
    } catch (err) {
      console.error("Allocation creation error:", err);
      setError(getErrorMessage(err));
    }
  };

  // -----------------------------------------
  // Modal visibility
  // -----------------------------------------

  if (!open) return null;

  // -----------------------------------------
  // Theme styles
  // -----------------------------------------

  const surfaceStyle = {
    backgroundColor: "var(--tf-surface)",
    color: "var(--tf-text)",
    borderColor: "var(--tf-border)",
  };

  const mutedStyle = {
    color: "var(--tf-muted)",
  };

  const inputStyle = {
    backgroundColor: "var(--tf-surface)",
    color: "var(--tf-text)",
    borderColor: "var(--tf-border)",
  };

  const primaryStyle = {
    backgroundColor: "var(--tf-primary)",
    color: "#FFFFFF",
  };

  const primarySoftStyle = {
    backgroundColor:
      "color-mix(in srgb, var(--tf-primary) 10%, transparent)",
    color: "var(--tf-primary)",
  };

  const successStyle = {
    backgroundColor:
      "color-mix(in srgb, var(--tf-success) 10%, transparent)",
    color: "var(--tf-success)",
  };

  const warningStyle = {
    backgroundColor:
      "color-mix(in srgb, var(--tf-danger) 8%, transparent)",
    color: "var(--tf-danger)",
  };

  // -----------------------------------------
  // Render
  // -----------------------------------------

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="allocation-modal-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={surfaceStyle}
      >
        {/* Header */}

        <div
          className="flex items-center justify-between border-b px-6 py-5"
          style={{ borderColor: "var(--tf-border)" }}
        >
          <div>
            <div className="flex items-center gap-2">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={primarySoftStyle}
              >
                <UsersRound size={20} />
              </div>

              <h2
                id="allocation-modal-title"
                className="text-lg font-bold"
              >
                Create Allocation
              </h2>
            </div>

            <p className="mt-2 text-sm" style={mutedStyle}>
              Assign approved resources to a project and team.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onClose?.()}
            disabled={loading}
            aria-label="Close allocation modal"
            className="rounded-lg p-2 transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
            style={mutedStyle}
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}

        <form
          onSubmit={handleSubmit}
          className="space-y-6 overflow-y-auto p-6"
        >
          {/* Error */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border p-3 text-sm"
              style={warningStyle}
            >
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </div>
          )}

          {/* Resource Request */}

          <section>
            <label className="mb-2 block text-sm font-semibold">
              <FileText
                size={15}
                className="mr-2 inline"
              />
              Approved Resource Request *
            </label>

            <select
              value={form.resource_request_id}
              onChange={(event) =>
                handleRequestChange(event.target.value)
              }
              required
              disabled={loading}
              className="w-full rounded-lg border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
              style={inputStyle}
            >
              <option value="">
                Select Resource Request
              </option>

              {approvedRequests.map((request) => (
                <option
                  key={getId(request)}
                  value={getId(request)}
                >
                  {`${request.requested_members} Members • ${
                    request.skill_ids?.length || 0
                  } Skills • ${
                    request.reason?.slice(0, 55) ||
                    "Resource Request"
                  }`}
                </option>
              ))}
            </select>

            {approvedRequests.length === 0 && (
              <p
                className="mt-2 text-xs"
                style={{ color: "var(--tf-danger)" }}
              >
                No approved resource requests are available.
              </p>
            )}

            {selectedRequest && (
              <div
                className="mt-3 rounded-lg p-3"
                style={primarySoftStyle}
              >
                <p className="text-xs font-semibold">
                  Request Information
                </p>

                <p className="mt-1 text-sm">
                  {requestedMemberCount} members requested
                  {" • "}
                  {requiredSkills.length} required skills
                </p>

                {selectedRequest.reason && (
                  <p className="mt-2 text-xs leading-5">
                    {selectedRequest.reason}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Project and Team */}

          <section className="grid gap-4 sm:grid-cols-2">
            {/* Project */}

            <div>
              <label className="mb-2 block text-sm font-semibold">
                <FolderKanban
                  size={15}
                  className="mr-2 inline"
                />
                Project *
              </label>

              <select
                value={form.project_id}
                disabled
                className="w-full rounded-lg border px-4 py-3 text-sm disabled:opacity-70"
                style={{
                  ...inputStyle,
                  backgroundColor:
                    "var(--tf-surface-secondary)",
                }}
              >
                <option value="">
                  Select a resource request first
                </option>

                {selectedProject && (
                  <option value={getId(selectedProject)}>
                    {getProjectName(selectedProject)}
                  </option>
                )}
              </select>
            </div>

            {/* Team */}

            <div>
              <label className="mb-2 block text-sm font-semibold">
                <Users
                  size={15}
                  className="mr-2 inline"
                />
                Team *
              </label>

              <select
                value={form.team_id}
                onChange={(event) =>
                  handleTeamChange(event.target.value)
                }
                disabled={
                  !form.project_id ||
                  loading ||
                  availableTeams.length === 0
                }
                required
                className="w-full rounded-lg border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                style={inputStyle}
              >
                <option value="">Select Team</option>

                {availableTeams.map((team) => (
                  <option
                    key={getId(team)}
                    value={getId(team)}
                  >
                    {getTeamName(team)}
                  </option>
                ))}
              </select>

              {form.project_id &&
                availableTeams.length === 0 && (
                  <p
                    className="mt-2 text-xs"
                    style={{ color: "var(--tf-danger)" }}
                  >
                    No active teams are assigned to this project.
                  </p>
                )}
            </div>
          </section>

          {/* Members */}

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold">
                <Users
                  size={15}
                  className="mr-2 inline"
                />
                Select Members *
              </label>

              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={primarySoftStyle}
              >
                {selectedMemberCount} / {requestedMemberCount || 0} Selected
              </span>
            </div>

            {/* Member count guidance */}

            {selectedRequest && (
              <div
                className="mb-3 rounded-lg p-3 text-xs"
                style={
                  memberCountSatisfied
                    ? successStyle
                    : primarySoftStyle
                }
              >
                {memberCountSatisfied
                  ? `Required member count reached: ${requestedMemberCount}.`
                  : `Select exactly ${requestedMemberCount} members. ${
                      Math.max(
                        requestedMemberCount - selectedMemberCount,
                        0
                      )
                    } more needed.`}
              </div>
            )}

            {/* Member search */}

            <div className="relative mb-3">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={mutedStyle}
              />

              <input
                type="text"
                value={memberSearch}
                onChange={(event) =>
                  setMemberSearch(event.target.value)
                }
                placeholder="Search team members by name or email..."
                disabled={!form.team_id || loading}
                className="w-full rounded-lg border py-3 pl-10 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                style={inputStyle}
              />
            </div>

            {/* Member list */}

            <div
              className="max-h-64 space-y-2 overflow-y-auto rounded-xl border p-3"
              style={{ borderColor: "var(--tf-border)" }}
            >
              {!form.team_id ? (
                <p
                  className="py-8 text-center text-sm"
                  style={mutedStyle}
                >
                  Select a team to choose members.
                </p>
              ) : teamMemberIds.size === 0 ? (
                <p
                  className="py-8 text-center text-sm"
                  style={mutedStyle}
                >
                  This team has no member information available.
                </p>
              ) : activeMembers.length === 0 ? (
                <p
                  className="py-8 text-center text-sm"
                  style={mutedStyle}
                >
                  No active members are available in this team.
                </p>
              ) : filteredMembers.length > 0 ? (
                filteredMembers.map((member) => {
                  const memberId = getId(member);

                  const isSelected =
                    form.member_ids.includes(memberId);

                  const selectionLimitReached =
                    !isSelected &&
                    selectedMemberCount >= requestedMemberCount &&
                    requestedMemberCount > 0;

                  return (
                    <label
                      key={memberId}
                      className={`flex items-center gap-3 rounded-lg border p-3 transition ${
                        selectionLimitReached
                          ? "cursor-not-allowed opacity-50"
                          : "cursor-pointer"
                      }`}
                      style={{
                        borderColor: isSelected
                          ? "var(--tf-primary)"
                          : "var(--tf-border)",
                        backgroundColor: isSelected
                          ? "color-mix(in srgb, var(--tf-primary) 7%, transparent)"
                          : "transparent",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          toggleMember(memberId)
                        }
                        disabled={
                          loading || selectionLimitReached
                        }
                        className="h-4 w-4"
                        style={{
                          accentColor: "var(--tf-primary)",
                        }}
                      />

                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={primarySoftStyle}
                      >
                        {getName(member)
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {getName(member)}
                        </p>

                        <p
                          className="truncate text-xs"
                          style={mutedStyle}
                        >
                          {member.email || "No email available"}
                        </p>
                      </div>

                      {isSelected && (
                        <CheckCircle2
                          size={18}
                          style={{
                            color: "var(--tf-primary)",
                          }}
                        />
                      )}
                    </label>
                  );
                })
              ) : (
                <p
                  className="py-8 text-center text-sm"
                  style={mutedStyle}
                >
                  No matching team members found.
                </p>
              )}
            </div>

            {/* Skill coverage */}

            {selectedRequest && requiredSkills.length > 0 && (
              <div
                className="mt-3 rounded-lg p-3 text-xs"
                style={
                  skillsCovered
                    ? successStyle
                    : warningStyle
                }
              >
                <div className="flex items-center gap-2 font-semibold">
                  {skillsCovered ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <FileText size={15} />
                  )}

                  {skillsCovered
                    ? "All required skills are covered."
                    : "Some required skills are missing."}
                </div>

                {!skillsCovered && (
                  <div className="mt-2">
                    <p className="mb-1 font-medium">
                      Missing skills:
                    </p>

                    <ul className="list-inside list-disc space-y-1">
                      {missingSkills.map((skillId) => (
                        <li key={skillId}>
                          {getSkillName(skillId)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <p className="mt-2 text-xs" style={mutedStyle}>
              Only active members belonging to the selected team
              can be allocated. Selected members must collectively
              cover all required skills.
            </p>
          </section>

          {/* Notes */}

          <section>
            <label
              htmlFor="allocation-notes"
              className="mb-2 block text-sm font-semibold"
            >
              Allocation Notes
            </label>

            <textarea
              id="allocation-notes"
              value={form.notes}
              onChange={(event) =>
                updateField("notes", event.target.value)
              }
              rows={3}
              maxLength={1000}
              disabled={loading}
              placeholder="Enter additional allocation notes..."
              className="w-full resize-none rounded-lg border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
              style={inputStyle}
            />

            <p
              className="mt-1 text-right text-xs"
              style={mutedStyle}
            >
              {form.notes.length}/1000
            </p>
          </section>

          {/* Footer */}

          <div
            className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end"
            style={{ borderColor: "var(--tf-border)" }}
          >
            <button
              type="button"
              onClick={() => onClose?.()}
              disabled={loading}
              className="rounded-lg border px-5 py-2.5 text-sm font-semibold transition hover:opacity-80 disabled:opacity-50"
              style={inputStyle}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                !selectedRequest ||
                !selectedProject ||
                !selectedTeam ||
                activeMembers.length === 0 ||
                !memberCountSatisfied ||
                !skillsCovered
              }
              className="flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              style={primaryStyle}
            >
              <Plus size={17} />

              {loading
                ? "Creating Allocation..."
                : "Create Allocation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
