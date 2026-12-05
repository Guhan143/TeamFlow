
from datetime import datetime
from typing import Optional, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


TaskStatus = Literal[
    "todo",
    "in_progress",
    "review",
    "changes_requested",
    "completed",
    "cancelled"
]

TaskPriority = Literal[
    "low",
    "medium",
    "high",
    "urgent"
]


# -----------------------------------------
# Create Task
# -----------------------------------------

class TaskCreate(BaseModel):

    project_id: str
    team_id: str

    title: str = Field(
        min_length=3,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=3000
    )

    assigned_member_ids: list[str] = Field(
        default_factory=list,
        max_length=50
    )

    priority: TaskPriority = "medium"

    due_date: datetime

    @field_validator(
        "project_id",
        "team_id"
    )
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


# -----------------------------------------
# Update Task Details
# -----------------------------------------

class TaskUpdate(BaseModel):

    title: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=3000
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


# -----------------------------------------
# Assign Members
# -----------------------------------------

class TaskAssignmentUpdate(BaseModel):

    assigned_member_ids: list[str] = Field(
        min_length=1,
        max_length=50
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


# -----------------------------------------
# Update Task Status
# -----------------------------------------

class TaskStatusUpdate(BaseModel):

    status: TaskStatus


# -----------------------------------------
# Update Task Progress
# -----------------------------------------

class TaskProgressUpdate(BaseModel):

    progress: int = Field(
        ge=0,
        le=100
    )


# -----------------------------------------
# Submit Task
# -----------------------------------------

class TaskSubmission(BaseModel):

    submission_note: str = Field(
        min_length=5,
        max_length=3000
    )

    attachment_urls: list[str] = Field(
        default_factory=list,
        max_length=10
    )

    @field_validator("submission_note")
    @classmethod
    def validate_submission_note(cls, value):

        value = value.strip()

        if not value:
            raise ValueError("Submission note cannot be empty")

        return value


# -----------------------------------------
# Review Task
# -----------------------------------------

class TaskReview(BaseModel):

    decision: Literal[
        "approved",
        "changes_requested"
    ]

    review_note: Optional[str] = Field(
        default=None,
        max_length=2000
    )

    @field_validator("review_note")
    @classmethod
    def validate_review_note(cls, value):

        if value is not None:
            value = value.strip()

            return value or None

        return value


# -----------------------------------------
# Task Response
# -----------------------------------------

class TaskResponse(BaseModel):

    id: str

    project_id: str
    team_id: str

    title: str
    description: Optional[str] = None

    assigned_member_ids: list[str]

    created_by: str

    priority: TaskPriority
    status: TaskStatus
    progress: int

    due_date: datetime

    submission: Optional[dict] = None

    reviewed_by: Optional[str] = None
    review_note: Optional[str] = None
    reviewed_at: Optional[datetime] = None

    is_deleted: bool

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
