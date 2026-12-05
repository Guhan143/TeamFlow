
import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { getErrorMessage } from "../../utils/getErrorMessage";
import Button from "../../components/ui/Button";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "member",
};

const inputClass =
  "w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)]";

const labelClass =
  "mb-1.5 block text-sm font-medium text-[var(--tf-text)]";

export default function UserFormModal({
  open,
  user,
  onClose,
  onSubmit,
  saving,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const isEditing = Boolean(user);

  useEffect(() => {
    if (open) {
      setForm(
        user
          ? {
              name: user.name || "",
              email: user.email || "",
              phone: user.phone || "",
              password: "",
              role: user.role || "member",
            }
          : { ...initialForm }
      );

      setError("");
    }
  }, [open, user]);

  if (!open) return null;

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !isEditing &&
      !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)
    ) {
      setError(
        "Password must include an uppercase letter, a lowercase letter and a number."
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      role: form.role,
    };

    if (!isEditing) {
      payload.password = form.password;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save user. Please try again."));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <h2 className="text-lg font-semibold text-[var(--tf-text)]">
              {isEditing ? "Edit User" : "Add New User"}
            </h2>
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Enter the user's account information.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              minLength={2}
              maxLength={100}
              className={inputClass}
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label className={labelClass}>Email Address *</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label className={labelClass}>Phone Number</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              minLength={10}
              maxLength={15}
              className={inputClass}
              placeholder="Enter phone number"
            />
          </div>

          {!isEditing && (
            <div>
              <label className={labelClass}>Password *</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={8}
                maxLength={128}
                className={inputClass}
                placeholder="Minimum 8 characters"
              />
              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Include uppercase, lowercase and a number.
              </p>
            </div>
          )}

          <div>
            <label className={labelClass}>System Role *</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="member">Member</option>
              <option value="team_leader">Team Leader</option>
              <option value="team_manager">Team Manager</option>
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/10 p-3 text-sm text-[var(--tf-danger)]"
            >
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] pt-4">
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
              variant="primary"
              loading={saving}
              disabled={saving}
            >
              {isEditing ? "Save Changes" : "Create User"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
