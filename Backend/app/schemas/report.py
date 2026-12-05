from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field, AwareDatetime


ReportPeriod = Literal["daily", "weekly", "monthly"]

ExportFormat = Literal["csv"]


# --------------------------------------------------
# REPORT FILTERS
# --------------------------------------------------

class ReportFilter(BaseModel):
    start_date: Optional[AwareDatetime] = None
    end_date: Optional[AwareDatetime] = None

    project_id: Optional[str] = None
    team_id: Optional[str] = None
    member_id: Optional[str] = None

    status: Optional[str] = None
    priority: Optional[str] = None

    period: ReportPeriod = "daily"

    model_config = ConfigDict(extra="forbid")


# --------------------------------------------------
# OVERVIEW REPORT
# --------------------------------------------------

class ReportOverviewResponse(BaseModel):
    total_projects: int = 0
    active_projects: int = 0
    completed_projects: int = 0
    overdue_projects: int = 0

    total_tasks: int = 0
    todo_tasks: int = 0
    in_progress_tasks: int = 0
    review_tasks: int = 0
    changes_requested_tasks: int = 0
    completed_tasks: int = 0
    cancelled_tasks: int = 0
    overdue_tasks: int = 0

    completion_rate: float = 0.0

    model_config = ConfigDict(extra="allow")


# --------------------------------------------------
# PROJECT REPORT
# --------------------------------------------------

class ProjectReportResponse(BaseModel):
    project_id: str

    # Project information (service returns "name")
    name: str

    # Manager information
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None

    # Team information
    team_ids: list[str] = Field(default_factory=list)
    team_names: list[str] = Field(default_factory=list)

    # Project status
    status: str
    priority: str
    progress: float = 0

    # Task statistics
    total_tasks: int = 0
    completed_tasks: int = 0
    pending_tasks: int = 0
    overdue_tasks: int = 0

    # Dates
    start_date: Optional[datetime] = None
    deadline: Optional[datetime] = None

    is_overdue: bool = False


# --------------------------------------------------
# TASK REPORT
# --------------------------------------------------

class TaskReportResponse(BaseModel):
    task_id: str
    title: str

    # Project information
    project_id: Optional[str] = None
    project_name: Optional[str] = None

    # Team information
    team_id: Optional[str] = None
    team_name: Optional[str] = None

    # Assigned members
    assigned_member_ids: list[str] = Field(default_factory=list)
    assigned_member_names: list[str] = Field(default_factory=list)

    # Task status
    status: str
    priority: str
    progress: float = 0

    # Dates
    due_date: Optional[datetime] = None
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    is_overdue: bool = False


# --------------------------------------------------
# TEAM REPORT
# --------------------------------------------------

class TeamReportResponse(BaseModel):
    team_id: str

    # Team information (service returns "name")
    name: str

    # Manager information
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None

    # Team Leader information
    team_leader_id: Optional[str] = None
    team_leader_name: Optional[str] = None

    # Team statistics
    total_members: int = 0
    total_projects: int = 0
    total_tasks: int = 0

    completed_tasks: int = 0
    pending_tasks: int = 0
    overdue_tasks: int = 0

    completion_rate: float = 0.0


# --------------------------------------------------
# MEMBER REPORT
# --------------------------------------------------

class MemberReportResponse(BaseModel):
    member_id: str

    # Member information (service returns "name")
    name: str

    designation_id: Optional[str] = None
    designation_name: Optional[str] = None

    total_tasks: int = 0
    completed_tasks: int = 0
    todo_tasks: int = 0
    in_progress_tasks: int = 0
    review_tasks: int = 0
    changes_requested_tasks: int = 0
    overdue_tasks: int = 0

    completion_rate: float = 0.0


# --------------------------------------------------
# DEADLINE REPORT
# --------------------------------------------------

class DeadlineReportResponse(BaseModel):
    overdue_tasks: list[dict] = Field(default_factory=list)
    upcoming_tasks: list[dict] = Field(default_factory=list)

    overdue_projects: list[dict] = Field(default_factory=list)
    upcoming_projects: list[dict] = Field(default_factory=list)

    overdue_count: int = 0
    upcoming_count: int = 0


# --------------------------------------------------
# PRODUCTIVITY TRENDS
# --------------------------------------------------

class ProductivityTrendItem(BaseModel):
    label: str
    created_tasks: int = 0
    completed_tasks: int = 0


class ProductivityTrendResponse(BaseModel):
    period: ReportPeriod
    data: list[ProductivityTrendItem] = Field(default_factory=list)


# --------------------------------------------------
# REPORT EXPORT
# --------------------------------------------------

class ReportExportRequest(BaseModel):
    format: ExportFormat = "csv"

    report_type: Literal[
        "projects",
        "tasks",
        "teams",
        "members",
        "deadlines"
    ] = "tasks"

    filters: ReportFilter = Field(default_factory=ReportFilter)

    model_config = ConfigDict(extra="forbid")