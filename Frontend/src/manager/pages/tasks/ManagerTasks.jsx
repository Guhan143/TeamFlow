
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  RefreshCw,
  ClipboardList,
  Plus,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import TaskFormModal from "../../../components/tasks/TaskFormModal";
import TaskAssignmentModal from "../../../components/tasks/TaskAssignmentModal";

import projectService from "../../../services/projectService";
import { getTeams } from "../../../services/teamService";

import managerTaskService from "../../services/managerTaskService";

import ManagerTaskStats from "../../components/tasks/ManagerTaskStats";
import ManagerTaskFilters from "../../components/tasks/ManagerTaskFilters";
import ManagerTaskTable from "../../components/tasks/ManagerTaskTable";
import ManagerTaskDetails from "../../components/tasks/ManagerTaskDetails";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  status: "",
  project_id: "",
  team_id: "",
};

// --------------------------------------------------
// RESPONSE HELPERS
// --------------------------------------------------

function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong."
  );
}

function getItems(response) {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  if (Array.isArray(response?.data?.items)) {
    return response.data.items;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  return [];
}

function getTaskData(response) {
  return (
    response?.item ||
    response?.data?.item ||
    response?.data?.data ||
    response?.data ||
    response
  );
}

function getId(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (typeof value === "object") {
    const id =
      value.id ??
      value._id ??
      value.$oid ??
      value.project_id ??
      value.team_id ??
      value.member_id ??
      value.user_id;

    return id ? getId(id) : "";
  }

  return "";
}

function getDisplayName(value, fallback = "") {
  if (!value) return fallback;

  if (typeof value === "string") {
    return value;
  }

  return (
    value.name ||
    value.full_name ||
    value.username ||
    value.display_name ||
    value.member_name ||
    fallback
  );
}

function normalizeMember(member) {
  if (!member) return null;

  if (typeof member === "string") {
    return {
      id: member,
      name: "",
      email: "",
      designation: "",
      skills: [],
    };
  }

  const id = getId(member);

  if (!id) return null;

  return {
    id,
    name: getDisplayName(member, "Unknown Member"),
    email: member.email || "",
    designation:
      member.designation ||
      member.designation_name ||
      "",
    skills: Array.isArray(member.skills)
      ? member.skills
      : [],
  };
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function ManagerTasks() {
  // ---------------------------------------------
  // DATA
  // ---------------------------------------------

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);

  const [selectedTask, setSelectedTask] = useState(null);

  // ---------------------------------------------
  // MODALS
  // ---------------------------------------------

  const [formTask, setFormTask] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const [assignmentTask, setAssignmentTask] = useState(null);

  // ---------------------------------------------
  // FILTERS AND PAGINATION
  // ---------------------------------------------

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // ---------------------------------------------
  // LOADING AND ERROR
  // ---------------------------------------------

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [referenceLoading, setReferenceLoading] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // ---------------------------------------------
  // FETCH PROJECTS AND TEAMS
  // ---------------------------------------------

  const fetchReferenceData = useCallback(async () => {
    setReferenceLoading(true);

    try {
      const [projectResult, teamResult] = await Promise.allSettled([
        projectService.getProjects({
          skip: 0,
          limit: 100,
        }),

        getTeams({
          skip: 0,
          limit: 100,
          is_active: true,
        }),
      ]);

      if (projectResult.status === "fulfilled") {
        setProjects(getItems(projectResult.value));
      } else {
        console.error(
          "Failed to load manager projects:",
          projectResult.reason
        );
      }

      if (teamResult.status === "fulfilled") {
        setTeams(getItems(teamResult.value));
      } else {
        console.error(
          "Failed to load manager teams:",
          teamResult.reason
        );
      }
    } finally {
      setReferenceLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  // ---------------------------------------------
  // PROJECT LOOKUP
  // ---------------------------------------------

  const projectLookup = useMemo(() => {
    const lookup = new Map();

    projects.forEach((project) => {
      const id = getId(project);

      if (id) {
        lookup.set(id, project);
      }
    });

    return lookup;
  }, [projects]);

  // ---------------------------------------------
  // TEAM LOOKUP
  // ---------------------------------------------

  const teamLookup = useMemo(() => {
    const lookup = new Map();

    teams.forEach((team) => {
      const id = getId(team);

      if (id) {
        lookup.set(id, team);
      }
    });

    return lookup;
  }, [teams]);

  // ---------------------------------------------
  // ENRICH TASK DATA
  // ---------------------------------------------

  const enrichTask = useCallback(
    (task) => {
      if (!task) return task;

      const projectId = getId(
        task.project_id || task.project
      );

      const teamId = getId(
        task.team_id || task.team
      );

      const project =
        (task.project && typeof task.project === "object"
          ? task.project
          : null) ||
        projectLookup.get(projectId);

      const team =
        (task.team && typeof task.team === "object"
          ? task.team
          : null) ||
        teamLookup.get(teamId);

      // -----------------------------------------
      // TEAM LEADER
      // -----------------------------------------

      const teamLeader =
        team?.team_leader ||
        task.team_leader ||
        null;

      const teamLeaderName =
        getDisplayName(teamLeader, "") ||
        team?.team_leader_name ||
        task.team_leader_name ||
        "Not assigned";

      const teamLeaderDesignation =
        teamLeader?.designation ||
        task.team_leader_designation ||
        "";

      // -----------------------------------------
      // ALL TEAM MEMBERS
      // -----------------------------------------

      const rawTeamMembers = Array.isArray(team?.members)
        ? team.members
        : Array.isArray(task.team_members)
          ? task.team_members
          : [];

      const teamMembers = rawTeamMembers
        .map(normalizeMember)
        .filter(Boolean);

      // -----------------------------------------
      // ASSIGNED TASK MEMBERS
      // -----------------------------------------

      const assignedMemberIds = Array.isArray(
        task.assigned_member_ids
      )
        ? task.assigned_member_ids.map(getId).filter(Boolean)
        : [];

      // Build member lookup from this task's team.
      const teamMemberLookup = new Map();

      teamMembers.forEach((member) => {
        teamMemberLookup.set(member.id, member);
      });

      // Also support populated members from task response.
      const populatedTaskMembers = Array.isArray(task.assigned_members)
        ? task.assigned_members
        : Array.isArray(task.members)
          ? task.members
          : [];

      populatedTaskMembers.forEach((member) => {
        const normalized = normalizeMember(member);

        if (normalized?.id) {
          teamMemberLookup.set(normalized.id, normalized);
        }
      });

      const assignedMembers = assignedMemberIds
        .map((memberId) => teamMemberLookup.get(memberId))
        .filter(Boolean);

      // -----------------------------------------
      // RETURN ENRICHED TASK
      // -----------------------------------------

      return {
        ...task,

        id: getId(task.id || task._id),

        project_id: projectId,
        team_id: teamId,

        project_name:
          getDisplayName(project, "") ||
          task.project_name ||
          "Project details unavailable",

        team_name:
          getDisplayName(team, "") ||
          task.team_name ||
          "Team details unavailable",

        // Team Leader information.
        team_leader: teamLeader,
        team_leader_name: teamLeaderName,
        team_leader_designation: teamLeaderDesignation,

        // Everyone in the selected team.
        team_members: teamMembers,

        // Actual task assignments only.
        assigned_member_ids: assignedMemberIds,
        assigned_members: assignedMembers,
        assigned_member_names: assignedMembers.map(
          (member) => member.name
        ),

        project: project || task.project,
        team: team || task.team,
      };
    },
    [projectLookup, teamLookup]
  );

  // ---------------------------------------------
  // FETCH TASKS
  // ---------------------------------------------

  const fetchTasks = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await managerTaskService.getTasks({
          skip: (currentPage - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
          status: filters.status,
          project_id: filters.project_id,
          team_id: filters.team_id,
        });

        const items = getItems(response);

        setTasks(items);

        setTotalItems(
          Number(response?.total ?? response?.data?.total ?? 0)
        );

        setSelectedTask((previous) => {
          if (!previous) return previous;

          const updatedTask = items.find(
            (item) =>
              getId(item.id || item._id) ===
              getId(previous.id || previous._id)
          );

          return updatedTask
            ? enrichTask(updatedTask)
            : previous;
        });
      } catch (err) {
        setError(getErrorMessage(err));
        setTasks([]);
        setTotalItems(0);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      currentPage,
      filters.status,
      filters.project_id,
      filters.team_id,
      enrichTask,
    ]
  );

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // ---------------------------------------------
  // FILTER HANDLERS
  // ---------------------------------------------

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  };

  // ---------------------------------------------
  // ENRICHED TASKS
  // ---------------------------------------------

  const enrichedTasks = useMemo(
    () => tasks.map(enrichTask),
    [tasks, enrichTask]
  );

  // ---------------------------------------------
  // SEARCH CURRENT PAGE
  // ---------------------------------------------

  const visibleTasks = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    if (!search) return enrichedTasks;

    return enrichedTasks.filter((task) => {
      const memberNames = (
        task.assigned_member_names || []
      ).join(" ");

      const searchableText = [
        task.title,
        task.description,
        task.project_name,
        task.team_name,
        task.team_leader_name,
        task.status,
        task.priority,
        memberNames,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(search);
    });
  }, [enrichedTasks, filters.search]);

  // ---------------------------------------------
  // TASK STATISTICS
  // ---------------------------------------------

  const stats = useMemo(() => {
    const now = Date.now();

    return {
      total: tasks.length,

      inProgress: tasks.filter(
        (task) => task.status === "in_progress"
      ).length,

      review: tasks.filter(
        (task) => task.status === "review"
      ).length,

      completed: tasks.filter(
        (task) => task.status === "completed"
      ).length,

      overdue: tasks.filter((task) => {
        if (
          !task.due_date ||
          ["completed", "cancelled"].includes(task.status)
        ) {
          return false;
        }

        return new Date(task.due_date).getTime() < now;
      }).length,
    };
  }, [tasks]);

  // ---------------------------------------------
  // VIEW TASK DETAILS
  // ---------------------------------------------

  const handleViewTask = async (task) => {
    setSelectedTask(enrichTask(task));

    try {
      const response = await managerTaskService.getTaskById(
        getId(task.id || task._id)
      );

      const latestTask = getTaskData(response);

      if (latestTask && typeof latestTask === "object") {
        setSelectedTask(enrichTask(latestTask));
      }
    } catch (err) {
      console.error("Failed to load task details:", err);
    }
  };

  // ---------------------------------------------
  // CREATE TASK
  // ---------------------------------------------

  const handleOpenCreate = () => {
    setFormTask(null);
    setFormOpen(true);
  };

  // ---------------------------------------------
  // EDIT TASK
  // ---------------------------------------------

  const handleOpenEdit = (task) => {
    setFormTask(enrichTask(task));
    setFormOpen(true);
  };

  // ---------------------------------------------
  // SAVE TASK
  // ---------------------------------------------

  const handleSaveTask = async (payload) => {
    setSaving(true);
    setError("");

    try {
      if (formTask) {
        await managerTaskService.updateTask(
          getId(formTask.id || formTask._id),
          payload
        );
      } else {
        await managerTaskService.createTask(payload);
      }

      setFormOpen(false);
      setFormTask(null);

      await fetchTasks(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------
  // ASSIGN MEMBERS
  // ---------------------------------------------

  const handleOpenAssignment = (task) => {
    setAssignmentTask(enrichTask(task));
  };

  const handleSaveAssignments = async (memberIds) => {
    if (!assignmentTask) return;

    setSaving(true);
    setError("");

    try {
      const taskId = getId(
        assignmentTask.id || assignmentTask._id
      );

      await managerTaskService.assignTaskMembers(
        taskId,
        memberIds
      );

      setAssignmentTask(null);

      await fetchTasks(true);

      if (
        getId(selectedTask?.id || selectedTask?._id) === taskId
      ) {
        const response =
          await managerTaskService.getTaskById(taskId);

        const latestTask = getTaskData(response);

        setSelectedTask(enrichTask(latestTask));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------
  // DELETE TASK
  // ---------------------------------------------

  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      const taskId = getId(task.id || task._id);

      await managerTaskService.deleteTask(taskId);

      if (
        getId(selectedTask?.id || selectedTask?._id) === taskId
      ) {
        setSelectedTask(null);
      }

      await fetchTasks(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------
  // PAGINATION
  // ---------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // ---------------------------------------------
  // REFRESH
  // ---------------------------------------------

  const handleRefresh = async () => {
    await Promise.all([
      fetchTasks(true),
      fetchReferenceData(),
    ]);
  };

  // ---------------------------------------------
  // INITIAL LOADING
  // ---------------------------------------------

  if (loading && tasks.length === 0 && !error) {
    return (
      <LoadingState message="Loading manager tasks..." />
    );
  }

  // ---------------------------------------------
  // PAGE
  // ---------------------------------------------

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Manage tasks, assignments, deadlines, submissions and team performance across your projects."
        icon={ClipboardList}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing || saving}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />

              <span className="ml-2">
                {refreshing ? "Refreshing..." : "Refresh"}
              </span>
            </Button>

            <Button
              onClick={handleOpenCreate}
              disabled={referenceLoading || saving}
            >
              <Plus size={16} />

              <span className="ml-2">
                Create Task
              </span>
            </Button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 px-4 py-3 text-sm text-[var(--tf-danger)]">
          {error}
        </div>
      )}

      <ManagerTaskStats stats={stats} />

      <div className="space-y-3">
        <div>
          <h2 className="font-semibold text-[var(--tf-text)]">
            All Tasks
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            View and manage tasks assigned to projects and teams under your management.
          </p>
        </div>

        <ManagerTaskFilters
          filters={filters}
          projects={projects}
          teams={teams}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />
      </div>

      <ManagerTaskTable
        tasks={visibleTasks}
        loading={loading || referenceLoading}
        error={error}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={PAGE_SIZE}
        onPageChange={handlePageChange}
        onRetry={() => fetchTasks()}
        onView={handleViewTask}
        onEdit={handleOpenEdit}
        onAssign={handleOpenAssignment}
        onDelete={handleDeleteTask}
      />

      {filters.search.trim() && (
        <p className="text-xs text-[var(--tf-muted)]">
          Search checks the tasks on the currently loaded page.
        </p>
      )}

      {/* Task Details */}
      {selectedTask && (
        <ManagerTaskDetails
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* Create / Edit Task */}
      {formOpen && (
        <TaskFormModal
          task={formTask}
          onClose={() => {
            if (!saving) {
              setFormOpen(false);
              setFormTask(null);
            }
          }}
          onSave={handleSaveTask}
          saving={saving}
        />
      )}

      {/* Assign Members */}
      {assignmentTask && (
        <TaskAssignmentModal
          task={assignmentTask}
          onClose={() => {
            if (!saving) {
              setAssignmentTask(null);
            }
          }}
          onSave={handleSaveAssignments}
          saving={saving}
        />
      )}
    </div>
  );
}
