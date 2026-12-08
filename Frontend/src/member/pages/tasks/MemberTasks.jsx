
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ClipboardList,
  RefreshCw,
  AlertCircle,
} from "lucide-react";


import MemberTaskStats from "../../components/tasks/MemberTaskStats";
import MemberTaskFilters from "../../components/tasks/MemberTaskFilters";
import MemberTaskTable from "../../components/tasks/MemberTaskTable";
import MemberTaskDetails from "../../components/tasks/MemberTaskDetails";

import memberTaskService from "../../services/memberTaskService";

import Button from "../../../components/ui/Button";

const PAGE_SIZE = 10;
const FETCH_LIMIT = 100;

const INITIAL_FILTERS = {
  search: "",
  status: "all",
  priority: "all",
};

// =========================================
// RESPONSE HELPERS
// =========================================

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg)
      .filter(Boolean)
      .join(", ");
  }

  return (
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getTaskList(response) {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.items)) return response.items;

  if (Array.isArray(response?.tasks)) return response.tasks;

  if (Array.isArray(response?.data)) return response.data;

  return [];
}

function getTaskDetails(response) {
  return (
    response?.task ||
    response?.data?.task ||
    response?.data ||
    response
  );
}

function isValidTask(task) {
  return Boolean(
    task &&
    typeof task === "object" &&
    (task.id || task._id)
  );
}

function getTaskId(task) {
  return task?.id || task?._id;
}

// =========================================
// COMPONENT
// =========================================

export default function MemberTasks() {
  // ---------------------------------------
  // TASK DATA
  // ---------------------------------------

  const [tasks, setTasks] = useState([]);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [selectedTask, setSelectedTask] = useState(null);

  // ---------------------------------------
  // LOADING STATES
  // ---------------------------------------

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [detailsLoading, setDetailsLoading] = useState(false);

  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  // Prevent outdated requests from overwriting newer requests.
  const taskRequestRef = useRef(0);
  const detailRequestRef = useRef(0);

  // =========================================
  // FETCH MEMBER TASKS
  // =========================================

  const fetchTasks = useCallback(async (showRefresh = false) => {
    const requestId = ++taskRequestRef.current;

    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await memberTaskService.getTasks({
        skip: 0,
        limit: FETCH_LIMIT,
      });

      if (requestId !== taskRequestRef.current) return;

      const taskList = getTaskList(response);

      setTasks(taskList.filter(isValidTask));
    } catch (err) {
      if (requestId === taskRequestRef.current) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (requestId === taskRequestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchTasks();

    return () => {
      taskRequestRef.current += 1;
      detailRequestRef.current += 1;
    };
  }, [fetchTasks]);

  // =========================================
  // FILTER TASKS
  // =========================================

  const filteredTasks = useMemo(() => {
    const searchValue = filters.search.trim().toLowerCase();

    return tasks.filter((task) => {
      const title = String(task.title || "").toLowerCase();

      const description = String(
        task.description || ""
      ).toLowerCase();

      const taskId = String(
        getTaskId(task) || ""
      ).toLowerCase();

      const matchesSearch =
        !searchValue ||
        title.includes(searchValue) ||
        description.includes(searchValue) ||
        taskId.includes(searchValue);

      const matchesStatus =
        filters.status === "all" ||
        task.status === filters.status;

      const matchesPriority =
        filters.priority === "all" ||
        task.priority === filters.priority;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [tasks, filters]);

  // =========================================
  // TASK STATISTICS
  // =========================================

  const stats = useMemo(() => {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const overdueTasks = tasks.filter((task) => {
      if (
        ["completed", "cancelled"].includes(task.status)
      ) {
        return false;
      }

      if (!task.due_date) return false;

      const dueDate = new Date(task.due_date);

      if (Number.isNaN(dueDate.getTime())) return false;

      dueDate.setHours(0, 0, 0, 0);

      return dueDate < today;
    });

    return {
      total: tasks.length,

      todo: tasks.filter(
        (task) => task.status === "todo"
      ).length,

      inProgress: tasks.filter(
        (task) => task.status === "in_progress"
      ).length,

      review: tasks.filter(
        (task) => task.status === "review"
      ).length,

      changesRequested: tasks.filter(
        (task) => task.status === "changes_requested"
      ).length,

      completed: tasks.filter(
        (task) => task.status === "completed"
      ).length,

      overdue: overdueTasks.length,
    };
  }, [tasks]);

  // =========================================
  // PAGINATION
  // =========================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTasks.length / PAGE_SIZE)
  );

  const paginatedTasks = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;

    return filteredTasks.slice(
      startIndex,
      startIndex + PAGE_SIZE
    );
  }, [filteredTasks, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // =========================================
  // OPEN TASK DETAILS
  // =========================================

  const handleOpenTask = async (task) => {
    const taskId = getTaskId(task);

    if (!taskId) {
      setError("Unable to open task. Task ID is missing.");
      return;
    }

    const requestId = ++detailRequestRef.current;

    try {
      setSelectedTask(null);
      setDetailsLoading(true);
      setError("");

      const response = await memberTaskService.getTaskById(
        taskId
      );

      if (requestId !== detailRequestRef.current) return;

      const details = getTaskDetails(response);

      if (!isValidTask(details)) {
        throw new Error("Invalid task details received from the server.");
      }

      setSelectedTask(details);
    } catch (err) {
      if (requestId === detailRequestRef.current) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (requestId === detailRequestRef.current) {
        setDetailsLoading(false);
      }
    }
  };

  // =========================================
  // REFRESH SELECTED TASK
  // =========================================

  const refreshSelectedTask = useCallback(async () => {
    const taskId = getTaskId(selectedTask);

    if (!taskId) return;

    const response = await memberTaskService.getTaskById(taskId);

    const details = getTaskDetails(response);

    if (!isValidTask(details)) {
      throw new Error("Invalid task details received from the server.");
    }

    setSelectedTask(details);

    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        String(getTaskId(task)) === String(taskId)
          ? details
          : task
      )
    );
  }, [selectedTask]);

  // =========================================
  // REFRESH TASK LIST AFTER ACTION
  // =========================================

  const refreshAfterAction = async () => {
    await fetchTasks(true);

    // Refresh the selected task independently.
    // A list refresh failure should not undo a successful action.
    const taskId = getTaskId(selectedTask);

    if (!taskId) return;

    try {
      const response = await memberTaskService.getTaskById(taskId);

      const details = getTaskDetails(response);

      if (!isValidTask(details)) return;

      setSelectedTask(details);

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          String(getTaskId(task)) === String(taskId)
            ? details
            : task
        )
      );
    } catch (err) {
      console.error("Unable to refresh selected task:", err);
    }
  };

  // =========================================
  // UPDATE PROGRESS
  // =========================================

  const handleUpdateProgress = async (taskId, progress) => {
    try {
      await memberTaskService.updateProgress(
        taskId,
        progress
      );

      await refreshAfterAction();

      return true;
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  // =========================================
  // SUBMIT TASK
  // =========================================

  const handleSubmitTask = async (
    taskId,
    submissionData
  ) => {
    try {
      await memberTaskService.submitTask(
        taskId,
        submissionData
      );

      await refreshAfterAction();

      return true;
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  // =========================================
  // FILTER CHANGE
  // =========================================

  const handleFilterChange = (name, value) => {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleResetFilters = () => {
    setFilters({ ...INITIAL_FILTERS });
  };

  // =========================================
  // PAGE REFRESH
  // =========================================

  const handleRefresh = () => {
    fetchTasks(true);
  };

  // =========================================
  // CLOSE TASK DETAILS
  // =========================================

  const handleCloseDetails = () => {
    detailRequestRef.current += 1;

    setSelectedTask(null);
    setDetailsLoading(false);
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <div className="space-y-6">

      

      {/* PAGE TOOLBAR */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <p className="text-sm text-[var(--tf-muted)]">
            Your assigned workspace
          </p>

          <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
            {tasks.length.toLocaleString("en-IN")} assigned tasks
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="tf-anim-up flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4"
        >
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--tf-danger)]">
              Unable to complete the request
            </p>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              {error}
            </p>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchTasks()}
          >
            Retry
          </Button>
        </div>
      )}

      {/* TASK STATISTICS */}

      <MemberTaskStats
        stats={stats}
        loading={loading}
      />

      {/* TASK FILTERS */}

      <MemberTaskFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {/* TASK TABLE */}

      <MemberTaskTable
        tasks={paginatedTasks}
        loading={loading}
        onView={handleOpenTask}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredTasks.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

      {/* TASK DETAILS DRAWER */}

      {(selectedTask || detailsLoading) && (
        <MemberTaskDetails
          task={selectedTask}
          loading={detailsLoading}
          onClose={handleCloseDetails}
          onUpdateProgress={handleUpdateProgress}
          onSubmitTask={handleSubmitTask}
          onRefresh={refreshSelectedTask}
        />
      )}

    </div>
  );
}
