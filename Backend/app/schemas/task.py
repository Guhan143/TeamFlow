
from datetime import datetime
from typing import Optional, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


TaskStatus = Literal[
    "todo",
    "in_progress",
    "review",
    "changes_requested",
    "completed",
    "cancelled",
]

TaskPriority = Literal[
    "low",
    "medium",
    "high",
    "urgent",
]


# =========================================
# CREATE TASK
# =========================================

class TaskCreate(BaseModel):
    project_id: str
    team_id: str

    title: str = Field(
        min_length=3,
        max_length=150,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=3000,
    )

    assigned_member_ids: list[str] = Field(
        default_factory=list,
        max_length=50,
    )

    priority: TaskPriority = "medium"
    due_date: datetime

    @field_validator("project_id", "team_id")
    @classmethod
    def validate_ids(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("ID cannot be empty")

        return value

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Task title cannot be empty")

        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):
        if value is not None:
            value = value.strip()
            return value or None

        return value

    @field_validator("assigned_member_ids")
    @classmethod
    def validate_assigned_members(cls, value):
        value = [item.strip() for item in value]

        if any(not item for item in value):
            raise ValueError("Member IDs cannot be empty")

        if len(value) != len(set(value)):
            raise ValueError("Duplicate member IDs are not allowed")

        return value


# =========================================
# UPDATE TASK DETAILS
# =========================================

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=150,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=3000,
    )

    priority: Optional[TaskPriority] = None
    due_date: Optional[datetime] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError("Task title cannot be empty")

        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):
        if value is not None:
            value = value.strip()
            return value or None

        return value


# =========================================
# ASSIGN MEMBERS
# =========================================

class TaskAssignmentUpdate(BaseModel):
    assigned_member_ids: list[str] = Field(
        min_length=1,
        max_length=50,
    )

    @field_validator("assigned_member_ids")
    @classmethod
    def validate_members(cls, value):
        value = [item.strip() for item in value]

        if any(not item for item in value):
            raise ValueError("Member IDs cannot be empty")

        if len(value) != len(set(value)):
            raise ValueError("Duplicate member IDs are not allowed")

        return value


# =========================================
# UPDATE TASK STATUS
# =========================================

class TaskStatusUpdate(BaseModel):
    status: TaskStatus


# =========================================
# UPDATE TASK PROGRESS
# =========================================

class TaskProgressUpdate(BaseModel):
    progress: int = Field(
        ge=0,
        le=100,
    )


# =========================================
# SUBMIT TASK
# =========================================

class TaskSubmission(BaseModel):
    submission_note: str = Field(
        min_length=5,
        max_length=3000,
    )

    attachment_urls: list[str] = Field(
        default_factory=list,
        max_length=10,
    )

    @field_validator("submission_note")
    @classmethod
    def validate_submission_note(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Submission note cannot be empty")

        return value

    @field_validator("attachment_urls")
    @classmethod
    def validate_attachment_urls(cls, value):
        value = [item.strip() for item in value]

        if any(not item for item in value):
            raise ValueError("Attachment URLs cannot be empty")

        return value


# =========================================
# REVIEW TASK
# =========================================

class TaskReview(BaseModel):
    decision: Literal[
        "approved",
        "changes_requested",
    ]

    review_note: Optional[str] = Field(
        default=None,
        max_length=2000,
    )

    @field_validator("review_note")
    @classmethod
    def validate_review_note(cls, value):
        if value is not None:
            value = value.strip()
            return value or None

        return value


# =========================================
# ADMIN REVIEW OVERRIDE
# =========================================

class TaskAdminReview(BaseModel):
    decision: Literal[
        "approved",
        "changes_requested",
    ]

    admin_note: str = Field(
        min_length=5,
        max_length=2000,
    )

    @field_validator("admin_note")
    @classmethod
    def validate_admin_note(cls, value):
        value = value.strip()

        if not value:
            raise ValueError(
                "Admin review note cannot be empty"
            )

        return value


# =========================================
# TASK COMMENTS
# =========================================

class TaskCommentCreate(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=3000,
    )

    @field_validator("message")
    @classmethod
    def validate_message(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Comment cannot be empty")

        return value


class TaskCommentResponse(BaseModel):
    id: str
    task_id: str
    project_id: str
    author_id: str
    author_name: str
    author_role: str
    message: str
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


# =========================================
# TASK DETAIL RESPONSE MODELS
# =========================================

class TaskUserDetail(BaseModel):
    id: str
    name: str


class TaskProjectDetail(BaseModel):
    id: str
    name: str


class TaskTeamDetail(BaseModel):
    id: str
    name: Optional[str] = None

    team_leader: Optional[TaskUserDetail] = None
    team_manager: Optional[TaskUserDetail] = None


# =========================================
# TASK RESPONSE
# =========================================

class TaskResponse(BaseModel):

    # -------------------------------------
    # BASIC IDENTIFIERS
    # -------------------------------------

    id: str

    project_id: str
    team_id: str

    # -------------------------------------
    # TASK INFORMATION
    # -------------------------------------

    title: str
    description: Optional[str] = None

    assigned_member_ids: list[str]

    created_by: str

    priority: TaskPriority
    status: TaskStatus
    progress: int

    due_date: datetime

    # -------------------------------------
    # SUBMISSION INFORMATION
    # -------------------------------------

    submission: Optional[dict] = None

    submission_history: list[dict] = Field(
        default_factory=list
    )

    # -------------------------------------
    # REVIEW INFORMATION
    # -------------------------------------

    reviewed_by: Optional[str] = None
    review_note: Optional[str] = None
    reviewed_at: Optional[datetime] = None

    # -------------------------------------
    # ADMIN OVERRIDE INFORMATION
    # -------------------------------------

    admin_review_override: Optional[dict] = None

    # -------------------------------------
    # TASK DETAIL INFORMATION
    # -------------------------------------

    project_name: Optional[str] = None
    team_name: Optional[str] = None
    created_by_name: Optional[str] = None

    project: Optional[TaskProjectDetail] = None
    team: Optional[TaskTeamDetail] = None
    creator: Optional[TaskUserDetail] = None

    team_leader: Optional[TaskUserDetail] = None
    team_manager: Optional[TaskUserDetail] = None

    # -------------------------------------
    # TIMESTAMPS
    # -------------------------------------

    is_deleted: bool = False

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
