
import {
  ArrowLeft,
  UsersRound,
  UserRound,
  BriefcaseBusiness,
  CalendarDays,
  ShieldCheck,
  UserCheck,
  FolderKanban,
  Mail,
} from "lucide-react";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import SectionHeader from "../ui/SectionHeader";

/* ------------------------------------------------------------------ */
/* SUMMARY CARD                                                        */
/* ------------------------------------------------------------------ */

const ICON_TONES = {
  primary:
    "bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]",
  success:
    "bg-[var(--tf-success)]/10 text-[var(--tf-success)]",
  warning:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

function StatCard({
  title,
  value,
  icon: Icon,
  tone = "primary",
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-[var(--tf-muted)]">
            {title}
          </p>

          <p className="mt-3 truncate text-3xl font-bold tracking-tight">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              ICON_TONES[tone] || ICON_TONES.primary
            }`}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* SECTION WRAPPER                                                     */
/* ------------------------------------------------------------------ */

function Section({ children }) {
  return (
    <Card padding="p-5 sm:p-6">
      {children}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* INFORMATION FIELD                                                   */
/* ------------------------------------------------------------------ */

function InfoField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[var(--tf-muted)]">
        {label}
      </p>

      <div className="mt-1.5 text-sm font-medium text-[var(--tf-text)]">
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PERSON CARD                                                         */
/* ------------------------------------------------------------------ */

function PersonCard({
  person,
  role,
  icon: Icon,
}) {
  const name =
    person?.full_name ||
    person?.name ||
    person?.username ||
    "Not assigned";

  return (
    <div className="flex h-full items-center gap-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4 transition-colors hover:bg-[var(--tf-surface-secondary)]/50">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
        <Icon size={20} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
          {name}
        </p>

        <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
          {role}
        </p>

        {person?.email && (
          <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-[var(--tf-muted)]">
            <Mail size={12} className="shrink-0" />
            <span className="truncate">
              {person.email}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MAIN COMPONENT                                                      */
/* ------------------------------------------------------------------ */

export default function TeamDetails({
  team,
  onBack,
  onEdit,
  onManageMembers,
}) {
  if (!team) return null;

  const manager = team.manager || {};
  const leader = team.team_leader || {};

  const members = Array.isArray(team.members)
    ? team.members
    : [];

  const projects = Array.isArray(team.projects)
    ? team.projects
    : [];

  const memberCount =
    members.length ||
    team.member_ids?.length ||
    0;

  const hasLeader = Boolean(
    leader.id ||
    leader._id ||
    team.team_leader_id
  );

  const isActive =
    typeof team.is_active === "boolean"
      ? team.is_active
      : null;

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  /* TEAM SUMMARY */

  const summaryCards = [
    {
      title: "Team Members",
      value: memberCount,
      icon: UsersRound,
      tone: "primary",
    },
    {
      title: "Assigned Projects",
      value: projects.length,
      icon: FolderKanban,
      tone: "primary",
    },
    {
      title: "Team Leader",
      value: hasLeader ? 1 : 0,
      icon: UserCheck,
      tone: "success",
    },
    {
      title: "Team Status",
      value:
        isActive === null
          ? "Unknown"
          : isActive
            ? "Active"
            : "Inactive",
      icon: ShieldCheck,
      tone:
        isActive === null
          ? "primary"
          : isActive
            ? "success"
            : "warning",
    },
  ];

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="w-fit"
        >
          <ArrowLeft size={16} />
          Back to Teams
        </Button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <UsersRound size={26} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="truncate text-2xl font-bold tracking-tight text-[var(--tf-text)]">
                  {team.name || "Untitled Team"}
                </h1>

                <Badge
                  variant={
                    isActive === null
                      ? "neutral"
                      : isActive
                        ? "success"
                        : "warning"
                  }
                >
                  {isActive === null
                    ? "Unknown"
                    : isActive
                      ? "Active"
                      : "Inactive"}
                </Badge>
              </div>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                {team.description ||
                  "No team description available."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Button
              variant="outline"
              onClick={onManageMembers}
            >
              <UsersRound size={16} />
              Manage Members
            </Button>

            <Button
              variant="primary"
              onClick={onEdit}
            >
              <ShieldCheck size={16} />
              Edit Team
            </Button>
          </div>
        </div>
      </div>

      {/* TEAM SUMMARY */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            icon={item.icon}
            tone={item.tone}
          />
        ))}
      </div>

      {/* TEAM INFORMATION */}

      <Section>
        <SectionHeader
          title="Team Information"
          description="Basic information and team timeline."
          icon={UsersRound}
        />

        <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          <InfoField label="Team Name">
            {team.name || "—"}
          </InfoField>

          <InfoField label="Created Date">
            <span className="flex items-center gap-2">
              <CalendarDays
                size={15}
                className="shrink-0 text-[var(--tf-muted)]"
              />
              {formatDate(team.created_at)}
            </span>
          </InfoField>

          <InfoField label="Last Updated">
            <span className="flex items-center gap-2">
              <CalendarDays
                size={15}
                className="shrink-0 text-[var(--tf-muted)]"
              />
              {formatDate(team.updated_at)}
            </span>
          </InfoField>
        </div>
      </Section>

      {/* TEAM LEADERSHIP */}

      <Section>
        <SectionHeader
          title="Team Leadership"
          description="People responsible for managing and leading this team."
          icon={ShieldCheck}
        />

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PersonCard
            person={manager}
            role="Team Manager"
            icon={BriefcaseBusiness}
          />

          <PersonCard
            person={leader}
            role="Team Leader"
            icon={UserCheck}
          />
        </div>
      </Section>

      {/* TEAM MEMBERS */}

      <Section>
        <SectionHeader
          title="Team Members"
          description={`${memberCount} assigned team ${
            memberCount === 1 ? "member" : "members"
          }`}
          icon={UsersRound}
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={onManageMembers}
            >
              Manage Members
            </Button>
          }
        />

        {members.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {members.map((member, index) => (
              <PersonCard
                key={
                  member.id ||
                  member._id ||
                  `member-${index}`
                }
                person={member}
                role={
                  member.designation ||
                  "Team Member"
                }
                icon={UserRound}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              icon={UsersRound}
              title="No members assigned"
              description="Add team members to start collaborating."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onManageMembers}
                >
                  <UsersRound size={15} />
                  Manage Members
                </Button>
              }
            />
          </div>
        )}
      </Section>

      {/* ASSIGNED PROJECTS */}

      <Section>
        <SectionHeader
          title="Assigned Projects"
          description="Projects associated with this team."
          icon={FolderKanban}
        />

        {projects.length > 0 ? (
          <div className="mt-6 space-y-3">
            {projects.map((project, index) => (
              <div
                key={
                  project.id ||
                  project._id ||
                  `project-${index}`
                }
                className="flex items-center justify-between gap-4 rounded-xl border border-[var(--tf-border)] p-4 transition-colors hover:bg-[var(--tf-surface-secondary)]/50"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
                    <FolderKanban size={18} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                      {project.name || "Untitled Project"}
                    </p>

                    <p className="mt-0.5 text-xs capitalize text-[var(--tf-muted)]">
                      {(project.status || "Status unavailable").replaceAll(
                        "_",
                        " "
                      )}
                    </p>
                  </div>
                </div>

                {project.status && (
                  <Badge variant="info">
                    {project.status.replaceAll("_", " ")}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              icon={FolderKanban}
              title="No projects assigned"
              description="Projects associated with this team will appear here."
            />
          </div>
        )}
      </Section>

    </div>
  );
}
