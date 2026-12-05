
from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# -----------------------------------------
# Project Types
# -----------------------------------------

ProjectPriority = Literal[
    "low",
    "medium",
    "high",
    "critical"
]

ProjectStatus = Literal[
    "planning",
    "in_progress",
    "on_hold",
    "completed",
    "cancelled"
]


# -----------------------------------------
# Project Model
# -----------------------------------------

class ProjectModel(BaseModel):

    id: Optional[str] = Field(
        default=None,
        alias="_id"
    )

    name: str = Field(
        min_length=3,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=2000
    )

    manager_id: str

    team_ids: list[str] = Field(
        default_factory=list
    )

    required_skills: list[str] = Field(
        default_factory=list
    )

    created_by: str

    start_date: datetime

    deadline: datetime

    priority: ProjectPriority = "medium"

    status: ProjectStatus = "planning"

    progress: int = Field(
        default=0,
        ge=0,
        le=100
    )

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    model_config = ConfigDict(
        populate_by_name=True
    )
