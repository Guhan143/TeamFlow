from typing import Any, Optional
from datetime import datetime

from pydantic import BaseModel, Field


class DashboardStats(BaseModel):
    total_users: int = 0
    total_managers: int = 0
    total_team_leaders: int = 0
    total_members: int = 0

    total_teams: int = 0
    total_projects: int = 0
    total_tasks: int = 0

    pending_tasks: int = 0
    in_progress_tasks: int = 0
    review_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0


class TaskStatusSummary(BaseModel):
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    changes_requested: int = 0
    completed: int = 0
    cancelled: int = 0


class ProjectSummary(BaseModel):
    total_projects: int = 0
    active_projects: int = 0
    completed_projects: int = 0
    on_hold_projects: int = 0
    cancelled_projects: int = 0


class RecentActivity(BaseModel):
    id: str
    project_id: Optional[str] = None
    task_id: Optional[str] = None
    user_id: str
    action: str
    message: str
    created_at: datetime


class UpcomingDeadline(BaseModel):
    task_id: str
    project_id: str
    title: str
    due_date: datetime
    status: str
    priority: str


class DashboardOverviewResponse(BaseModel):
    role: str
    stats: DashboardStats
    task_summary: TaskStatusSummary
    project_summary: ProjectSummary
    recent_activities: list[RecentActivity] = Field(default_factory=list)
    upcoming_deadlines: list[UpcomingDeadline] = Field(default_factory=list)