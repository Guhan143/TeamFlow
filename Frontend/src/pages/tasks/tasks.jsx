
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  RefreshCw,
  ClipboardList,
  AlertCircle,
  X,
} from "lucide-react";

import taskService from "../../services/taskService";

import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";

import TaskStats from "../../components/tasks/TaskStats";
import TaskFilters from "../../components/tasks/TaskFilters";
import TaskTable from "../../components/tasks/TaskTable";
import TaskDetails from "../../components/tasks/TaskDetails";
import TaskFormModal from "../../components/tasks/TaskFormModal";
import TaskAssignmentModal from "../../components/tasks/TaskAssignmentModal";
import TaskProgressModal from "../../components/tasks/TaskProgressModal";
import TaskSubmissionModal from "../../components/tasks/TaskSubmissionModal";
import TaskReviewModal from "../../components/tasks/TaskReviewModal";

const PAGE_SIZE = 20;

function getStoredUser() {
  try {
    const stored =
      localStorage.getItem("user") ||
      localStorage.getItem("currentUser");

    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";
}

export default function TaskPage() {
  const user = useMemo(() => getStoredUser(), []);
  const role = user?.role || "";

  const permissions = {
    canCreate: ["admin", "team_leader"].includes(role),
    canEdit: ["admin", "team_leader"].includes(role),
    canAssign: ["admin", "team_leader"].includes(role),
    canUpdateProgress: role === "member",
    canSubmit: role === "member",
    canReview: ["admin", "team_leader"].includes(role),
    canDelete: ["admin", "team_leader"].includes(role),
  };

  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
  });

  const [selectedTask, setSelectedTask] = useState(null);
  const [modal, setModal] = useState("");

  // --------------------------------------------------
  // Load Tasks
  // --------------------------------------------------

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await taskService.getTasks({
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        status: filters.status || undefined,
      });

      setTasks(response.items || []);
      setTotal(response.total ?? 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, filters.status]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // --------------------------------------------------
  // Auto-dismiss Success Message
  // --------------------------------------------------

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => setMessage(""), 3500);

    return () => clearTimeout(timer);
  }, [message]);

  // --------------------------------------------------
  // Filter Tasks
  // --------------------------------------------------

  const filteredTasks = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !search ||
        task.title?.toLowerCase().includes(search) ||
        task.description?.toLowerCase().includes(search);

      const matchesPriority =
        !filters.priority ||
        task.priority === filters.priority;

      return matchesSearch && matchesPriority;
    });
  }, [tasks, filters.search, filters.priority]);

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  const updateFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));

    if (key === "status") {
      setPage(1);
    }
  };

  const resetFilters = () => {
    setFilters({
      search: "",
      status: "",
      priority: "",
    });

    setPage(1);
  };

  // --------------------------------------------------
  // Modal Handling
  // --------------------------------------------------

  const openModal = (name, task = null) => {
    setSelectedTask(task);
    setModal(name);
    setError("");
  };

  const closeModal = () => {
    if (saving) return;

    setModal("");
    setSelectedTask(null);
  };

  // --------------------------------------------------
  // Common Action Handler
  // --------------------------------------------------

  const runAction = async (action, successText) => {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await action();

      setModal("");
      setSelectedTask(null);
      setMessage(successText);

      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // Task Actions
  // --------------------------------------------------

  const handleSaveTask = async (payload) => {
    if (selectedTask) {
      await runAction(
        () => taskService.updateTask(selectedTask.id, payload),
        "Task updated successfully."
      );
    } else {
      await runAction(
        () => taskService.createTask(payload),
        "Task created successfully."
      );
    }
  };

  const handleAssign = (memberIds) =>
    runAction(
      () =>
        taskService.assignTaskMembers(
          selectedTask.id,
          memberIds
        ),
      "Members assigned successfully."
    );

  const handleProgress = (progress) =>
    runAction(
      () =>
        taskService.updateTaskProgress(
          selectedTask.id,
          progress
        ),
      "Task progress updated."
    );

  const handleSubmitTask = (payload) =>
    runAction(
      () =>
        taskService.submitTask(
          selectedTask.id,
          payload
        ),
      "Task submitted for review."
    );

  const handleReview = (payload) =>
    runAction(
      () =>
        taskService.reviewTask(
          selectedTask.id,
          payload
        ),
      payload.decision === "approved"
        ? "Task approved and completed."
        : "Changes requested successfully."
    );

  // --------------------------------------------------
  // Delete Task
  // --------------------------------------------------

  const handleDelete = async (task) => {
    if (saving) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      await taskService.deleteTask(task.id);

      setMessage("Task deleted successfully.");

      if (tasks.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await loadTasks();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // Refresh
  // --------------------------------------------------

  const handleRefresh = () => {
    if (!loading) {
      loadTasks();
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Page Header */}

      <PageHeader
        title="Task Management"
        description="Manage assignments, track progress, and review submissions."
        icon={ClipboardList}
        actions={
          <>
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </Button>

            {permissions.canCreate && (
              <Button
                variant="primary"
                onClick={() => openModal("form")}
                disabled={saving}
              >
                <Plus size={17} />
                Create Task
              </Button>
            )}
          </>
        }
      />

      {/* Success Message */}

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600">
          <span>{message}</span>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          <div className="flex items-start gap-2">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
            />
            <span>{error}</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setError("")}
            aria-label="Dismiss error message"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* Statistics */}

      <TaskStats
        tasks={tasks}
        total={total}
      />

      {/* Filters */}

      <Card padding="md">
        <TaskFilters
          filters={filters}
          onChange={updateFilter}
          onReset={resetFilters}
        />
      </Card>

      {/* Task Table */}

      <TaskTable
        tasks={filteredTasks}
        loading={loading}
        permissions={permissions}
        onView={(task) => openModal("details", task)}
        onEdit={(task) => openModal("form", task)}
        onAssign={(task) => openModal("assign", task)}
        onProgress={(task) => openModal("progress", task)}
        onSubmit={(task) => openModal("submit", task)}
        onReview={(task) => openModal("review", task)}
        onDelete={handleDelete}
      />

      {/* Pagination */}

      {!loading && total > 0 && (
        <Card padding="md">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[var(--tf-muted)]">
              Showing{" "}
              <span className="font-semibold text-[var(--tf-text)]">
                {(page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, total)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[var(--tf-text)]">
                {total}
              </span>{" "}
              tasks
            </p>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        </Card>
      )}

      {/* Modals */}

      {modal === "details" && (
        <TaskDetails
          task={selectedTask}
          onClose={closeModal}
          currentUser={user}
        />
      )}

      {modal === "form" && (
        <TaskFormModal
          task={selectedTask}
          onClose={closeModal}
          onSave={handleSaveTask}
          saving={saving}
        />
      )}

      {modal === "assign" && (
        <TaskAssignmentModal
          task={selectedTask}
          onClose={closeModal}
          onSave={handleAssign}
          saving={saving}
        />
      )}

      {modal === "progress" && (
        <TaskProgressModal
          task={selectedTask}
          onClose={closeModal}
          onSave={handleProgress}
          saving={saving}
        />
      )}

      {modal === "submit" && (
        <TaskSubmissionModal
          task={selectedTask}
          onClose={closeModal}
          onSave={handleSubmitTask}
          saving={saving}
        />
      )}

      {modal === "review" && (
        <TaskReviewModal
          task={selectedTask}
          onClose={closeModal}
          onSave={handleReview}
          saving={saving}
        />
      )}
    </div>
  );
}
