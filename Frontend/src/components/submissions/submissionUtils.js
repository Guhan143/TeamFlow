
export const normalizeRole = (role) =>
  String(role ?? "")
    .trim()
    .toLowerCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_");

export const getUserId = (user) =>
  String(user?.id ?? user?._id ?? user?.user_id ?? "");

export const getUserRole = (user) =>
  normalizeRole(user?.role ?? user?.user_role);

export const getTaskId = (task) =>
  String(task?.id ?? task?._id ?? "");

export const getSubmission = (task) =>
  task?.submission ?? null;

export const getSubmissionHistory = (task) =>
  Array.isArray(task?.submission_history)
    ? task.submission_history
    : [];

export const getSubmitterId = (task) =>
  String(
    getSubmission(task)?.submitted_by ??
      getSubmissionHistory(task).at(-1)?.submitted_by ??
      "",
  );

export const getReviewerId = (task) =>
  String(getSubmission(task)?.reviewer_id ?? "");

export const getReviewerRole = (task) =>
  normalizeRole(getSubmission(task)?.reviewer_role);

export const getTaskStatus = (task) =>
  normalizeRole(task?.status);

export const isSubmittedTask = (task) =>
  Boolean(
    getSubmission(task) ||
      getSubmissionHistory(task).length ||
      ["review", "completed", "changes_requested"].includes(
        getTaskStatus(task),
      ),
  );

export const isOwnSubmission = (task, user) => {
  const userId = getUserId(user);

  return Boolean(
    userId &&
      isSubmittedTask(task) &&
      getSubmitterId(task) === userId,
  );
};

export const isAssignedForReview = (
  task,
  user,
  expectedReviewerRole,
) => {
  const userId = getUserId(user);

  if (!userId || getTaskStatus(task) !== "review") {
    return false;
  }

  const submission = getSubmission(task);

  return (
    getReviewerId(task) === userId &&
    getReviewerRole(task) === normalizeRole(expectedReviewerRole) &&
    normalizeRole(user?.role ?? user?.user_role) ===
      normalizeRole(expectedReviewerRole) &&
    Boolean(submission)
  );
};

export const getIncomingSubmissions = (
  tasks,
  user,
  expectedReviewerRole,
) =>
  tasks.filter((task) =>
    isAssignedForReview(task, user, expectedReviewerRole),
  );

export const getOwnSubmissions = (tasks, user) =>
  tasks.filter((task) => isOwnSubmission(task, user));

export const getSubmissionDate = (task) =>
  getSubmission(task)?.submitted_at ??
  getSubmissionHistory(task).at(-1)?.submitted_at ??
  task?.updated_at ??
  task?.created_at ??
  null;

export const formatSubmissionDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const getDisplayName = (value, fallback = "Unknown user") => {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (value && typeof value === "object") {
    return (
      value.full_name ??
      value.name ??
      value.email ??
      fallback
    );
  }

  return fallback;
};

export const getSubmitterName = (task) => {
  const submission = getSubmission(task);

  return getDisplayName(
    submission?.submitted_by_name ??
      submission?.submitted_by_user?.full_name ??
      submission?.submitted_by_user?.name,
    "Unknown submitter",
  );
};

export const getStatusLabel = (status) => {
  const labels = {
    review: "Waiting for Review",
    completed: "Approved",
    changes_requested: "Changes Requested",
    cancelled: "Cancelled",
    todo: "To Do",
    in_progress: "In Progress",
  };

  return labels[normalizeRole(status)] ?? status ?? "Unknown";
};

export const getSubmissionKpis = (tasks) => {
  const records = tasks.filter(isSubmittedTask);

  return {
    total: records.length,
    waiting: records.filter(
      (task) => getTaskStatus(task) === "review",
    ).length,
    approved: records.filter(
      (task) => getTaskStatus(task) === "completed",
    ).length,
    changesRequested: records.filter(
      (task) => getTaskStatus(task) === "changes_requested",
    ).length,
  };
};

export const filterSubmissions = (tasks, filters = {}) => {
  const search = String(filters.search ?? "")
    .trim()
    .toLowerCase();

  const status = normalizeRole(filters.status);
  const projectId = String(filters.project_id ?? "");
  const teamId = String(filters.team_id ?? "");
  const fromDate = filters.dateRange?.from
    ? new Date(`${filters.dateRange.from}T00:00:00`)
    : null;
  const toDate = filters.dateRange?.to
    ? new Date(`${filters.dateRange.to}T23:59:59.999`)
    : null;

  return tasks.filter((task) => {
    const submission = getSubmission(task);
    const submittedAt = getSubmissionDate(task);
    const date = submittedAt ? new Date(submittedAt) : null;

    const searchableText = [
      task?.title,
      task?.description,
      task?.project_name,
      task?.team_name,
      getSubmitterName(task),
      submission?.submission_note,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (search && !searchableText.includes(search)) return false;

    if (status && getTaskStatus(task) !== status) return false;

    if (
      projectId &&
      String(task?.project_id ?? "") !== projectId
    ) {
      return false;
    }

    if (
      teamId &&
      String(task?.team_id ?? "") !== teamId
    ) {
      return false;
    }

    if (fromDate && (!date || date < fromDate)) return false;
    if (toDate && (!date || date > toDate)) return false;

    return true;
  });
};

export const getUniqueFilterOptions = (tasks, field, labelField) => {
  const options = new Map();

  tasks.forEach((task) => {
    const value = task?.[field];
    if (!value) return;

    const key = String(value);
    const label = task?.[labelField] || key;

    if (!options.has(key)) {
      options.set(key, { value: key, label });
    }
  });

  return Array.from(options.values());
};
