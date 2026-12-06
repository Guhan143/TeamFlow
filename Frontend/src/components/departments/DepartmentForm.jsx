
import { useEffect, useState } from "react";
import { X, Building2, Users, UserRound, Save } from "lucide-react";

import Input from "../ui/Input";
import Button from "../ui/Button";

function getUserId(user) {
  return user.id || user._id;
}

function getUserLabel(user) {
  const name =
    user.full_name ||
    user.name ||
    user.username ||
    user.email ||
    "Unknown user";

  return user.email && user.email !== name
    ? `${name} (${user.email})`
    : name;
}

export default function DepartmentForm({
  department = null,
  managers = [],
  teamLeaders = [],
  saving = false,
  onSubmit,
  onCancel,
}) {
  const isEditing = Boolean(department);

  const [form, setForm] = useState({
    name: "",
    description: "",
    manager_id: "",
    team_leader_id: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({
      name: department?.name || "",
      description: department?.description || "",
      manager_id: department?.manager_id || "",
      team_leader_id: department?.team_leader_id || "",
    });

    setErrors({});
  }, [department]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      form: "",
    }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = "Department name is required";
    } else if (form.name.trim().length < 2) {
      nextErrors.name = "Minimum 2 characters required";
    } else if (form.name.trim().length > 100) {
      nextErrors.name = "Maximum 100 characters allowed";
    }

    if (form.description.length > 500) {
      nextErrors.description =
        "Maximum 500 characters allowed";
    }

    if (
      form.manager_id &&
      form.manager_id === form.team_leader_id
    ) {
      nextErrors.team_leader_id =
        "Manager and Team Leader must be different users";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      manager_id: form.manager_id || null,
      team_leader_id: form.team_leader_id || null,
    };

    try {
      await onSubmit(payload);
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        form:
          error?.message ||
          "Unable to save department",
      }));
    }
  };

  const selectClass =
    "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="department-form-title"
        className="tf-anim-up my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <Building2 size={21} />
            </div>

            <div>
              <h2
                id="department-form-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                {isEditing
                  ? "Edit Department"
                  : "Create Department"}
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {isEditing
                  ? "Update department information and assignments."
                  : "Create a new organizational department."}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
            aria-label="Close form"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5">
            {errors.form && (
              <div className="rounded-lg border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-3 text-sm text-[var(--tf-danger)]">
                {errors.form}
              </div>
            )}

            <div>
              <Input
                id="department-name"
                name="name"
                label="Department Name *"
                placeholder="e.g. Frontend Development"
                value={form.name}
                onChange={handleChange}
                error={errors.name}
                maxLength={100}
                autoFocus
              />
            </div>

            <div>
              <label
                htmlFor="department-description"
                className="mb-1.5 block text-sm font-semibold text-[var(--tf-text)]"
              >
                Description
              </label>

              <textarea
                id="department-description"
                name="description"
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={handleChange}
                placeholder="Enter department description..."
                className={`w-full resize-none rounded-lg border bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10 ${
                  errors.description
                    ? "border-[var(--tf-danger)]"
                    : "border-[var(--tf-border)]"
                }`}
              />

              <div className="mt-1 flex justify-between">
                {errors.description ? (
                  <p className="text-xs text-[var(--tf-danger)]">
                    {errors.description}
                  </p>
                ) : (
                  <span />
                )}

                <span className="text-xs text-[var(--tf-muted)]">
                  {form.description.length}/500
                </span>
              </div>
            </div>

            <div className="border-t border-[var(--tf-border)] pt-5">
              <div className="mb-4 flex items-center gap-2">
                <Users
                  size={18}
                  className="text-[var(--tf-primary)]"
                />

                <h3 className="text-sm font-bold text-[var(--tf-text)]">
                  Department Assignments
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="department-manager"
                    className="mb-1.5 block text-sm font-semibold text-[var(--tf-text)]"
                  >
                    Team Manager
                  </label>

                  <div className="relative">
                    <UserRound
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                    />

                    <select
                      id="department-manager"
                      name="manager_id"
                      value={form.manager_id}
                      onChange={handleChange}
                      className={`${selectClass} pl-10`}
                    >
                      <option value="">No Manager Assigned</option>

                      {managers.map((user) => (
                        <option
                          key={getUserId(user)}
                          value={getUserId(user)}
                          disabled={
                            getUserId(user) === form.team_leader_id
                          }
                        >
                          {getUserLabel(user)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    Select an active Team Manager.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="department-team-leader"
                    className="mb-1.5 block text-sm font-semibold text-[var(--tf-text)]"
                  >
                    Team Leader
                  </label>

                  <div className="relative">
                    <UserRound
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                    />

                    <select
                      id="department-team-leader"
                      name="team_leader_id"
                      value={form.team_leader_id}
                      onChange={handleChange}
                      className={`${selectClass} pl-10`}
                    >
                      <option value="">No Team Leader Assigned</option>

                      {teamLeaders.map((user) => (
                        <option
                          key={getUserId(user)}
                          value={getUserId(user)}
                          disabled={
                            getUserId(user) === form.manager_id
                          }
                        >
                          {getUserLabel(user)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {errors.team_leader_id && (
                    <p className="mt-1 text-xs text-[var(--tf-danger)]">
                      {errors.team_leader_id}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    Select an active Team Leader.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse justify-end gap-2 border-t border-[var(--tf-border)] p-5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onCancel}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              disabled={saving}
            >
              <Save size={16} />
              {isEditing ? "Save Changes" : "Create Department"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
