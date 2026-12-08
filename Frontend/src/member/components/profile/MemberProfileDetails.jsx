
import {
  UserRound,
  BriefcaseBusiness,
  Building2,
  ShieldCheck,
  CalendarDays,
  Clock3,
  Mail,
  Phone,
  Camera,
  Pencil,
  Save,
  X,
  Users,
  CheckCircle2,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import Input from "../../../components/ui/Input";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "M";

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not assigned";
  }

  if (typeof value === "object") {
    return value.name || value.title || value.email || "Not assigned";
  }

  return value;
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function SectionTitle({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
        <Icon size={19} />
      </div>

      <div>
        <h2 className="font-semibold text-[var(--tf-text)]">{title}</h2>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          {description}
        </p>
      </div>
    </div>
  );
}

function InfoItem({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[var(--tf-border)] p-4">
      {Icon && (
        <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
          <Icon size={17} />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-[var(--tf-muted)]">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-semibold text-[var(--tf-text)]">
          {displayValue(value)}
        </p>
      </div>
    </div>
  );
}

export default function MemberProfileDetails({
  profile,
  skills,
  editing,
  form,
  saving,
  onEdit,
  onChange,
  onCancel,
  onSave,
}) {
  const department = profile.department || {};
  const team = profile.team || {};

  return (
    <div className="space-y-6">
      {/* Profile overview */}
      <Card>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.name || "Profile"}
                className="h-20 w-20 shrink-0 rounded-2xl border border-[var(--tf-border)] object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[var(--tf-primary)] text-2xl font-bold text-white">
                {getInitials(profile.name)}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-[var(--tf-text)]">
                {profile.name || "Member"}
              </h2>

              <p className="mt-1 truncate text-sm text-[var(--tf-muted)]">
                {profile.email || "Email not available"}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="info">
                  {(profile.role || "member").replaceAll("_", " ")}
                </Badge>

                <Badge variant={profile.is_active ? "success" : "danger"}>
                  {profile.is_active ? "Active Account" : "Inactive Account"}
                </Badge>
              </div>
            </div>
          </div>

          {!editing && (
            <Button onClick={onEdit}>
              <Pencil size={16} className="mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </Card>

      {/* Personal information */}
      <Card>
        <SectionTitle
          icon={UserRound}
          title="Personal Information"
          description="Your basic profile and contact information."
        />

        {editing ? (
          <form onSubmit={onSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Input
                label="Full Name"
                name="name"
                value={form.name}
                onChange={onChange}
                placeholder="Enter your full name"
                required
              />

              <Input
                label="Phone Number"
                name="phone"
                value={form.phone}
                onChange={onChange}
                placeholder="Enter your phone number"
              />

              <div className="md:col-span-2">
                <Input
                  label="Avatar Image URL"
                  name="avatar_url"
                  value={form.avatar_url}
                  onChange={onChange}
                  placeholder="https://example.com/avatar.jpg"
                />

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Enter a publicly accessible image URL. Leave empty to
                  remove your avatar.
                </p>
              </div>
            </div>

            {form.avatar_url && (
              <div className="flex items-center gap-3">
                <img
                  src={form.avatar_url}
                  alt="Avatar preview"
                  className="h-14 w-14 rounded-xl border border-[var(--tf-border)] object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
                <span className="text-xs text-[var(--tf-muted)]">
                  Avatar preview
                </span>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--tf-border)] pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={onCancel}
                disabled={saving}
              >
                <X size={16} className="mr-2" />
                Cancel
              </Button>

              <Button type="submit" loading={saving}>
                <Save size={16} className="mr-2" />
                Save Changes
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <InfoItem
              label="Full Name"
              value={profile.name}
              icon={UserRound}
            />
            <InfoItem
              label="Email Address"
              value={profile.email}
              icon={Mail}
            />
            <InfoItem
              label="Phone Number"
              value={profile.phone}
              icon={Phone}
            />
            <InfoItem
              label="Avatar"
              value={profile.avatar_url ? "Image available" : "No avatar"}
              icon={Camera}
            />
          </div>
        )}
      </Card>

      {/* Professional information */}
      <Card>
        <SectionTitle
          icon={BriefcaseBusiness}
          title="Professional Information"
          description="Your role, designation and registered skills."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoItem
            label="System Role"
            value={(profile.role || "member").replaceAll("_", " ")}
            icon={ShieldCheck}
          />

          <InfoItem
            label="Designation"
            value={profile.designation}
            icon={BriefcaseBusiness}
          />
        </div>

        <div className="mt-5">
          <p className="mb-3 text-sm font-medium text-[var(--tf-muted)]">
            Skills
          </p>

          {skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, index) => (
                <Badge key={`${skill}-${index}`} variant="info">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-[var(--tf-border)] p-4 text-sm text-[var(--tf-muted)]">
              No skills have been assigned to this account.
            </p>
          )}
        </div>

        <p className="mt-4 text-xs text-[var(--tf-muted)]">
          Your role, designation and skills are managed by your administrator.
        </p>
      </Card>

      {/* Organization information */}
      <Card>
        <SectionTitle
          icon={Building2}
          title="Organization Information"
          description="Your department, team and reporting structure."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoItem
            label="Department"
            value={department.name || department}
            icon={Building2}
          />

          <InfoItem
            label="Team"
            value={team.name || team}
            icon={Users}
          />

          <InfoItem
            label="Team Manager"
            value={team.team_manager}
            icon={UserRound}
          />

          <InfoItem
            label="Team Leader"
            value={team.team_leader}
            icon={UserRound}
          />
        </div>
      </Card>

      {/* Account information */}
      <Card>
        <SectionTitle
          icon={ShieldCheck}
          title="Account Information"
          description="Your account identity and activity timestamps."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoItem label="User ID" value={profile.id} icon={ShieldCheck} />

          <InfoItem
            label="Account Status"
            value={profile.is_active ? "Active" : "Inactive"}
            icon={CheckCircle2}
          />

          <InfoItem
            label="Joined On"
            value={formatDate(profile.created_at)}
            icon={CalendarDays}
          />

          <InfoItem
            label="Last Login"
            value={formatDate(profile.last_login)}
            icon={Clock3}
          />

          <InfoItem
            label="Last Updated"
            value={formatDate(profile.updated_at)}
            icon={CalendarDays}
          />
        </div>
      </Card>
    </div>
  );
}
