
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
import KpiCard from "../ui/KpiCard";
import EmptyState from "../ui/EmptyState";
import SectionHeader from "../ui/SectionHeader";

export default function TeamDetails({
  team,
  onBack,
  onEdit,
  onManageMembers,
}) {
  if (!team) return null;

  const manager = team.manager || {};
  const leader = team.team_leader || {};
  const members = team.members || [];
  const projects = team.projects || [];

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

  const getPersonName = (person) =>
    person?.full_name ||
    person?.name ||
    person?.username ||
    "Not assigned";

  const PersonCard = ({ person, role, icon: Icon }) => (
    <div className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] p-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
        <Icon size={20} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {getPersonName(person)}
        </p>

        <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
          {role}
        </p>

        {person?.email && (
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-[var(--tf-muted)]">
            <Mail size={12} />
            {person.email}
          </p>
        )}
      </div>
    </div>
  );

  const summaryCards = [
    {
      title: "Team Members",
      value: members.length || team.member_ids?.length || 0,
      icon: UsersRound,
      iconColor: "primary",
    },
    {
      title: "Assigned Projects",
      value: projects.length,
      icon: FolderKanban,
      iconColor: "primary",
    },
    {
      title: "Team Leader",
      value: leader.id || leader._id || team.team_leader_id ? 1 : 0,
      icon: UserCheck,
      iconColor: "success",
    },
    {
      title: "Team Status",
      value: team.is_active ? "Active" : "Inactive",
      icon: ShieldCheck,
      iconColor: team.is_active ? "success" : "warning",
    },
  ];

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="space-y-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="w-fit"
        >
          <ArrowLeft size={16} />
          Back to Teams
        </Button>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <UsersRound size={24} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">
                  {team.name}
                </h1>

                <Badge variant={team.is_active ? "success" : "warning"}>
                  {team.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                {team.description || "No team description available."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((item) => (
          <KpiCard
            key={item.title}
            title={item.title}
            value={item.value}
            icon={item.icon}
            iconColor={item.iconColor}
          />
        ))}
      </div>

      {/* TEAM INFORMATION */}

      <Card padding="md">
        <SectionHeader
          title="Team Information"
          description="Basic information and team timeline."
          icon={UsersRound}
        />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-[var(--tf-muted)]">
              Team Name
            </p>
            <p className="mt-1 text-sm font-medium">
              {team.name || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--tf-muted)]">
              Team ID
            </p>
            <p className="mt-1 break-all text-sm font-medium">
              {team.id || team._id || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--tf-muted)]">
              Created Date
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
              <CalendarDays size={15} className="text-[var(--tf-muted)]" />
              {formatDate(team.created_at)}
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--tf-muted)]">
              Last Updated
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
              <CalendarDays size={15} className="text-[var(--tf-muted)]" />
              {formatDate(team.updated_at)}
            </p>
          </div>
        </div>
      </Card>

      {/* TEAM LEADERSHIP */}

      <Card padding="md">
        <SectionHeader
          title="Team Leadership"
          description="People responsible for managing and leading this team."
          icon={ShieldCheck}
        />

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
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
      </Card>

      {/* TEAM MEMBERS */}

      <Card padding="md">
        <SectionHeader
          title="Team Members"
          description={`${members.length} assigned team members`}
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
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {members.map((member) => (
              <PersonCard
                key={member.id || member._id}
                person={member}
                role={member.designation || "Team Member"}
                icon={UserRound}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5">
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
      </Card>

      {/* ASSIGNED PROJECTS */}

      <Card padding="md">
        <SectionHeader
          title="Assigned Projects"
          description="Projects associated with this team."
          icon={FolderKanban}
        />

        {projects.length > 0 ? (
          <div className="mt-5 space-y-3">
            {projects.map((project) => (
              <div
                key={project.id || project._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--tf-border)] p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
                    <FolderKanban size={18} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {project.name || "Untitled Project"}
                    </p>

                    <p className="mt-1 text-xs capitalize text-[var(--tf-muted)]">
                      {(project.status || "Status unavailable").replaceAll("_", " ")}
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
          <div className="mt-5">
            <EmptyState
              icon={FolderKanban}
              title="No projects assigned"
              description="Projects associated with this team will appear here."
            />
          </div>
        )}
      </Card>
    </div>
  );
}
