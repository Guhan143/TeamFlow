
import { useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  UsersRound,
  X,
  UserRound,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export default function ManagerTeamDetails({
  team,
  onClose,
  onSave,
  saving = false,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    setName(team?.name || "");
    setDescription(team?.description || "");
    setIsEditing(false);
  }, [team]);

  if (!team) return null;

  const members = team.members || [];

  const memberCount =
    members.length || team.member_ids?.length || 0;

  const handleSave = async () => {
    const trimmedName = name.trim();

    if (trimmedName.length < 2) return;

    const success = await onSave(team.id, {
      name: trimmedName,
      description: description.trim() || null,
    });

    if (success) {
      setIsEditing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 backdrop-blur-sm">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close team details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      {/* Details Drawer */}
      <div className="tf-anim-fade relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-[var(--tf-border)] bg-[var(--tf-bg)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
              Team Management
            </p>

            <h2 className="mt-1 text-lg font-bold text-[var(--tf-text)]">
              {team.name}
            </h2>
          </div>

          <Button variant="ghost" onClick={onClose}>
            <X size={19} />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Team Overview */}
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
                  <UsersRound size={22} />
                </div>

                <div>
                  <h3 className="font-bold text-[var(--tf-text)]">
                    {team.name}
                  </h3>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    Team ID: {team.id}
                  </p>
                </div>
              </div>

              <Badge variant={team.is_active ? "success" : "neutral"}>
                {team.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </Card>

          {/* Team Information */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-[var(--tf-text)]">
                Team Information
              </h3>

              {!isEditing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                >
                  Edit Details
                </Button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-4">
                <Input
                  label="Team Name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter team name"
                />

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
                    Description
                  </label>

                  <textarea
                    value={description}
                    onChange={(event) =>
                      setDescription(event.target.value)
                    }
                    rows={4}
                    maxLength={500}
                    placeholder="Enter team description"
                    className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)]"
                  />

                  <p className="mt-1 text-right text-xs text-[var(--tf-muted)]">
                    {description.length}/500
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setName(team.name || "");
                      setDescription(team.description || "");
                      setIsEditing(false);
                    }}
                  >
                    Cancel
                  </Button>

                  <Button
                    loading={saving}
                    disabled={saving || name.trim().length < 2}
                    onClick={handleSave}
                  >
                    Save Changes
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm leading-6 text-[var(--tf-muted)]">
                {team.description || "No description provided."}
              </p>
            )}
          </Card>

          {/* Team Structure */}
          <Card>
            <h3 className="mb-4 font-bold text-[var(--tf-text)]">
              Team Structure
            </h3>

            <div className="space-y-4">
              {/* Department */}
              <div className="flex items-start gap-3">
                <Building2
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Department
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {team.department_name || "Not available"}
                  </p>
                </div>
              </div>

              {/* Team Leader */}
              <div className="flex items-start gap-3">
                <UserRound
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Team Leader
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {team.team_leader_name || "Not assigned"}
                  </p>
                </div>
              </div>

              {/* Members Count */}
              <div className="flex items-start gap-3">
                <UsersRound
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Members
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {memberCount} members
                  </p>
                </div>
              </div>

              {/* Created Date */}
              <div className="flex items-start gap-3">
                <CalendarDays
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Created On
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {formatDate(team.created_at)}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Team Members */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-[var(--tf-text)]">
                Team Members
              </h3>

              <Badge variant="info">
                {memberCount} Members
              </Badge>
            </div>

            {members.length > 0 ? (
              <div className="space-y-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-3"
                  >
                    {/* Avatar */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 font-semibold text-[var(--tf-primary)]">
                      {member.name?.charAt(0)?.toUpperCase() || "M"}
                    </div>

                    {/* Member Details */}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                        {member.name || "Unknown Member"}
                      </p>

                      <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
                        Team Member
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--tf-muted)]">
                No members have been assigned to this team yet.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
