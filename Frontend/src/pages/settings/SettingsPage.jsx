
import { useEffect, useMemo, useState } from "react";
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
  Sun,
  Moon,
  RefreshCw,
  Users,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Input from "../../components/ui/Input";
import LoadingState from "../../components/ui/LoadingState";


// add
import { profileService } from "../../services/profileService";
import { useThemeStore } from "../../stores/themeStore";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const displayValue = (value) =>
  value === null || value === undefined || value === ""
    ? "Not assigned"
    : value;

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
        <p className="mt-1 break-words text-sm font-semibold">
          {displayValue(value)}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ title, description, icon: Icon }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
        <Icon size={19} />
      </div>

      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useThemeStore();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    avatar_url: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await profileService.getMyProfile();

      setProfile(data);
      setForm({
        name: data.name || "",
        phone: data.phone || "",
        avatar_url: data.avatar_url || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const skills = useMemo(() => {
    if (!profile) return [];

    if (profile.skill_details?.length) {
      return profile.skill_details.map(
        (skill) => skill.name || skill.skill_name || skill.title
      ).filter(Boolean);
    }

    return (profile.skills || []).map((skill) =>
      typeof skill === "string" ? skill : skill.name || skill.title
    ).filter(Boolean);
  }, [profile]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleCancel = () => {
    setForm({
      name: profile?.name || "",
      phone: profile?.phone || "",
      avatar_url: profile?.avatar_url || "",
    });

    setEditing(false);
    setError("");
    setSuccess("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const name = form.name.trim();
    const phone = form.phone.trim();
    const avatarUrl = form.avatar_url.trim();

    if (name.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (phone && !/^\+?[0-9]{10,15}$/.test(phone)) {
      setError("Enter a valid phone number (10–15 digits).");
      return;
    }

    if (
      avatarUrl &&
      !/^https?:\/\/\S+$/i.test(avatarUrl)
    ) {
      setError("Avatar URL must be a valid HTTP or HTTPS URL.");
      return;
    }

    try {
      setSaving(true);

      const updatedProfile = await profileService.updateMyProfile({
        name,
        phone: phone || null,
        avatar_url: avatarUrl || null,
      });

      setProfile(updatedProfile);
      setForm({
        name: updatedProfile.name || "",
        phone: updatedProfile.phone || "",
        avatar_url: updatedProfile.avatar_url || "",
      });

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading your profile..." />;
  }

  if (!profile) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Settings"
          description="Manage your profile and account preferences."
          icon={ShieldCheck}
          actions={
            <Button
              variant="secondary"
              onClick={loadProfile}
            >
              <RefreshCw size={16} className="mr-2" />
              Retry
            </Button>
          }
        />

        <Card>
          <div className="flex items-start gap-3 text-sm text-red-500">
            <AlertCircle size={18} />
            {error || "Profile information is unavailable."}
          </div>
        </Card>
      </div>
    );
  }

  const department = profile.department || {};
  const team = profile.team || {};

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Settings"
        description="Manage your personal information, organization details and preferences."
        icon={ShieldCheck}
        actions={
          <Button
            variant="secondary"
            onClick={loadProfile}
            disabled={saving}
          >
            <RefreshCw size={16} className="mr-2" />
            Refresh
          </Button>
        }
      />

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-500">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-600">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Profile overview */}
      <Card>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.name}
                className="h-20 w-20 rounded-2xl border border-[var(--tf-border)] object-cover"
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
              <h2 className="truncate text-xl font-bold">
                {profile.name}
              </h2>

              <p className="mt-1 truncate text-sm text-[var(--tf-muted)]">
                {profile.email}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="info">
                  {profile.role?.replaceAll("_", " ")}
                </Badge>

                <Badge variant={profile.is_active ? "success" : "danger"}>
                  {profile.is_active ? "Active Account" : "Inactive Account"}
                </Badge>
              </div>
            </div>
          </div>

          {!editing && (
            <Button onClick={() => {
              setEditing(true);
              setError("");
              setSuccess("");
            }}>
              <Pencil size={16} className="mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </Card>

      {/* Personal information */}
      <Card>
        <SectionTitle
          title="Personal Information"
          description="Your basic profile and contact information."
          icon={UserRound}
        />

        {editing ? (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Input
                label="Full Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />

              <Input
                label="Phone Number"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
              />

              <div className="md:col-span-2">
                <Input
                  label="Avatar Image URL"
                  name="avatar_url"
                  value={form.avatar_url}
                  onChange={handleChange}
                  placeholder="https://example.com/avatar.jpg"
                />
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Enter a publicly accessible image URL. Leave empty to remove your avatar.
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
                onClick={handleCancel}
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
              value={profile.avatar_url ? "Image uploaded" : "No avatar"}
              icon={Camera}
            />
          </div>
        )}
      </Card>

      {/* Professional information */}
      <Card>
        <SectionTitle
          title="Professional Information"
          description="Your system role, designation and registered skills."
          icon={BriefcaseBusiness}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoItem
            label="System Role"
            value={profile.role?.replaceAll("_", " ")}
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

          {skills.length ? (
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
          Role, designation and skills are managed by the administrator and cannot be changed here.
        </p>
      </Card>

      {/* Organization information */}
      <Card>
        <SectionTitle
          title="Organization Information"
          description="Your department, team and reporting structure."
          icon={Building2}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoItem
            label="Department"
            value={department.name}
            icon={Building2}
          />
          <InfoItem
            label="Team"
            value={team.name}
            icon={Users}
          />
          <InfoItem
            label="Team Manager"
            value={team.team_manager?.name || team.team_manager}
            icon={UserRound}
          />
          <InfoItem
            label="Team Leader"
            value={team.team_leader?.name || team.team_leader}
            icon={UserRound}
          />
        </div>
      </Card>

      {/* Account information */}
      <Card>
        <SectionTitle
          title="Account Information"
          description="Your account identity and activity timestamps."
          icon={ShieldCheck}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoItem
            label="User ID"
            value={profile.id}
            icon={ShieldCheck}
          />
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
            icon={RefreshCw}
          />
        </div>
      </Card>

      {/* Appearance */}
      <Card>
        <SectionTitle
          title="Appearance"
          description="Choose the visual theme for your TeamFlow workspace."
          icon={Sun}
        />

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              {theme === "dark" ? <Moon size={21} /> : <Sun size={21} />}
            </div>

            <div>
              <p className="font-semibold">
                {theme === "dark" ? "Dark Mode" : "Light Mode"}
              </p>
              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                Your theme preference is stored in this browser.
              </p>
            </div>
          </div>

          <Button variant="secondary" onClick={toggleTheme}>
            {theme === "dark" ? (
              <>
                <Sun size={16} className="mr-2" />
                Switch to Light
              </>
            ) : (
              <>
                <Moon size={16} className="mr-2" />
                Switch to Dark
              </>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
}
