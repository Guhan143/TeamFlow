
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# -----------------------------------------
# Task Analytics
# -----------------------------------------

class TaskAnalytics(BaseModel):
    total_tasks: int = 0
    todo_tasks: int = 0
    in_progress_tasks: int = 0
    review_tasks: int = 0
    changes_requested_tasks: int = 0
    completed_tasks: int = 0
    cancelled_tasks: int = 0
    overdue_tasks: int = 0
    completion_rate: float = 0.0


# -----------------------------------------
# Project Analytics
# -----------------------------------------

class ProjectAnalytics(BaseModel):
    total_projects: int = 0
    planning_projects: int = 0
    in_progress_projects: int = 0
    on_hold_projects: int = 0
    completed_projects: int = 0
    cancelled_projects: int = 0
    average_progress: float = 0.0


# -----------------------------------------
# Priority Analytics
# -----------------------------------------

class PriorityAnalytics(BaseModel):
    low: int = 0
    medium: int = 0
    high: int = 0
    urgent: int = 0
    critical: int = 0


# -----------------------------------------
# Team Performance
# -----------------------------------------

class TeamPerformance(BaseModel):
    team_id: str
    team_name: str
    total_members: int = 0
    total_tasks: int = 0
    completed_tasks: int = 0
    pending_tasks: int = 0
    in_progress_tasks: int = 0
    completion_rate: float = 0.0


# -----------------------------------------
# Member Performance
# -----------------------------------------

class MemberPerformance(BaseModel):
    member_id: str
    member_name: str
    designation: Optional[str] = None
    total_tasks: int = 0
    completed_tasks: int = 0
    pending_tasks: int = 0
    in_progress_tasks: int = 0
    review_tasks: int = 0
    overdue_tasks: int = 0
    completion_rate: float = 0.0


# -----------------------------------------
# Workload Analytics
# -----------------------------------------

class MemberWorkload(BaseModel):
    member_id: str
    member_name: str
    total_tasks: int = 0
    todo_tasks: int = 0
    in_progress_tasks: int = 0
    review_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0


# -----------------------------------------
# Time-Based Analytics
# -----------------------------------------

class TrendData(BaseModel):
    label: str
    date: str
    created_tasks: int = 0
    completed_tasks: int = 0


class AnalyticsTrends(BaseModel):
    period: str
    start_date: datetime
    end_date: datetime
    data: list[TrendData] = Field(default_factory=list)


# -----------------------------------------
# Analytics Overview
# -----------------------------------------

class AnalyticsOverviewResponse(BaseModel):
    role: str

    task_analytics: TaskAnalytics

    project_analytics: ProjectAnalytics

    priority_analytics: PriorityAnalytics

    total_teams: int = 0

    total_members: int = 0

    average_task_completion_rate: float = 0.0


# -----------------------------------------
# Team Analytics Response
# -----------------------------------------

class TeamAnalyticsResponse(BaseModel):
    role: str
    teams: list[TeamPerformance] = Field(default_factory=list)


# -----------------------------------------
# Member Analytics Response
# -----------------------------------------

class MemberAnalyticsResponse(BaseModel):
    role: str
    members: list[MemberPerformance] = Field(default_factory=list)


# -----------------------------------------
# Workload Analytics Response
# -----------------------------------------

class WorkloadAnalyticsResponse(BaseModel):
    role: str
    members: list[MemberWorkload] = Field(default_factory=list)
