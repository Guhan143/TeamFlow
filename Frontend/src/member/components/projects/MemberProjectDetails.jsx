import { useEffect, useState } from "react";

import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FolderKanban,
  UserRound,
  X,
  Code2,
  AlertTriangle,
  Send,
  FileText,
  History,
  RefreshCw,
  ClipboardCheck,
  Pencil,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";

import memberProjectService from "../../services/memberProjectService";

import ProjectWorkUpdateModal from "./ProjectWorkUpdateModal";
import ProjectCompletionModal from "./ProjectCompletionModal";
import ProjectCompletionReview from "./ProjectCompletionReview";

// -----------------------------------------
// HELPERS
// -----------------------------------------

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const formatLabel = (value) => {
  const normalized = normalize(value);

  const labels = {
    tl_review: "Team Leader Review",
    "team leader review": "Team Leader Review",
    manager_review: "Team Manager Review",
    "manager review": "Team Manager Review",
    not_submitted: "Not Submitted",
    "not submitted": "Not Submitted",
    changes_requested: "Changes Requested",
    "changes requested": "Changes Requested",
    on_hold: "On Hold",
    "on hold": "On Hold",
    completion_submitted: "Completion Submitted",
    completion_resubmitted: "Completion Resubmitted",
    project_completion_submitted: "Completion Submitted",
    project_completion_resubmitted: "Completion Resubmitted",
  };

  if (labels[normalized]) return labels[normalized];

  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getStatusVariant = (status) => {
  const value = normalize(status);

  if (
    [
      "completed",
      "approved",
      "completion submitted",
      "completion resubmitted",
      "team leader approved",
      "manager approved",
    ].includes(value)
  ) {
    return "success";
  }

  if (["cancelled", "rejected"].includes(value)) {
    return "danger";
  }

  if (
    [
      "on hold",
      "changes requested",
      "waiting",
      "tl review",
      "team leader review",
      "manager review",
    ].includes(value)
  ) {
    return "warning";
  }

  if (["active", "in progress"].includes(value)) {
    return "success";
  }

  return "info";
};

const getPriorityVariant = (priority) => {
  const value = normalize(priority);

  if (value === "critical" || value === "urgent") return "danger";
  if (value === "high") return "warning";
  if (value === "low") return "success";

  return "info";
};

const getErrorMessage = (error) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || item.message || "Validation error")
      .join(", ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

const getProjectFromResponse = (response) => {
  return (
    response?.project ||
    response?.data?.project ||
    response?.data ||
    response
  );
};

const getReviewStatus = (review) => {
  if (!review) return "Not Submitted";

  return (
    review.status ||
    review.review_status ||
    review.stage ||
    "Waiting"
  );
};

const getReviewItems = (review) => {
  if (!review) return [];

  const items =
    review.team_leader_reviews ||
    review.team_reviews ||
    review.reviews ||
    review.review_entries ||
    [];

  return Array.isArray(items) ? items : [];
};

// -----------------------------------------
// COMPONENT
// -----------------------------------------

export default function MemberProjectDetails({ project, onClose }) {
  const [currentProject, setCurrentProject] = useState(project);

  const [progressInput, setProgressInput] = useState(
    Number(project?.progress) || 0
  );

  const [workDescription, setWorkDescription] = useState(
    project?.work_description || ""
  );

  const [workModalOpen, setWorkModalOpen] = useState(false);
  const [completionModalOpen, setCompletionModalOpen] = useState(false);

  const [savingWork, setSavingWork] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // -----------------------------------------
  // SYNC PROJECT DATA
  // -----------------------------------------

  useEffect(() => {
    setCurrentProject(project);

    setProgressInput(Number(project?.progress) || 0);
    setWorkDescription(project?.work_description || "");

    setWorkModalOpen(false);
    setCompletionModalOpen(false);

    setError("");
    setSuccess("");
  }, [project]);

  if (!currentProject) return null;

  // -----------------------------------------
  // PROJECT INFORMATION
  // -----------------------------------------

  const projectId =
    currentProject.id ||
    currentProject._id ||
    currentProject.project_id;

  const projectName =
    currentProject.name ||
    currentProject.title ||
    currentProject.project_name ||
    "Untitled Project";

  const progress = Math.min(
    100,
    Math.max(0, Number(currentProject.progress) || 0)
  );

  const skills = Array.isArray(currentProject.required_skill_details)
    ? currentProject.required_skill_details
    : [];

  const overdue =
    currentProject.is_overdue === true ||
    (Number(currentProject.remaining_days) < 0 &&
      !["completed", "cancelled"].includes(
        normalize(currentProject.status)
      ));

  const completionReview =
    currentProject.completion_review ||
    currentProject.completion ||
    currentProject.completion_submission ||
    null;

  const reviewStatus = getReviewStatus(completionReview);
  const normalizedReviewStatus = normalize(reviewStatus);

  const teamLeaderReviews = getReviewItems(completionReview);

  const reviewHistory = (() => {
    const history =
      completionReview?.review_history ||
      currentProject.review_history ||
      [];

    return Array.isArray(history) ? history : [];
  })();

  const workHistory = Array.isArray(currentProject.work_updates)
    ? currentProject.work_updates
    : [];

  const isCompleted =
    normalize(currentProject.status) === "completed";

  const isCancelled =
    normalize(currentProject.status) === "cancelled";

  // -----------------------------------------
  // REVIEW PERMISSIONS
  // -----------------------------------------

  const isChangesRequested =
    normalizedReviewStatus === "changes requested" ||
    teamLeaderReviews.some(
      (item) =>
        normalize(item.status || item.review_status) ===
        "changes requested"
    ) ||
    normalize(completionReview?.manager_review?.status) ===
      "changes requested";

  const isOnHold =
    normalizedReviewStatus === "on hold" ||
    teamLeaderReviews.some(
      (item) =>
        normalize(item.status || item.review_status) === "on hold"
    ) ||
    normalize(completionReview?.manager_review?.status) === "on hold";

  const isSubmitted = [
    "tl review",
    "team leader review",
    "manager review",
    "waiting",
    "submitted",
    "approved",
    "completed",
    "on hold",
  ].includes(normalizedReviewStatus);

  const canEditWork =
    !isCompleted &&
    !isCancelled &&
    (!isSubmitted || isChangesRequested);

  const canSubmit =
    !isCompleted &&
    !isCancelled &&
    progress === 100 &&
    (!isSubmitted || isChangesRequested);

  // -----------------------------------------
  // REFRESH PROJECT
  // -----------------------------------------

  const refreshProject = async () => {
    if (!projectId) return null;

    try {
      setRefreshing(true);
      setError("");

      const response =
        await memberProjectService.getProjectById(projectId);

      const updatedProject = getProjectFromResponse(response);

      if (!updatedProject || typeof updatedProject !== "object") {
        throw new Error("Invalid project response from server.");
      }

      setCurrentProject(updatedProject);

      setProgressInput(Number(updatedProject.progress) || 0);
      setWorkDescription(updatedProject.work_description || "");

      return updatedProject;
    } catch (err) {
      setError(getErrorMessage(err));
      return null;
    } finally {
      setRefreshing(false);
    }
  };

  // -----------------------------------------
  // OPEN WORK MODAL
  // -----------------------------------------

  const openWorkModal = () => {
    setError("");
    setSuccess("");

    setProgressInput(Number(currentProject.progress) || 0);
    setWorkDescription(currentProject.work_description || "");

    setWorkModalOpen(true);
  };

  // -----------------------------------------
  // UPDATE MEMBER WORK
  // -----------------------------------------

  const handleSaveWork = async () => {
    if (savingWork || refreshing) return false;

    if (!projectId) {
      setError("Project ID is missing.");
      return false;
    }

    if (!canEditWork) {
      setError("Work updates are currently locked.");
      return false;
    }

    const numericProgress = Number(progressInput);

    if (
      !Number.isInteger(numericProgress) ||
      numericProgress < 0 ||
      numericProgress > 100
    ) {
      setError("Progress must be a whole number between 0 and 100.");
      return false;
    }

    if (!workDescription.trim()) {
      setError("Please enter your work description.");
      return false;
    }

    try {
      setSavingWork(true);
      setError("");
      setSuccess("");

      const requestData = {
        progress: numericProgress,
        work_description: workDescription.trim(),
      };

      await memberProjectService.updateProjectWork(
        projectId,
        requestData
      );

      // Fetch the latest project after saving.
      const updatedProject = await refreshProject();

      if (!updatedProject) {
        setSuccess(
          "Work was saved, but the latest project details could not be refreshed."
        );
        setWorkModalOpen(false);
        return true;
      }

      setSuccess(
        `Your work has been saved successfully. Progress: ${Number(updatedProject.progress) || 0}%.`
      );

      setWorkModalOpen(false);

      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setSavingWork(false);
    }
  };

  // -----------------------------------------
  // SUBMIT PROJECT COMPLETION
  // -----------------------------------------

  const handleSubmitCompletion = async (completionData) => {
    if (submitting || refreshing) return false;

    if (!projectId) {
      setError("Project ID is missing.");
      return false;
    }

    if (!canSubmit) {
      setError("Please satisfy the submission requirements.");
      return false;
    }

    if (progress !== 100) {
      setError(
        "Complete and save your project work at 100% before submitting."
      );
      return false;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await memberProjectService.submitProjectCompletion(
        projectId,
        {
          completion_notes: completionData.completion_notes,
          evidence_links: completionData.evidence_links,
        }
      );

      setCompletionModalOpen(false);

      setSuccess(
        "Project completion submitted successfully for review."
      );

      await refreshProject();

      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <>
      <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 backdrop-blur-sm">
        <button
          type="button"
          aria-label="Close project details"
          onClick={onClose}
          className="absolute inset-0 cursor-default"
        />

        <div className="tf-anim-fade relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-[var(--tf-border)] bg-[var(--tf-bg)] shadow-2xl">
          {/* HEADER */}

          <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
                My Project Details
              </p>

              <h2 className="mt-1 text-lg font-bold text-[var(--tf-text)]">
                {projectName}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={refreshProject}
                disabled={refreshing || savingWork || submitting}
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
                />
              </Button>

              <Button variant="ghost" onClick={onClose}>
                <X size={19} />
              </Button>
            </div>
          </div>

          {/* CONTENT */}

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {/* ALERTS */}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-600">
                {success}
              </div>
            )}

            {/* PROJECT OVERVIEW */}

            <Card>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
                    <FolderKanban size={22} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-[var(--tf-text)]">
                      {projectName}
                    </h3>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      {currentProject.project_code ||
                        currentProject.code ||
                        "Project"}
                    </p>
                  </div>
                </div>

                <Badge variant={getStatusVariant(currentProject.status)}>
                  {formatLabel(currentProject.status)}
                </Badge>
              </div>

              <p className="mt-5 text-sm leading-6 text-[var(--tf-muted)]">
                {currentProject.description ||
                  "No project description available."}
              </p>
            </Card>

            {/* PROJECT INFORMATION */}

            <Card>
              <h3 className="text-sm font-bold text-[var(--tf-text)]">
                Project Information
              </h3>

              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3">
                  <UserRound
                    size={18}
                    className="mt-0.5 text-[var(--tf-muted)]"
                  />

                  <div>
                    <p className="text-xs text-[var(--tf-muted)]">
                      Project Manager
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                      {currentProject.manager_name || "Not available"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CalendarDays
                    size={18}
                    className="mt-0.5 text-[var(--tf-muted)]"
                  />

                  <div>
                    <p className="text-xs text-[var(--tf-muted)]">
                      Project Duration
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                      {formatDate(currentProject.start_date)} —{" "}
                      {formatDate(currentProject.deadline)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2
                    size={18}
                    className="text-[var(--tf-muted)]"
                  />

                  <div>
                    <p className="text-xs text-[var(--tf-muted)]">
                      Priority
                    </p>

                    <div className="mt-1">
                      <Badge
                        variant={getPriorityVariant(currentProject.priority)}
                      >
                        {formatLabel(currentProject.priority)}
                      </Badge>
                    </div>
                  </div>
                </div>

                {currentProject.remaining_days !== undefined && (
                  <div className="flex items-start gap-3">
                    {overdue ? (
                      <AlertTriangle
                        size={18}
                        className="mt-0.5 text-red-500"
                      />
                    ) : (
                      <Clock3
                        size={18}
                        className="mt-0.5 text-[var(--tf-muted)]"
                      />
                    )}

                    <div>
                      <p className="text-xs text-[var(--tf-muted)]">
                        Deadline Status
                      </p>

                      <p
                        className={`mt-1 text-sm font-semibold ${
                          overdue
                            ? "text-red-500"
                            : "text-[var(--tf-text)]"
                        }`}
                      >
                        {overdue
                          ? `${Math.abs(Number(currentProject.remaining_days))} days overdue`
                          : Number(currentProject.remaining_days) === 0
                            ? "Due today"
                            : `${currentProject.remaining_days} days remaining`}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* PROJECT PROGRESS */}

            <Card>
              <h3 className="text-sm font-bold text-[var(--tf-text)]">
                Project Progress
              </h3>

              <div className="mt-4">
                <div className="mb-2 flex justify-between">
                  <span className="text-xs text-[var(--tf-muted)]">
                    Completion
                  </span>

                  <span className="text-sm font-bold text-[var(--tf-text)]">
                    {progress}%
                  </span>
                </div>

                <ProgressBar
                  value={progress}
                  color="success"
                  height="h-3"
                />
              </div>
            </Card>

            {/* MEMBER WORK */}

            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileText
                    size={18}
                    className="text-[var(--tf-primary)]"
                  />

                  <h3 className="text-sm font-bold text-[var(--tf-text)]">
                    My Work
                  </h3>
                </div>

                {canEditWork && (
                  <Button
                    size="sm"
                    onClick={openWorkModal}
                    disabled={savingWork || refreshing}
                  >
                    <Pencil size={15} />
                    Update My Work
                  </Button>
                )}
              </div>

              <p className="mt-2 text-xs text-[var(--tf-muted)]">
                Update your progress and describe the work you have completed.
              </p>

              <div className="mt-4 rounded-xl bg-[var(--tf-bg)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--tf-muted)]">
                    Current Progress
                  </span>

                  <span className="text-sm font-bold text-[var(--tf-primary)]">
                    {progress}%
                  </span>
                </div>

                {currentProject.work_description && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-[var(--tf-muted)]">
                      Latest Work Description
                    </p>

                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
                      {currentProject.work_description}
                    </p>
                  </div>
                )}

                {!currentProject.work_description && (
                  <p className="mt-2 text-xs text-[var(--tf-muted)]">
                    No work description has been added yet.
                  </p>
                )}
              </div>

              {!canEditWork && (
                <p className="mt-3 text-xs text-[var(--tf-muted)]">
                  Work updates are locked while the project is awaiting review
                  or has been completed.
                </p>
              )}
            </Card>

            {/* COMPLETION SUBMISSION */}

            <Card>
              <div className="flex items-center gap-2">
                <Send
                  size={18}
                  className="text-[var(--tf-primary)]"
                />

                <h3 className="text-sm font-bold text-[var(--tf-text)]">
                  Submit Project for Review
                </h3>
              </div>

              <p className="mt-2 text-xs leading-5 text-[var(--tf-muted)]">
                Once your work is 100% complete, submit it to your Team Leader
                for review. The Team Manager verifies it after Team Leader
                approval.
              </p>

              {/* Submission status */}

              {isSubmitted && !isChangesRequested && (
                <div className="mt-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg)] p-4">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck
                      size={18}
                      className="text-[var(--tf-primary)]"
                    />

                    <p className="text-sm font-semibold text-[var(--tf-text)]">
                      Completion submitted
                    </p>
                  </div>

                  <p className="mt-2 text-xs text-[var(--tf-muted)]">
                    Your submission is being processed through the review
                    workflow.
                  </p>

                  <div className="mt-3">
                    <Badge variant={getStatusVariant(reviewStatus)}>
                      {formatLabel(reviewStatus)}
                    </Badge>
                  </div>
                </div>
              )}

              {/* Changes requested */}

              {isChangesRequested && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-600">
                  Changes have been requested. Review the feedback, update
                  your work, and submit again.
                </div>
              )}

              {/* On hold */}

              {isOnHold && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-600">
                  Your submission is currently on hold. Check the review
                  comments below before proceeding.
                </div>
              )}

              {/* Submission requirements */}

              {(!isSubmitted || isChangesRequested) && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl bg-[var(--tf-bg)] p-3">
                    <p className="text-xs text-[var(--tf-muted)]">
                      Submission requirements
                    </p>

                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          size={15}
                          className={
                            progress === 100
                              ? "text-green-500"
                              : "text-[var(--tf-muted)]"
                          }
                        />

                        <span className="text-[var(--tf-text)]">
                          Work progress must be 100%
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          size={15}
                          className="text-[var(--tf-muted)]"
                        />

                        <span className="text-[var(--tf-text)]">
                          Completion notes (minimum 10 characters)
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          size={15}
                          className="text-[var(--tf-muted)]"
                        />

                        <span className="text-[var(--tf-text)]">
                          Evidence links are optional (maximum 10)
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setCompletionModalOpen(true);
                    }}
                    disabled={!canSubmit || submitting || refreshing}
                  >
                    <Send size={16} />
                    {isChangesRequested
                      ? "Resubmit for Review"
                      : "Submit for Review"}
                  </Button>

                  {progress !== 100 && (
                    <p className="text-xs text-[var(--tf-muted)]">
                      Save your work with 100% progress before submitting.
                    </p>
                  )}
                </div>
              )}
            </Card>

            {/* PROJECT COMPLETION REVIEW */}

            <ProjectCompletionReview
              reviewStatus={reviewStatus}
              teamLeaderReviews={teamLeaderReviews}
              managerReview={completionReview?.manager_review}
              managerStatus={completionReview?.manager_status}
              managerComments={completionReview?.manager_comments}
              reviewHistory={reviewHistory}
              formatLabel={formatLabel}
              formatDateTime={formatDateTime}
              getStatusVariant={getStatusVariant}
            />

            {/* WORK UPDATE HISTORY */}

            {workHistory.length > 0 && (
              <Card>
                <div className="flex items-center gap-2">
                  <History
                    size={18}
                    className="text-[var(--tf-primary)]"
                  />

                  <h3 className="text-sm font-bold text-[var(--tf-text)]">
                    Work Update History
                  </h3>
                </div>

                <div className="mt-4 space-y-3">
                  {workHistory.map((item, index) => (
                    <div
                      key={item.id || index}
                      className="rounded-xl border border-[var(--tf-border)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[var(--tf-text)]">
                          {Number(item.progress ?? 0)}% Progress
                        </p>

                        <span className="text-xs text-[var(--tf-muted)]">
                          {formatDateTime(
                            item.created_at || item.updated_at
                          )}
                        </span>
                      </div>

                      {item.work_description && (
                        <p className="mt-2 text-sm leading-5 text-[var(--tf-muted)]">
                          {item.work_description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* REQUIRED SKILLS */}

            <Card>
              <div className="flex items-center gap-2">
                <Code2
                  size={18}
                  className="text-[var(--tf-primary)]"
                />

                <h3 className="text-sm font-bold text-[var(--tf-text)]">
                  Required Skills
                </h3>
              </div>

              {skills.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <span
                      key={skill.id || skill.name || index}
                      className="rounded-lg bg-[var(--tf-primary)]/10 px-3 py-2 text-xs font-medium text-[var(--tf-primary)]"
                    >
                      {skill.name || "Unnamed Skill"}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-[var(--tf-muted)]">
                  No required skills specified for this project.
                </p>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* WORK UPDATE MODAL */}

      <ProjectWorkUpdateModal
        open={workModalOpen}
        progress={progressInput}
        onProgressChange={setProgressInput}
        workDescription={workDescription}
        onWorkDescriptionChange={setWorkDescription}
        onSave={handleSaveWork}
        saving={savingWork}
        onClose={() => {
          if (!savingWork) {
            setWorkModalOpen(false);
          }
        }}
      />

      {/* PROJECT COMPLETION MODAL */}

      <ProjectCompletionModal
        open={completionModalOpen}
        onClose={() => {
          if (!submitting) {
            setCompletionModalOpen(false);
          }
        }}
        onSubmit={handleSubmitCompletion}
        submitting={submitting}
      />
    </>
  );
}