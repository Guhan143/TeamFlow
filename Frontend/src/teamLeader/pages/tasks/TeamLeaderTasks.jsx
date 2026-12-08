
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Plus,
  RefreshCw,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

import TeamLeaderTaskKpiCards from "../../components/tasks/TeamLeaderTaskKpiCards";
import TeamLeaderTaskFilters from "../../components/tasks/TeamLeaderTaskFilters";
import TeamLeaderTaskTable from "../../components/tasks/TeamLeaderTaskTable";
import TeamLeaderTaskFormModal from "../../components/tasks/TeamLeaderTaskFormModal";
import TeamLeaderTaskDetailsModal from "../../components/tasks/TeamLeaderTaskDetailsModal";
import TeamLeaderTaskReviewModal from "../../components/tasks/TeamLeaderTaskReviewModal";

import teamLeaderTaskService from "../../services/teamLeaderTaskService";
import teamLeaderProjectService from "../../services/teamLeaderProjectService";
import teamLeaderTeamService from "../../services/teamLeaderTeamService";

const PAGE_SIZE = 100;

const INITIAL_FILTERS = {
  search: "",
  project_id: "",
  team_id: "",
  status: "",
  priority: "",
};

const getId = (item) => item?.id || item?._id;

const extractItems = (response, keys = []) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data?.items)) return data.data.items;

  return [];
};

const getErrorMessage = (error) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || String(item)).join(". ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to complete the request."
  );
};

export default function TeamLeaderTasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [reviewTask, setReviewTask] = useState(null);

  // ---------------------------------------
  // LOAD PROJECTS AND TEAMS
  // ---------------------------------------

  const fetchResources = useCallback(async () => {
    const [projectResult, teamResult] = await Promise.all([
      teamLeaderProjectService.getProjects({
        skip: 0,
        limit: 100,
      }),
      teamLeaderTeamService.getTeams({
        skip: 0,
        limit: 100,
      }),
    ]);

    setProjects(
      extractItems(projectResult, ["projects"])
    );

    setTeams(
      extractItems(teamResult, ["teams"])
    );
  }, []);

  // ---------------------------------------
  // LOAD TASKS
  // ---------------------------------------

  const fetchTasks = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await teamLeaderTaskService.getTasks({
        skip: 0,
        limit: PAGE_SIZE,
      });

      const data = response?.data ?? response;
      const items = extractItems(data, ["tasks"]);

      setTasks(items);
    } catch (err) {
      console.error("Team Leader tasks error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadPage = useCallback(async () => {
    try {
      await Promise.all([fetchResources(), fetchTasks()]);
    } catch (err) {
      console.error("Team Leader task resources error:", err);
      setError(getErrorMessage(err));
      setLoading(false);
    }
  }, [fetchResources, fetchTasks]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  // ---------------------------------------
  // FILTERS
  // ---------------------------------------

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "project_id" ? { team_id: "" } : {}),
    }));
  };

  const handleResetFilters = () => setFilters(INITIAL_FILTERS);

  const filteredTasks = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !search ||
        [
          task.title,
          task.description,
          task.project_name,
          task.team_name,
          task.created_by_name,
        ].some((value) => String(value || "").toLowerCase().includes(search));

      const matchesProject =
        !filters.project_id ||
        String(task.project_id) === String(filters.project_id);

      const matchesTeam =
        !filters.team_id ||
        String(task.team_id) === String(filters.team_id);

      const matchesStatus =
        !filters.status || task.status === filters.status;

      const matchesPriority =
        !filters.priority || task.priority === filters.priority;

      return (
        matchesSearch &&
        matchesProject &&
        matchesTeam &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [tasks, filters]);

  const filterTeams = useMemo(() => {
    if (!filters.project_id) return teams;

    const project = projects.find(
      (item) => String(getId(item)) === String(filters.project_id)
    );

    if (!project?.team_ids?.length) return teams;

    const ids = project.team_ids.map(String);

    return teams.filter((team) => ids.includes(String(getId(team))));
  }, [filters.project_id, projects, teams]);

  const allMembers = useMemo(() => {
    const map = new Map();

    teams.forEach((team) => {
      (team.members || []).forEach((member) => {
        const id = getId(member);
        if (id) map.set(String(id), member);
      });
    });

    return [...map.values()];
  }, [teams]);

  // ---------------------------------------
  // CREATE / UPDATE
  // ---------------------------------------

  const handleOpenCreate = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const handleOpenEdit = async (task) => {
    try {
      const response = await teamLeaderTaskService.getTaskById(getId(task));
      const data = response?.data ?? response;
      setEditingTask(data?.task || data);
      setFormOpen(true);
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  };

  const handleSaveTask = async (payload, assignedMemberIds) => {
    setSaving(true);

    try {
      if (editingTask) {
        const taskId = getId(editingTask);

        await teamLeaderTaskService.updateTask(taskId, payload);

        const oldIds = (editingTask.assigned_member_ids || []).map(String);
        const newIds = (assignedMemberIds || []).map(String);

        const assignmentsChanged =
          oldIds.length !== newIds.length ||
          oldIds.some((id) => !newIds.includes(id));

        if (assignmentsChanged && newIds.length > 0) {
          await teamLeaderTaskService.assignTaskMembers(taskId, newIds);
        } else if (assignmentsChanged && newIds.length === 0) {
          throw new Error(
            "The backend currently requires at least one assigned member. Please keep at least one member assigned."
          );
        }
      } else {
        await teamLeaderTaskService.createTask(payload);
      }

      setFormOpen(false);
      setEditingTask(null);
      await fetchTasks(true);
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------
  // VIEW TASK DETAILS
  // ---------------------------------------

  const handleViewTask = async (task) => {
    try {
      const response = await teamLeaderTaskService.getTaskById(getId(task));
      const data = response?.data ?? response;
      setSelectedTask(data?.task || data);
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  };

  // ---------------------------------------
  // UPDATE PROGRESS
  // ---------------------------------------

  const handleProgressUpdate = async (taskId, progress) => {
    setSavingProgress(true);

    try {
      await teamLeaderTaskService.updateTaskProgress(taskId, progress);

      const response = await teamLeaderTaskService.getTaskById(taskId);
      const data = response?.data ?? response;

      setSelectedTask(data?.task || data);
      await fetchTasks(true);
    } finally {
      setSavingProgress(false);
    }
  };

  // ---------------------------------------
  // SUBMIT TEAM LEADER TASK TO MANAGER
  // ---------------------------------------

  const handleSubmitTask = async (task) => {
    const note = window.prompt(
      "Enter a submission note (at least 5 characters):"
    );

    if (note === null) return;

    if (note.trim().length < 5) {
      window.alert("Submission note must contain at least 5 characters.");
      return;
    }

    try {
      await teamLeaderTaskService.submitTask(getId(task), {
        submission_note: note.trim(),
        attachment_urls: [],
      });

      await fetchTasks(true);
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  };

  // ---------------------------------------
  // REVIEW MEMBER TASK
  // ---------------------------------------

  const handleReviewTask = async (task, payload) => {
    await teamLeaderTaskService.reviewTask(getId(task), payload);

    setReviewTask(null);
    await fetchTasks(true);
  };

  // ---------------------------------------
  // DELETE TASK
  // ---------------------------------------

  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(
      `Delete "${task.title}"? This will soft-delete the task.`
    );

    if (!confirmed) return;

    try {
      await teamLeaderTaskService.deleteTask(getId(task));
      await fetchTasks(true);
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  };

  // ---------------------------------------
  // COMMENTS
  // ---------------------------------------

  const handleLoadComments = useCallback((taskId) => {
    return teamLeaderTaskService.getTaskComments(taskId);
  }, []);

  const handleAddComment = useCallback((taskId, message) => {
    return teamLeaderTaskService.addTaskComment(taskId, message);
  }, []);

  // ---------------------------------------
  // HEADER
  // ---------------------------------------

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        onClick={() => fetchTasks(true)}
        loading={refreshing}
        disabled={refreshing}
      >
        <RefreshCw size={16} />
        Refresh
      </Button>

      <Button onClick={handleOpenCreate}>
        <Plus size={17} />
        Create Task
      </Button>
    </div>
  );

  // ---------------------------------------
  // UI
  // ---------------------------------------

  return (
    <div className="space-y-7">
      <PageHeader
        title="My Tasks"
        description="Create tasks, assign your team members, monitor progress and review submissions."
        icon={ClipboardList}
        actions={headerActions}
      />

      <TeamLeaderTaskKpiCards tasks={tasks} />

      <TeamLeaderTaskFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
        projects={projects}
        teams={filterTeams}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--tf-text)]">
              Task Directory
            </h2>
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Showing {filteredTasks.length} of {tasks.length} tasks
            </p>
          </div>
        </div>

        <TeamLeaderTaskTable
          tasks={filteredTasks}
          members={allMembers}
          loading={loading}
          error={error}
          onRetry={() => fetchTasks()}
          onView={handleViewTask}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteTask}
          onReview={setReviewTask}
          onSubmit={handleSubmitTask}
        />
      </section>

      <TeamLeaderTaskFormModal
        open={formOpen}
        task={editingTask}
        projects={projects}
        teams={teams}
        saving={saving}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <TeamLeaderTaskDetailsModal
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onProgressUpdate={handleProgressUpdate}
        onLoadComments={handleLoadComments}
        onAddComment={handleAddComment}
        savingProgress={savingProgress}
      />

      <TeamLeaderTaskReviewModal
        task={reviewTask}
        onClose={() => setReviewTask(null)}
        onReview={handleReviewTask}
      />
    </div>
  );
}
