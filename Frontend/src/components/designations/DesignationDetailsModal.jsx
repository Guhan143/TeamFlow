
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Building2,
  CalendarDays,
  BriefcaseBusiness,
  FileText,
  CheckCircle2,
  Layers3,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

// Format date
const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Normalize skills into a consistent shape
const normalizeSkills = (skills) => {
  if (!Array.isArray(skills)) return [];

  return skills
    .filter(Boolean)
    .map((skill, index) => {
      if (typeof skill === "string") {
        return {
          key: `${skill}-${index}`,
          name: skill,
          category: null,
        };
      }

      return {
        key: `${skill.id ?? skill.name ?? "skill"}-${index}`,
        name: skill.name || "Unnamed Skill",
        category: skill.category || null,
      };
    });
};

// Reusable information item
const DetailItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 min-w-0">
    <div
      className="flex items-center justify-center w-10 h-10 rounded-lg shrink-0"
      style={{
        background: "var(--tf-surface)",
        color: "var(--tf-primary)",
      }}
    >
      <Icon size={18} aria-hidden="true" />
    </div>

    <div className="min-w-0 pt-0.5">
      <p
        className="text-xs font-medium mb-1"
        style={{ color: "var(--tf-text-muted)" }}
      >
        {label}
      </p>

      <p
        className="text-sm font-medium break-words"
        style={{ color: "var(--tf-text)" }}
      >
        {value || "—"}
      </p>
    </div>
  </div>
);

// Selected skills
const SelectedSkills = ({ skills }) => {
  const selectedSkills = normalizeSkills(skills);

  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <h3
            className="text-sm font-semibold"
            style={{ color: "var(--tf-text)" }}
          >
            Required Skills
          </h3>

          <p
            className="text-xs mt-1"
            style={{ color: "var(--tf-text-muted)" }}
          >
            Skills associated with this designation
          </p>
        </div>

        <span
          className="text-xs font-medium px-2.5 py-1 rounded-md"
          style={{
            background: "var(--tf-surface)",
            color: "var(--tf-text-secondary)",
          }}
        >
          {selectedSkills.length}{" "}
          {selectedSkills.length === 1 ? "Skill" : "Skills"}
        </span>
      </div>

      {selectedSkills.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {selectedSkills.map(({ key, name, category }) => (
            <div
              key={key}
              className="flex items-start gap-3 p-3 rounded-lg border"
              style={{
                background: "var(--tf-surface)",
                borderColor: "var(--tf-border)",
              }}
            >
              <div
                className="flex items-center justify-center w-8 h-8 rounded-md shrink-0"
                style={{
                  background: "var(--tf-card)",
                  color: "var(--tf-success)",
                }}
              >
                <CheckCircle2 size={16} aria-hidden="true" />
              </div>

              <div className="min-w-0 pt-0.5">
                <p
                  className="text-sm font-medium break-words"
                  style={{ color: "var(--tf-text)" }}
                >
                  {name}
                </p>

                {category && (
                  <p
                    className="text-xs mt-1"
                    style={{ color: "var(--tf-text-muted)" }}
                  >
                    {category}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="flex items-center gap-3 rounded-lg border border-dashed p-4"
          style={{ borderColor: "var(--tf-border)" }}
        >
          <Layers3
            size={19}
            style={{ color: "var(--tf-text-muted)" }}
          />

          <p
            className="text-sm"
            style={{ color: "var(--tf-text-muted)" }}
          >
            No skills assigned to this designation.
          </p>
        </div>
      )}
    </section>
  );
};

const DesignationDetailsModal = ({
  isOpen,
  onClose,
  designation,
}) => {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen || !designation) return null;

  const selectedSkills =
    designation.skill_details || designation.skills || [];

  const isActive = Boolean(designation.is_active);

  const departmentName =
    designation.department_name ||
    designation.department?.name;

  return createPortal(
    <div
      className="tf-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="tf-modal-panel tf-anim-pop w-full max-w-2xl mx-4 outline-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="designation-details-title"
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 px-6 py-5 border-b"
          style={{ borderColor: "var(--tf-border)" }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex items-center justify-center w-11 h-11 rounded-xl shrink-0"
              style={{
                background: "var(--tf-surface)",
                color: "var(--tf-primary)",
              }}
            >
              <BriefcaseBusiness size={21} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2
                id="designation-details-title"
                className="text-lg font-semibold break-words"
                style={{ color: "var(--tf-text)" }}
              >
                {designation.name}
              </h2>

              <p
                className="text-sm mt-1"
                style={{ color: "var(--tf-text-muted)" }}
              >
                Designation information and required skills
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg transition-colors hover:bg-[var(--tf-surface)] shrink-0"
            style={{ color: "var(--tf-text-muted)" }}
            aria-label="Close modal"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-6 max-h-[65vh] overflow-y-auto">
          {/* Status */}
          <div
            className="flex items-center justify-between gap-3 p-3 rounded-lg"
            style={{ background: "var(--tf-surface)" }}
          >
            <div>
              <p
                className="text-sm font-medium"
                style={{ color: "var(--tf-text)" }}
              >
                Designation Status
              </p>

              <p
                className="text-xs mt-1"
                style={{ color: "var(--tf-text-muted)" }}
              >
                Current availability
              </p>
            </div>

            <Badge variant={isActive ? "success" : "neutral"}>
              {isActive ? "Active" : "Inactive"}
            </Badge>
          </div>

          {/* Basic Information */}
          <section>
            <h3
              className="text-sm font-semibold mb-4"
              style={{ color: "var(--tf-text)" }}
            >
              Basic Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <DetailItem
                icon={BriefcaseBusiness}
                label="Designation"
                value={designation.name}
              />

              <DetailItem
                icon={Building2}
                label="Department"
                value={departmentName}
              />

              <DetailItem
                icon={CalendarDays}
                label="Created On"
                value={formatDate(designation.created_at)}
              />

              {designation.updated_at && (
                <DetailItem
                  icon={CalendarDays}
                  label="Last Updated"
                  value={formatDate(designation.updated_at)}
                />
              )}
            </div>
          </section>

          {/* Description */}
          <section>
            <h3
              className="text-sm font-semibold mb-3"
              style={{ color: "var(--tf-text)" }}
            >
              Description
            </h3>

            <div
              className="flex items-start gap-3 rounded-lg border p-4"
              style={{
                background: "var(--tf-surface)",
                borderColor: "var(--tf-border)",
              }}
            >
              <FileText
                size={18}
                aria-hidden="true"
                className="shrink-0 mt-0.5"
                style={{ color: "var(--tf-text-muted)" }}
              />

              <p
                className="text-sm leading-6 whitespace-pre-wrap"
                style={{ color: "var(--tf-text-secondary)" }}
              >
                {designation.description ||
                  "No description provided."}
              </p>
            </div>
          </section>

          {/* Required Skills */}
          <SelectedSkills skills={selectedSkills} />
        </div>

        {/* Footer */}
        <div
          className="flex justify-end px-6 py-4 border-t"
          style={{ borderColor: "var(--tf-border)" }}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DesignationDetailsModal;
