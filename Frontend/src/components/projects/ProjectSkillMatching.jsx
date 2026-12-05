
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Users,
  Target,
  UserCheck,
  UserX,
} from "lucide-react";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import ProgressBar from "../ui/ProgressBar";
import EmptyState from "../ui/EmptyState";
import SectionHeader from "../ui/SectionHeader";
import LoadingState from "../ui/LoadingState";

const getSkillName = (skill) => {
  if (typeof skill === "string") return skill;

  return (
    skill?.skill_name ||
    skill?.name ||
    skill?.title ||
    "Unknown skill"
  );
};

const getMemberName = (member) =>
  member?.name || member?.full_name || member?.email || "Unknown member";

const getMemberDesignation = (member) =>
  member?.designation || "No designation";

const ProjectSkillMatching = ({ data, loading = false }) => {
  if (loading) {
    return (
      <Card>
        <LoadingState message="Analyzing team skills..." />
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <EmptyState
          icon={Target}
          title="No Skill Analysis"
          description="Analyze project skills to see team matching results."
        />
      </Card>
    );
  }

  const requiredSkills = data.required_skills || [];
  const missingSkills = data.missing_skills || [];
  const memberMatches = data.member_matches || [];

  const coveragePercentage = Math.min(
    100,
    Math.max(0, Number(data.coverage_percentage) || 0),
  );

  const availableSkills = requiredSkills.filter(
    (skill) => skill.is_available,
  );

  const unavailableSkills = requiredSkills.filter(
    (skill) => !skill.is_available,
  );

  return (
    <div className="space-y-5">
      {/* Overall Skill Coverage */}
      <Card>
        <SectionHeader
          title="Overall Skill Coverage"
          description="Required project skills available across assigned teams."
          icon={Sparkles}
          action={
            <div className="text-right">
              <p className="text-3xl font-bold text-[var(--tf-primary)]">
                {coveragePercentage}%
              </p>
              <p className="text-xs text-[var(--tf-muted)]">
                Skill coverage
              </p>
            </div>
          }
        />

        <div className="mt-5">
          <ProgressBar value={coveragePercentage} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Total Teams",
              value: data.total_teams ?? 0,
            },
            {
              label: "Total Members",
              value: data.total_members ?? 0,
            },
            {
              label: "Available Skills",
              value: data.available_skill_count ?? availableSkills.length,
              color: "text-[var(--tf-success)]",
            },
            {
              label: "Missing Skills",
              value: data.missing_skill_count ?? missingSkills.length,
              color: "text-[var(--tf-danger)]",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[var(--tf-surface-secondary)] p-3"
            >
              <p className="text-xs text-[var(--tf-muted)]">
                {item.label}
              </p>
              <p
                className={`mt-1 text-xl font-semibold ${
                  item.color || "text-[var(--tf-text)]"
                }`}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Available and Missing Skills */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <SectionHeader
            title="Available Skills"
            description="Skills covered by assigned team members."
            icon={CheckCircle2}
            action={
              <Badge variant="success">
                {availableSkills.length}
              </Badge>
            }
          />

          <div className="mt-4 space-y-3">
            {availableSkills.length > 0 ? (
              availableSkills.map((skill, index) => (
                <div
                  key={skill.skill_id || index}
                  className="rounded-xl border border-[var(--tf-border)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-[var(--tf-text)]">
                      {getSkillName(skill)}
                    </p>
                    <Badge variant="success">Available</Badge>
                  </div>

                  {skill.category && (
                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      {skill.category}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-2 text-xs text-[var(--tf-muted)]">
                    <Users size={14} />
                    {skill.matching_member_count ?? 0} matching members
                  </div>

                  {skill.matching_members?.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-[var(--tf-border)] pt-3">
                      {skill.matching_members.map((member, memberIndex) => (
                        <div
                          key={member.id || member._id || memberIndex}
                          className="flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <span className="text-[var(--tf-text)]">
                            {getMemberName(member)}
                          </span>
                          <span className="text-xs text-[var(--tf-muted)]">
                            {getMemberDesignation(member)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="No Available Skills"
                description="No required skills are currently covered."
              />
            )}
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Missing Skills"
            description="Skills that need additional coverage."
            icon={AlertCircle}
            action={
              <Badge variant="danger">
                {missingSkills.length}
              </Badge>
            }
          />

          <div className="mt-4 space-y-3">
            {missingSkills.length > 0 ? (
              missingSkills.map((skill, index) => (
                <div
                  key={skill.skill_id || index}
                  className="rounded-xl border border-[var(--tf-border)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-[var(--tf-text)]">
                      {getSkillName(skill)}
                    </p>
                    <Badge variant="danger">Not Available</Badge>
                  </div>

                  {skill.category && (
                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      {skill.category}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="All Skills Available"
                description="Your assigned teams cover all required skills."
              />
            )}
          </div>
        </Card>
      </div>

      {/* Member Skill Matching */}
      <Card>
        <SectionHeader
          title="Member Skill Matching"
          description="Individual member skills compared with project requirements."
          icon={Users}
          action={
            <Badge variant="info">
              {memberMatches.length} Members
            </Badge>
          }
        />

        <div className="mt-4 space-y-4">
          {memberMatches.length > 0 ? (
            memberMatches.map((member, index) => {
              const percentage = Math.min(
                100,
                Math.max(0, Number(member.match_percentage) || 0),
              );

              const matchedSkills = member.matched_skills || [];
              const memberMissingSkills = member.missing_skills || [];

              return (
                <div
                  key={member.id || member._id || index}
                  className="rounded-xl border border-[var(--tf-border)] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h4 className="font-medium text-[var(--tf-text)]">
                        {getMemberName(member)}
                      </h4>
                      <p className="mt-1 text-xs text-[var(--tf-muted)]">
                        {getMemberDesignation(member)}
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-lg font-semibold text-[var(--tf-primary)]">
                        {percentage}%
                      </p>
                      <p className="text-xs text-[var(--tf-muted)]">
                        {member.matched_count ?? matchedSkills.length} of{" "}
                        {member.required_count ?? requiredSkills.length} skills
                      </p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <ProgressBar value={percentage} />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <UserCheck
                          size={15}
                          className="text-[var(--tf-success)]"
                        />
                        <p className="text-xs font-medium text-[var(--tf-text)]">
                          Matched Skills
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {matchedSkills.length > 0 ? (
                          matchedSkills.map((skill, skillIndex) => (
                            <Badge
                              key={skill.id || skill.skill_id || skillIndex}
                              variant="success"
                            >
                              {getSkillName(skill)}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-[var(--tf-muted)]">
                            No matched skills
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <UserX
                          size={15}
                          className="text-[var(--tf-danger)]"
                        />
                        <p className="text-xs font-medium text-[var(--tf-text)]">
                          Skills to Improve
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {memberMissingSkills.length > 0 ? (
                          memberMissingSkills.map((skill, skillIndex) => (
                            <Badge
                              key={skill.id || skill.skill_id || skillIndex}
                              variant="danger"
                            >
                              {getSkillName(skill)}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-[var(--tf-muted)]">
                            No missing skills
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState
              icon={Users}
              title="No Member Matches"
              description="No member matching information is available."
            />
          )}
        </div>
      </Card>
    </div>
  );
};

export default ProjectSkillMatching;
