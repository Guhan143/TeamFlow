
import { useNavigate } from "react-router-dom";
import { ListChecks } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

import MemberKpiCards from "../../components/dashboard/MemberKpiCards";
import MemberProjectOverview from "../../components/dashboard/MemberProjectOverview";
import MemberTaskOverview from "../../components/dashboard/MemberTaskOverview";
import MemberRecentActivity from "../../components/dashboard/MemberRecentActivity";
import MemberWorkspaceSnapshot from "../../components/dashboard/MemberWorkspaceSnapshot";

// Temporary frontend data.
// We will replace this with API data during integration.

const dashboardData = {
  stats: {
    total_projects: 3,
    total_tasks: 12,
    in_progress_tasks: 4,
    review_tasks: 1,
    completed_tasks: 5,
    overdue_tasks: 1,
    todo: 1,
    in_progress: 4,
    review: 1,
    changes_requested: 1,
  },

  projects: [
    {
      id: "project-1",
      name: "TeamFlow Management System",
      code: "TF-001",
      team_name: "Development Team",
      status: "active",
      progress: 75,
      completed_tasks: 6,
      total_tasks: 8,
      deadline: "15 Dec 2026",
    },
    {
      id: "project-2",
      name: "E-Commerce Platform",
      code: "EC-002",
      team_name: "Frontend Team",
      status: "active",
      progress: 50,
      completed_tasks: 3,
      total_tasks: 6,
      deadline: "20 Dec 2026",
    },
    {
      id: "project-3",
      name: "Company Portfolio Website",
      code: "CP-003",
      team_name: "Web Team",
      status: "active",
      progress: 30,
      completed_tasks: 2,
      total_tasks: 7,
      deadline: "28 Dec 2026",
    },
  ],

  deadlines: [
    {
      id: "task-1",
      title: "Complete dashboard responsive design",
      project_name: "TeamFlow Management System",
      due_date: "2026-12-10",
      status: "in_progress",
    },
    {
      id: "task-2",
      title: "Implement product listing page",
      project_name: "E-Commerce Platform",
      due_date: "2026-12-12",
      status: "todo",
    },
    {
      id: "task-3",
      title: "Fix navigation layout issues",
      project_name: "Company Portfolio Website",
      due_date: "2026-12-14",
      status: "review",
    },
  ],

  activities: [
    {
      id: "activity-1",
      user_name: "Team Leader",
      description: "assigned a new task to you.",
      created_at: "2026-12-07T09:30:00",
    },
    {
      id: "activity-2",
      user_name: "Project Manager",
      description: "updated the project deadline.",
      created_at: "2026-12-06T15:20:00",
    },
    {
      id: "activity-3",
      user_name: "You",
      description: "submitted a task for review.",
      created_at: "2026-12-05T11:45:00",
    },
  ],
};

export default function MemberDashboard() {
  const navigate = useNavigate();

  const { stats, projects, deadlines, activities } = dashboardData;

  return (
    <div className="space-y-7">
      <PageHeader
        title="My Dashboard"
        description="Track your assigned projects, tasks, deadlines, and daily progress."
        actions={
          <Button onClick={() => navigate("/member/tasks")}>
            <ListChecks size={16} className="mr-2" />
            View My Tasks
          </Button>
        }
      />

      {/* Personal workspace KPIs */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--tf-text)]">
            My Workspace
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            An overview of your assigned work and progress.
          </p>
        </div>

        <MemberKpiCards stats={stats} />
      </section>

      {/* Projects and task overview */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <MemberProjectOverview projects={projects} />

        <MemberTaskOverview stats={stats} />
      </section>

      {/* Workspace summary and deadlines */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <MemberWorkspaceSnapshot
            stats={stats}
            deadlines={deadlines}
          />
        </div>

        <MemberRecentActivity activities={activities} />
      </section>
    </div>
  );
}
