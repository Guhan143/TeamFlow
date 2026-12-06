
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
} from "lucide-react";

// -----------------------------------------
// Helpers
// -----------------------------------------

const getId = (value) => {
  if (!value) return "";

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

const getSkills = (member) => {
  const skills = member?.skill_ids || member?.skills || [];

  return skills.map((skill) => {
    if (typeof skill === "object") return getId(skill);
    return String(skill);
  });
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
  loading = false,
}) {
  const initialForm = {
    resource_request_id: "",
    project_id: "",
    team_id: "",
    member_ids: [],
    notes: "",
  };

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [memberSearch, setMemberSearch] = useState("");

  // -----------------------------------------
  // Reset form
  // -----------------------------------------

  useEffect(() => {
    if (open) {
      setForm(initialForm);
      setError("");
      setMemberSearch("");
    }
  }, [open]);

  // -----------------------------------------
  // Approved resource requests
  // -----------------------------------------

  const approvedRequests = useMemo(
    () =>
      resourceRequests.filter(
        (request) => request.status?.toLowerCase() === "approved"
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
  // Available teams
  // -----------------------------------------

  const availableTeams = useMemo(() => {
    if (!selectedProject) return [];

    const projectTeamIds = (
      selectedProject.team_ids || []
    ).map(getId);

    return teams.filter((team) => {
      const isActive =
        team.is_active !== false && team.is_deleted !== true;

      return isActive && projectTeamIds.includes(getId(team));
    });
  }, [teams, selectedProject]);

  // -----------------------------------------
  // Active members
  // -----------------------------------------

  const activeMembers = useMemo(
    () =>
      users.filter(
        (user) =>
          user.role?.toLowerCase() === "member" &&
          user.is_active !== false &&
          user.is_deleted !== true
      ),
    [users]
  );

  // -----------------------------------------
  // Member search
  // -----------------------------------------

  const filteredMembers = useMemo(() => {
    const value = memberSearch.trim().toLowerCase();

    if (!value) return activeMembers;

    return activeMembers.filter(
      (member) =>
        getName(member).toLowerCase().includes(value) ||
        member.email?.toLowerCase().includes(value)
    );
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
  // Required skill coverage
  // -----------------------------------------

  const requiredSkills = useMemo(
    () => (selectedRequest?.skill_ids || []).map(getId),
    [selectedRequest]
  );

  const coveredSkills = useMemo(() => {
    const skillSet = new Set();

    selectedMembers.forEach((member) => {
      getSkills(member).forEach((skill) => skillSet.add(skill));
    });

    return skillSet;
  }, [selectedMembers]);

  const missingSkills = requiredSkills.filter(
    (skill) => !coveredSkills.has(skill)
  );

  const skillsCovered = missingSkills.length === 0;

  // -----------------------------------------
  // Update form
  // -----------------------------------------

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  };

  // -----------------------------------------
  // Request change
  // -----------------------------------------

  const handleRequestChange = (requestId) => {
    const request = approvedRequests.find(
      (item) => getId(item) === requestId
    );

    setForm((previous) => ({
      ...previous,
      resource_request_id: requestId,
      project_id: getId(request?.project_id),
      team_id: "",
      member_ids: [],
    }));

    setError("");
    setMemberSearch("");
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
          ? previous.member_ids.filter((id) => id !== memberId)
          : [...previous.member_ids, memberId],
      };
    });

    setError("");
  };

  // -----------------------------------------
  // Submit
  // -----------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.resource_request_id) {
      setError("Please select an approved resource request.");
      return;
    }

    if (!form.project_id) {
      setError("Project information is unavailable.");
      return;
    }

    if (!form.team_id) {
      setError("Please select a team.");
      return;
    }

    if (form.member_ids.length === 0) {
      setError("Please select at least one member.");
      return;
    }

    if (!skillsCovered) {
      setError(
        "Selected members do not cover all the required skills."
      );
      return;
    }

    const payload = {
      resource_request_id: form.resource_request_id,
      project_id: form.project_id,
      team_id: form.team_id,
      member_ids: form.member_ids,
      notes: form.notes.trim() || null,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          "Unable to create allocation."
      );
    }
  };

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div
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

              <h2 className="text-lg font-bold">
                Create Allocation
              </h2>
            </div>

            <p className="mt-2 text-sm" style={mutedStyle}>
              Assign approved resources to a project and team.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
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
              className="rounded-lg border p-3 text-sm"
              style={warningStyle}
            >
              {error}
            </div>
          )}

          {/* Resource Request */}

          <section>
            <label className="mb-2 block text-sm font-semibold">
              <FileText size={15} className="mr-2 inline" />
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
              <option value="">Select Resource Request</option>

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
              <p className="mt-2 text-xs" style={{ color: "var(--tf-danger)" }}>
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
                  {selectedRequest.requested_members} members requested
                  {" • "}
                  {selectedRequest.skill_ids?.length || 0} required skills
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
                <FolderKanban size={15} className="mr-2 inline" />
                Project *
              </label>

              <select
                value={form.project_id}
                disabled
                className="w-full rounded-lg border px-4 py-3 text-sm disabled:opacity-70"
                style={{
                  ...inputStyle,
                  backgroundColor: "var(--tf-surface-secondary)",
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
                <Users size={15} className="mr-2 inline" />
                Team *
              </label>

              <select
                value={form.team_id}
                onChange={(event) =>
                  handleTeamChange(event.target.value)
                }
                disabled={!form.project_id || loading}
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

              {form.project_id && availableTeams.length === 0 && (
                <p className="mt-2 text-xs" style={{ color: "var(--tf-danger)" }}>
                  No active teams are assigned to this project.
                </p>
              )}
            </div>
          </section>

          {/* Members */}

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold">
                <Users size={15} className="mr-2 inline" />
                Select Members *
              </label>

              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={primarySoftStyle}
              >
                {form.member_ids.length} Selected
              </span>
            </div>

            {/* Search */}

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
                placeholder="Search members by name or email..."
                disabled={!form.team_id}
                className="w-full rounded-lg border py-3 pl-10 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                style={inputStyle}
              />
            </div>

            {/* Member List */}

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
              ) : filteredMembers.length > 0 ? (
                filteredMembers.map((member) => {
                  const memberId = getId(member);
                  const isSelected =
                    form.member_ids.includes(memberId);

                  return (
                    <label
                      key={memberId}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition"
                      style={{
                        borderColor: isSelected
                          ? "var(--tf-primary)"
                          : "transparent",
                        backgroundColor: isSelected
                          ? "color-mix(in srgb, var(--tf-primary) 7%, transparent)"
                          : "transparent",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleMember(memberId)}
                        disabled={loading}
                        className="h-4 w-4"
                        style={{ accentColor: "var(--tf-primary)" }}
                      />

                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={primarySoftStyle}
                      >
                        {getName(member).charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {getName(member)}
                        </p>

                        <p className="truncate text-xs" style={mutedStyle}>
                          {member.email || "No email available"}
                        </p>
                      </div>

                      {isSelected && (
                        <CheckCircle2
                          size={18}
                          style={{ color: "var(--tf-primary)" }}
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
                  No matching active members found.
                </p>
              )}
            </div>

            {/* Skill Coverage */}

            {selectedRequest && form.member_ids.length > 0 && (
              <div
                className="mt-3 rounded-lg p-3 text-xs"
                style={skillsCovered ? successStyle : warningStyle}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {skillsCovered ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <FileText size={15} />
                  )}

                  {skillsCovered
                    ? "Selected members cover all required skills."
                    : "Some required skills are not covered yet."}
                </div>

                {!skillsCovered && (
                  <p className="mt-1">
                    Missing skill IDs: {missingSkills.join(", ")}
                  </p>
                )}
              </div>
            )}

            <p className="mt-2 text-xs" style={mutedStyle}>
              Select members who collectively satisfy the resource request requirements.
            </p>
          </section>

          {/* Notes */}

          <section>
            <label className="mb-2 block text-sm font-semibold">
              Allocation Notes
            </label>

            <textarea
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
              onClick={onClose}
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
                approvedRequests.length === 0 ||
                !form.team_id ||
                form.member_ids.length === 0 ||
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
