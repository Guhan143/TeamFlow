
import { useEffect, useState } from "react";
import {
  X,
  UsersRound,
  FileText,
  UserRound,
  ShieldCheck,
} from "lucide-react";

import Button from "../ui/Button";
import Input from "../ui/Input";

const initialForm = {
  name: "",
  description: "",
  manager_id: "",
  team_leader_id: "",
};

const fieldClass =
  "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10";

export default function TeamFormModal({
  open,
  onClose,
  onSubmit,
  team = null,
  managers = [],
  leaders = [],
  loading = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});

  const isEdit = Boolean(team);

  useEffect(() => {
    if (!open) return;

    setForm({
      name: team?.name || "",
      description: team?.description || "",
      manager_id: team?.manager_id || "",
      team_leader_id: team?.team_leader_id || "",
    });

    setErrors({});
  }, [open, team]);

  if (!open) return null;

  // =========================================
  // FORM HANDLERS
  // =========================================

  const handleChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  // =========================================
  // VALIDATION
  // =========================================

  const validate = () => {
    const nextErrors = {};

    const name = form.name.trim();

    if (!name) {
      nextErrors.name = "Team name is required.";
    } else if (name.length < 2 || name.length > 100) {
      nextErrors.name =
        "Team name must be between 2 and 100 characters.";
    }

    if (form.description.length > 500) {
      nextErrors.description =
        "Description cannot exceed 500 characters.";
    }

    if (!isEdit && !form.manager_id) {
      nextErrors.manager_id =
        "Please select a Team Manager.";
    }

    if (!isEdit && !form.team_leader_id) {
      nextErrors.team_leader_id =
        "Please select a Team Leader.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // =========================================
  // SUBMIT
  // =========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || !validate()) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
    };

    // Leadership is assigned during team creation.
    if (!isEdit) {
      payload.manager_id = form.manager_id;
      payload.team_leader_id = form.team_leader_id;
    }

    await onSubmit?.(payload);
  };

  // =========================================
  // HELPERS
  // =========================================

  const getUserLabel = (user) =>
    user.full_name ||
    user.name ||
    user.username ||
    user.email ||
    "Unnamed User";

  const getUserId = (user) =>
    user.id || user._id;

  // =========================================
  // UI
  // =========================================

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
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
        aria-labelledby="team-modal-title"
        className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >

        {/* HEADER */}

        <div className="flex items-start justify-between border-b border-[var(--tf-border)] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <UsersRound size={22} />
            </div>

            <div>
              <h2
                id="team-modal-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                {isEdit ? "Edit Team" : "Create New Team"}
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {isEdit
                  ? "Update your team's basic information."
                  : "Set up a new team and assign its leadership."}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={19} />
          </Button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>

          <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5 sm:p-6">

            {/* TEAM NAME */}

            <Input
              id="team-name"
              label="Team Name *"
              placeholder="e.g. Frontend Development Team"
              value={form.name}
              onChange={(event) =>
                handleChange("name", event.target.value)
              }
              maxLength={100}
              error={errors.name}
            />

            {/* DESCRIPTION */}

            <div className="space-y-1.5">
              <label
                htmlFor="team-description"
                className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]"
              >
                <FileText
                  size={16}
                  className="text-[var(--tf-primary)]"
                />
                Description
              </label>

              <textarea
                id="team-description"
                rows={4}
                maxLength={500}
                placeholder="Describe the team's responsibilities and objectives..."
                value={form.description}
                onChange={(event) =>
                  handleChange("description", event.target.value)
                }
                className={`${fieldClass} resize-none`}
              />

              <div className="flex justify-between text-xs">
                {errors.description ? (
                  <span className="text-[var(--tf-danger)]">
                    {errors.description}
                  </span>
                ) : (
                  <span className="text-[var(--tf-muted)]">
                    Optional team description
                  </span>
                )}

                <span className="text-[var(--tf-muted)]">
                  {form.description.length}/500
                </span>
              </div>
            </div>

            {/* LEADERSHIP - CREATE ONLY */}

            {!isEdit && (
              <div className="space-y-5">

                {/* TEAM MANAGER */}

                <div className="space-y-1.5">
                  <label
                    htmlFor="team-manager"
                    className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]"
                  >
                    <ShieldCheck
                      size={16}
                      className="text-[var(--tf-primary)]"
                    />
                    Team Manager *
                  </label>

                  <select
                    id="team-manager"
                    value={form.manager_id}
                    onChange={(event) =>
                      handleChange("manager_id", event.target.value)
                    }
                    className={fieldClass}
                    aria-invalid={Boolean(errors.manager_id)}
                  >
                    <option value="">
                      Select Team Manager
                    </option>

                    {managers.map((manager) => (
                      <option
                        key={getUserId(manager)}
                        value={getUserId(manager)}
                      >
                        {getUserLabel(manager)}
                      </option>
                    ))}
                  </select>

                  {errors.manager_id && (
                    <p className="text-xs text-[var(--tf-danger)]">
                      {errors.manager_id}
                    </p>
                  )}
                </div>

                {/* TEAM LEADER */}

                <div className="space-y-1.5">
                  <label
                    htmlFor="team-leader"
                    className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]"
                  >
                    <UserRound
                      size={16}
                      className="text-[var(--tf-primary)]"
                    />
                    Team Leader *
                  </label>

                  <select
                    id="team-leader"
                    value={form.team_leader_id}
                    onChange={(event) =>
                      handleChange("team_leader_id", event.target.value)
                    }
                    className={fieldClass}
                    aria-invalid={Boolean(errors.team_leader_id)}
                  >
                    <option value="">
                      Select Team Leader
                    </option>

                    {leaders.map((leader) => (
                      <option
                        key={getUserId(leader)}
                        value={getUserId(leader)}
                      >
                        {getUserLabel(leader)}
                      </option>
                    ))}
                  </select>

                  {errors.team_leader_id && (
                    <p className="text-xs text-[var(--tf-danger)]">
                      {errors.team_leader_id}
                    </p>
                  )}
                </div>

                {/* INFORMATION */}

                <div className="rounded-xl border border-[var(--tf-primary)]/20 bg-[var(--tf-primary)]/5 p-3">
                  <p className="text-xs leading-5 text-[var(--tf-muted)]">
                    Each team has exactly one Team Leader.
                    Team Members can be assigned separately
                    after creating the team.
                  </p>
                </div>

              </div>
            )}

          </div>

          {/* FOOTER */}

          <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] p-5 sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={loading}
            >
              {isEdit ? "Save Changes" : "Create Team"}
            </Button>
          </div>

        </form>
      </div>
    </div>
  );
}
