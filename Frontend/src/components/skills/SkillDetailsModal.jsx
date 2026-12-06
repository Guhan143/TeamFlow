
import { useEffect, useState } from "react";
import {
  X,
  Users,
  CalendarDays,
  Clock3,
  Code2,
  Mail,
  ChevronLeft,
  ChevronRight,
  Loader2,
  UserRound,
} from "lucide-react";

import { getSkillMembers } from "../../services/skillService";
import SkillStatusBadge from "./SkillStatusBadge";

const MEMBER_PAGE_SIZE = 8;

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export default function SkillDetailsModal({ skill, onClose }) {
  const [members, setMembers] = useState([]);
  const [totalMembers, setTotalMembers] = useState(0);
  const [memberPage, setMemberPage] = useState(1);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [memberError, setMemberError] = useState("");

  const totalPages = Math.max(
    1,
    Math.ceil(totalMembers / MEMBER_PAGE_SIZE)
  );

  useEffect(() => {
    if (!skill?.id) return;

    let cancelled = false;

    const loadMembers = async () => {
      setLoadingMembers(true);
      setMemberError("");

      try {
        const result = await getSkillMembers(skill.id, {
          skip: (memberPage - 1) * MEMBER_PAGE_SIZE,
          limit: MEMBER_PAGE_SIZE,
        });

        if (!cancelled) {
          setMembers(result.items || []);
          setTotalMembers(result.total ?? 0);
        }
      } catch (error) {
        if (!cancelled) {
          setMemberError(
            error?.response?.data?.detail ||
              "Unable to load assigned members."
          );
        }
      } finally {
        if (!cancelled) setLoadingMembers(false);
      }
    };

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [skill?.id, memberPage]);

  useEffect(() => {
    if (!skill) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [skill, onClose]);

  if (!skill) return null;

  const firstMember = totalMembers
    ? (memberPage - 1) * MEMBER_PAGE_SIZE + 1
    : 0;

  const lastMember = Math.min(
    memberPage * MEMBER_PAGE_SIZE,
    totalMembers
  );

  return (
    <div
      className="tf-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="tf-modal-panel tf-anim-pop max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--tf-border)] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <Code2 size={23} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[var(--tf-text)]">
                Skill details
              </h2>
              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                Information and assigned members
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
            aria-label="Close details"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Skill summary */}
          <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[var(--tf-primary)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--tf-primary)]">
                    {skill.category}
                  </span>
                  <SkillStatusBadge active={skill.is_active} />
                </div>

                <h3 className="text-2xl font-bold text-[var(--tf-text)]">
                  {skill.name}
                </h3>

                <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--tf-muted)]">
                  {skill.description || "No description has been added for this skill."}
                </p>
              </div>

              <div className="flex min-w-[120px] items-center gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-3">
                <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-500">
                  <Users size={20} />
                </div>
                <div>
                  <p className="text-xl font-bold text-[var(--tf-text)]">
                    {skill.member_count ?? totalMembers}
                  </p>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Assigned members
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] p-4">
              <div className="rounded-lg bg-sky-500/10 p-2 text-sky-500">
                <CalendarDays size={18} />
              </div>
              <div>
                <p className="text-xs text-[var(--tf-muted)]">Created on</p>
                <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                  {formatDate(skill.created_at)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] p-4">
              <div className="rounded-lg bg-violet-500/10 p-2 text-violet-500">
                <Clock3 size={18} />
              </div>
              <div>
                <p className="text-xs text-[var(--tf-muted)]">Last updated</p>
                <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                  {formatDate(skill.updated_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Assigned members */}
          <section className="overflow-hidden rounded-2xl border border-[var(--tf-border)]">
            <div className="flex flex-col justify-between gap-2 border-b border-[var(--tf-border)] px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-bold text-[var(--tf-text)]">
                  Assigned members
                </h3>
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Members who currently have this skill assigned.
                </p>
              </div>

              <span className="rounded-full bg-[var(--tf-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--tf-primary)]">
                {totalMembers} members
              </span>
            </div>

            {memberError && (
              <div className="p-5 text-sm text-red-500">
                {memberError}
              </div>
            )}

            {loadingMembers ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-[var(--tf-muted)]">
                <Loader2 size={18} className="animate-spin" />
                Loading assigned members...
              </div>
            ) : !memberError && members.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 text-center">
                <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3 text-[var(--tf-muted)]">
                  <UserRound size={24} />
                </div>
                <p className="mt-3 text-sm font-semibold text-[var(--tf-text)]">
                  No members assigned
                </p>
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  This skill has not been assigned to any members yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--tf-border)]">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[var(--tf-surface-secondary)]/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-xs font-bold text-[var(--tf-primary)]">
                        {getInitials(member.name)}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                          {member.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--tf-muted)]">
                          <Mail size={12} />
                          {member.email || "No email"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="rounded-lg bg-[var(--tf-surface-secondary)] px-2 py-1 text-xs font-medium capitalize text-[var(--tf-text)]">
                        {(member.role || "member").replaceAll("_", " ")}
                      </span>

                      <span
                        className={`text-[11px] ${
                          member.is_active
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-[var(--tf-muted)]"
                        }`}
                      >
                        {member.is_active ? "Active account" : "Inactive account"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingMembers && totalMembers > MEMBER_PAGE_SIZE && (
              <div className="flex flex-col gap-3 border-t border-[var(--tf-border)] px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--tf-muted)]">
                  Showing {firstMember}–{lastMember} of {totalMembers}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberPage((current) => Math.max(1, current - 1))}
                    disabled={memberPage === 1}
                    className="rounded-lg border border-[var(--tf-border)] p-2 text-[var(--tf-text)] disabled:opacity-40"
                    aria-label="Previous members"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <span className="text-xs text-[var(--tf-muted)]">
                    {memberPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => setMemberPage((current) => Math.min(totalPages, current + 1))}
                    disabled={memberPage === totalPages}
                    className="rounded-lg border border-[var(--tf-border)] p-2 text-[var(--tf-text)] disabled:opacity-40"
                    aria-label="Next members"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="flex justify-end border-t border-[var(--tf-border)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--tf-border)] px-5 py-2.5 text-sm font-semibold text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
