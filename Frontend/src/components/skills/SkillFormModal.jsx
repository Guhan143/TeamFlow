
import { useEffect, useState } from "react";
import { X, Code2, Save } from "lucide-react";

import Input from "../ui/Input";
import Button from "../ui/Button";
import Badge from "../ui/Badge";

const initialForm = {
  name: "",
  category: "",
  description: "",
  is_active: true,
};

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return detail || error?.message || "Something went wrong.";
}

export default function SkillFormModal({
  open,
  skill,
  saving = false,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(skill);

  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;

    setForm(
      skill
        ? {
            name: skill.name || "",
            category: skill.category || "",
            description: skill.description || "",
            is_active: skill.is_active ?? true,
          }
        : initialForm,
    );

    setFormError("");
  }, [open, skill]);

  if (!open) return null;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const name = form.name.trim();
    const category = form.category.trim();
    const description = form.description.trim();

    if (name.length < 2) {
      setFormError("Skill name must contain at least 2 characters.");
      return;
    }

    if (category.length < 2) {
      setFormError("Category must contain at least 2 characters.");
      return;
    }

    const payload = { name, category, description };

    if (isEditing) {
      payload.is_active = form.is_active;
    }

    try {
      await onSubmit(payload);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <div
      className="tf-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="tf-modal-panel tf-anim-pop max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="skill-form-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-surface)] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
              <Code2 size={21} />
            </div>

            <div>
              <h2
                id="skill-form-title"
                className="text-base font-bold text-[var(--tf-text)]"
              >
                {isEditing ? "Edit Skill" : "Add New Skill"}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
                {isEditing
                  ? "Update the skill information"
                  : "Add a skill to your organization"}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 px-0"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            <X size={18} />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {formError && (
            <div className="tf-anim-up rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-3 text-sm text-[var(--tf-danger)]">
              {formError}
            </div>
          )}

          <Input
            id="skill-name"
            label="Skill Name"
            placeholder="e.g. React.js"
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            maxLength={100}
            required
          />

          <Input
            id="skill-category"
            label="Category"
            placeholder="e.g. Frontend Development"
            value={form.category}
            onChange={(event) => updateField("category", event.target.value)}
            maxLength={100}
            required
          />

          <div className="space-y-1.5">
            <label
              htmlFor="skill-description"
              className="block text-sm font-semibold text-[var(--tf-text)]"
            >
              Description
            </label>

            <textarea
              id="skill-description"
              rows={4}
              maxLength={500}
              placeholder="Describe this skill..."
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              className="w-full resize-y rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10"
            />

            <p className="text-right text-xs text-[var(--tf-muted)]">
              {form.description.length}/500
            </p>
          </div>

          {isEditing && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--tf-border)] p-4">
              <div>
                <p className="text-sm font-semibold text-[var(--tf-text)]">
                  Skill availability
                </p>
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Inactive skills cannot be newly assigned.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.is_active}
                onClick={() => updateField("is_active", !form.is_active)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  form.is_active
                    ? "bg-[var(--tf-success)]"
                    : "bg-[var(--tf-muted)]/40"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    form.is_active ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          )}

          {isEditing && (
            <div>
              <Badge variant={form.is_active ? "success" : "neutral"}>
                {form.is_active ? "Active skill" : "Inactive skill"}
              </Badge>
            </div>
          )}

          <div className="flex flex-col-reverse justify-end gap-2 border-t border-[var(--tf-border)] pt-5 sm:flex-row">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button type="submit" loading={saving}>
              <Save size={16} />
              {isEditing ? "Save Changes" : "Create Skill"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
