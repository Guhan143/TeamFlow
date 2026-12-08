
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  UserRound,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import LoadingState from "../../../components/ui/LoadingState";

import MemberProfileDetails from "../../components/profile/MemberProfileDetails";

import { profileService } from "../../../services/profileService";

const INITIAL_FORM = {
  name: "",
  phone: "",
  avatar_url: "",
};

export default function MemberProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load the logged-in member's profile
  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await profileService.getMyProfile();

      // Support both direct profile responses and { data: profile }.
      const data = response?.data ?? response;

      if (!data || typeof data !== "object") {
        throw new Error("Invalid profile response.");
      }

      setProfile(data);

      setForm({
        name: data.name || "",
        phone: data.phone || "",
        avatar_url: data.avatar_url || "",
      });

      setEditing(false);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to load your profile. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Convert skill records into displayable skill names
  const skills = useMemo(() => {
    if (!profile) return [];

    if (profile.skill_details?.length) {
      return profile.skill_details
        .map((skill) =>
          typeof skill === "string"
            ? skill
            : skill.name || skill.skill_name || skill.title,
        )
        .filter(Boolean);
    }

    return (profile.skills || [])
      .map((skill) =>
        typeof skill === "string"
          ? skill
          : skill.name || skill.skill_name || skill.title,
      )
      .filter(Boolean);
  }, [profile]);

  // Update form fields
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // Start editing
  const handleEdit = () => {
    setForm({
      name: profile?.name || "",
      phone: profile?.phone || "",
      avatar_url: profile?.avatar_url || "",
    });

    setEditing(true);
    setError("");
    setSuccess("");
  };

  // Cancel editing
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

  // Validate and save profile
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

    if (avatarUrl && !/^https?:\/\/\S+$/i.test(avatarUrl)) {
      setError("Avatar URL must be a valid HTTP or HTTPS URL.");
      return;
    }

    try {
      setSaving(true);

      const response = await profileService.updateMyProfile({
        name,
        phone: phone || null,
        avatar_url: avatarUrl || null,
      });

      const updatedProfile = response?.data ?? response;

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
          "Unable to update your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (loading) {
    return <LoadingState message="Loading your profile..." />;
  }

  // Error state when profile cannot be loaded
  if (!profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="My Profile"
          description="View and manage your personal and professional information."
          icon={UserRound}
        />

        <Card>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 rounded-full bg-red-500/10 p-3 text-red-500">
              <AlertCircle size={24} />
            </div>

            <h3 className="font-semibold text-[var(--tf-text)]">
              Unable to load profile
            </h3>

            <p className="mt-2 max-w-md text-sm text-[var(--tf-muted)]">
              {error || "Your profile information is currently unavailable."}
            </p>

            <Button
              variant="secondary"
              onClick={loadProfile}
              disabled={loading}
              className="mt-5"
            >
              <RefreshCw size={16} className="mr-2" />
              Try Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Page header */}
      <PageHeader
        title="My Profile"
        description="View and manage your personal, professional and account information."
        icon={UserRound}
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

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-500">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-600">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {/* Profile details */}
      <MemberProfileDetails
        profile={profile}
        skills={skills}
        editing={editing}
        form={form}
        saving={saving}
        onEdit={handleEdit}
        onChange={handleChange}
        onCancel={handleCancel}
        onSave={handleSave}
      />
    </div>
  );
}
